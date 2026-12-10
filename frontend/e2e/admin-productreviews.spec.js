import { test, expect } from '@playwright/test';

const URL = '/admin/products-reviews';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJwcm9kdWN0cy1yZXZpZXdzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJwcm9kdWN0cy1yZXZpZXdzIl19.fake';

const reviews = [
  {
    _id: 'r1',
    rating: 5,
    comment: 'Great product!',
    user: { fullName: 'Alice' },
    userName: 'alice',
    product: { name: 'Widget', slug: 'widget' },
    isApproved: false,
    createdAt: '2026-01-15T00:00:00.000Z',
    updatedContent: null,
  },
  {
    _id: 'r2',
    rating: 3,
    comment: 'It is okay',
    user: { fullName: 'Bob' },
    userName: 'bob',
    product: { name: 'Gadget', slug: 'gadget' },
    isApproved: true,
    createdAt: '2026-02-20T00:00:00.000Z',
    updatedContent: null,
  },
  {
    _id: 'r3',
    rating: 4,
    comment: 'Updated review text',
    user: { fullName: 'Carol' },
    userName: 'carol',
    product: { name: 'Gizmo', slug: 'gizmo' },
    isApproved: false,
    createdAt: '2026-03-10T00:00:00.000Z',
    updatedContent: { rating: 2, comment: 'Needs work' },
  },
];

// Review cards are `div.rounded-xl` blocks; scope actions to a card by text.
function card(page, text) {
  return page.locator('div.rounded-xl').filter({ hasText: text });
}

function mockAdminApi({ reviewList = reviews } = {}) {
  test.beforeEach(async ({ page }) => {
    let currentReviews = [...reviewList];

    await page.addInitScript((token) => {
      localStorage.setItem('token', token);
    }, MOCK_JWT);

    await page.route(/\/api\//, (route) =>
      route.fulfill({ json: { message: 'mocked' } }),
    );

    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA Admin',
            token: MOCK_JWT,
            permissions: ['products-reviews'],
          },
        },
      }),
    );

    await page.route('**/api/product-reviews', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ json: { success: true, data: currentReviews } });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.route('**/api/product-reviews/**', (route) => {
      const method = route.request().method();
      const url = route.request().url();
      if (method === 'PUT' && url.endsWith('/approve')) {
        const id = url.split('/product-reviews/')[1].split('/')[0];
        currentReviews = currentReviews.map((r) =>
          r._id === id ? { ...r, isApproved: true } : r,
        );
        return route.fulfill({
          json: {
            success: true,
            data: currentReviews.find((r) => r._id === id),
          },
        });
      }
      if (method === 'DELETE') {
        const id = url.split('/product-reviews/')[1];
        currentReviews = currentReviews.filter((r) => r._id !== id);
        return route.fulfill({ json: { success: true, message: 'deleted' } });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'Product Reviews', exact: true }),
    ).toBeVisible({
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

test.describe('AdminProductReview - initial rendering', () => {
  mockAdminApi();

  test('renders page heading', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Product Reviews', exact: true }),
    ).toBeVisible();
  });

  test('renders summary counts', async ({ page }) => {
    await expect(page.locator('text=3 total')).toBeVisible();
    await expect(page.locator('text=2 pending')).toBeVisible();
    await expect(page.locator('text=1 approved')).toBeVisible();
  });

  test('renders all review cards with user names', async ({ page }) => {
    await expect(card(page, 'Alice')).toBeVisible();
    await expect(card(page, 'Bob')).toBeVisible();
    await expect(card(page, 'Carol')).toBeVisible();
  });

  test('renders pending and approved status badges', async ({ page }) => {
    await expect(card(page, 'Alice').getByText('pending')).toBeVisible();
    await expect(card(page, 'Bob').getByText('approved')).toBeVisible();
  });

  test('renders star rating icons for each review', async ({ page }) => {
    await expect(page.locator('.lucide-star').first()).toBeVisible();
    expect(await page.locator('.lucide-star').count()).toBeGreaterThanOrEqual(
      15,
    );
  });

  test('renders comment text', async ({ page }) => {
    await expect(card(page, 'Alice').getByText('Great product!')).toBeVisible();
    await expect(card(page, 'Bob').getByText('It is okay')).toBeVisible();
  });

  test('renders Current/Pending Update block when updatedContent exists', async ({
    page,
  }) => {
    const carol = card(page, 'Carol');
    await expect(carol.getByText('Current')).toBeVisible();
    await expect(carol.getByText('Pending Update')).toBeVisible();
    await expect(carol.getByText('Updated review text')).toBeVisible();
    await expect(carol.getByText('Needs work')).toBeVisible();
  });

  test('renders product link with correct href', async ({ page }) => {
    await expect(
      card(page, 'Alice').locator('a[href="/product/widget"]'),
    ).toBeVisible();
  });

  test('renders approve and reject buttons only for pending reviews', async ({
    page,
  }) => {
    await expect(card(page, 'Alice').getByTitle('Approve')).toBeVisible();
    await expect(card(page, 'Alice').getByTitle('Reject')).toBeVisible();
    await expect(card(page, 'Bob').getByTitle('Approve')).toBeHidden();
    await expect(card(page, 'Bob').getByTitle('Reject')).toBeHidden();
  });

  test('renders delete button for every review', async ({ page }) => {
    await expect(page.getByTitle('Delete')).toHaveCount(3);
  });

  test('search input has correct placeholder', async ({ page }) => {
    await expect(page.getByPlaceholder('Search reviews...')).toBeVisible();
  });
});

test.describe('AdminProductReview - search', () => {
  mockAdminApi();

  test('search input is controlled', async ({ page }) => {
    const input = page.getByPlaceholder('Search reviews...');
    await input.fill('Alice');
    await expect(input).toHaveValue('Alice');
  });

  test('shows no-match message when nothing matches (minimal review)', async ({
    page,
  }) => {
    // A review with no user/product exercises the empty-search branch.
    await page.route('**/api/product-reviews', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: [
            {
              _id: 'r-plain',
              rating: 4,
              comment: 'Plain comment',
              user: null,
              userName: null,
              product: null,
              isApproved: false,
              createdAt: '2026-04-01T00:00:00.000Z',
              updatedContent: null,
            },
          ],
        },
      }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByPlaceholder('Search reviews...').fill('zzzznomatch');
    await expect(
      page.locator('text=No reviews match your search.'),
    ).toBeVisible();
  });

  test('search filters reviews by user name', async ({ page }) => {
    await page.getByPlaceholder('Search reviews...').fill('Alice');
    await expect(card(page, 'Alice')).toBeVisible();
    await expect(card(page, 'Bob')).toBeHidden();
    await expect(card(page, 'Carol')).toBeHidden();
  });

  test('search filters reviews by product name', async ({ page }) => {
    await page.getByPlaceholder('Search reviews...').fill('Gadget');
    await expect(card(page, 'Bob')).toBeVisible();
    await expect(card(page, 'Alice')).toBeHidden();
    await expect(card(page, 'Carol')).toBeHidden();
  });

  test('search filters reviews by comment text', async ({ page }) => {
    await page.getByPlaceholder('Search reviews...').fill('Great');
    await expect(card(page, 'Alice')).toBeVisible();
    await expect(card(page, 'Bob')).toBeHidden();
  });

  test('clearing search restores all reviews', async ({ page }) => {
    const input = page.getByPlaceholder('Search reviews...');
    await input.fill('Alice');
    await expect(card(page, 'Bob')).toBeHidden();
    await input.fill('');
    await expect(card(page, 'Alice')).toBeVisible();
    await expect(card(page, 'Bob')).toBeVisible();
    await expect(card(page, 'Carol')).toBeVisible();
  });
});

test.describe('AdminProductReview - approve', () => {
  mockAdminApi();

  test('approving a pending review shows toast and refreshes', async ({
    page,
  }) => {
    await card(page, 'Alice').getByTitle('Approve').click();
    await expect(page.locator('text=Review approved')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Alice').getByText('approved')).toBeVisible();
    await expect(card(page, 'Alice').getByTitle('Approve')).toBeHidden();
  });

  test('approve failure shows error toast', async ({ page }) => {
    await page.route('**/api/product-reviews/**', (route) => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({
          status: 500,
          json: { message: 'approve boom' },
        });
      }
      return route.fulfill({ json: { success: true, data: reviews } });
    });
    await card(page, 'Alice').getByTitle('Approve').click();
    await expect(page.locator('text=Failed to approve review')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Alice').getByText('pending')).toBeVisible();
  });
});

test.describe('AdminProductReview - reject', () => {
  mockAdminApi();

  test('rejecting a pending review shows toast and removes it', async ({
    page,
  }) => {
    await card(page, 'Alice').getByTitle('Reject').click();
    await expect(page.locator('text=Review rejected')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Alice')).toBeHidden();
  });

  test('reject failure shows error toast and keeps review', async ({
    page,
  }) => {
    await page.route('**/api/product-reviews/**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 500, json: { message: 'reject boom' } });
      }
      return route.fulfill({ json: { success: true, data: reviews } });
    });
    await card(page, 'Alice').getByTitle('Reject').click();
    await expect(page.locator('text=Failed to reject review')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Alice')).toBeVisible();
  });
});

test.describe('AdminProductReview - delete', () => {
  mockAdminApi();

  test('opens delete confirmation dialog', async ({ page }) => {
    await card(page, 'Bob').getByTitle('Delete').click();
    await expect(page.locator('text=Delete Review')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cancel$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Delete$/i })).toBeVisible();
  });

  test('cancel delete keeps the review', async ({ page }) => {
    await card(page, 'Bob').getByTitle('Delete').click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Delete Review')).toBeHidden();
    await expect(card(page, 'Bob')).toBeVisible();
  });

  test('confirm delete removes review and shows toast', async ({ page }) => {
    await card(page, 'Bob').getByTitle('Delete').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Review deleted')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Bob')).toBeHidden();
  });

  test('delete persists after reload', async ({ page }) => {
    await card(page, 'Bob').getByTitle('Delete').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(card(page, 'Bob')).toBeHidden({ timeout: 10000 });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(card(page, 'Bob')).toBeHidden();
    await expect(card(page, 'Alice')).toBeVisible();
  });

  test('delete failure shows error toast and keeps dialog open', async ({
    page,
  }) => {
    await page.route('**/api/product-reviews/**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 500, json: { message: 'delete boom' } });
      }
      return route.fulfill({ json: { success: true, data: reviews } });
    });
    await card(page, 'Bob').getByTitle('Delete').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Failed to delete review')).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.getByRole('heading', { name: 'Delete Review', exact: true }),
    ).toBeVisible();
    await expect(card(page, 'Bob')).toBeVisible();
  });
});

test.describe('AdminProductReview - loading and error states', () => {
  test('shows loading spinner while fetching', async ({ page }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route(/\/api\//, (route) =>
      route.fulfill({ json: { message: 'mocked' } }),
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA',
            token: MOCK_JWT,
            permissions: ['products-reviews'],
          },
        },
      }),
    );
    await page.route('**/api/product-reviews', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({ json: { success: true, data: reviews } });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.animate-spin')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Product Reviews', exact: true }),
    ).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('.animate-spin')).toBeHidden();
  });

  test('fetch error shows toast and empty state', async ({ page }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route(/\/api\//, (route) =>
      route.fulfill({ json: { message: 'mocked' } }),
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA',
            token: MOCK_JWT,
            permissions: ['products-reviews'],
          },
        },
      }),
    );
    await page.route('**/api/product-reviews', (route) =>
      route.fulfill({ status: 500, json: { message: 'fetch boom' } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.locator('text=Failed to load reviews').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=No reviews yet.')).toBeVisible();
  });
});

test.describe('AdminProductReview - authentication and authorization', () => {
  test('without token redirects to admin login', async ({ page }) => {
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
  });

  test('with expired token redirects to admin login', async ({ page }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      EXPIRED_JWT,
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
  });

  test('without products-reviews permission shows permission message', async ({
    page,
  }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route(/\/api\//, (route) =>
      route.fulfill({ json: { message: 'mocked' } }),
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA',
            token: MOCK_JWT,
            permissions: ['category'],
          },
        },
      }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.locator('text=You do not have permission to access this section.'),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByRole('heading', { name: 'Product Reviews', exact: true }),
    ).toBeHidden();
  });
});

test.describe('AdminProductReview - edge cases', () => {
  mockAdminApi();

  test('null user and product fall back to Anonymous and N/A', async ({
    page,
  }) => {
    await page.route('**/api/product-reviews', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: [
            {
              _id: 'r-null',
              rating: 0,
              comment: 'No user or product',
              user: null,
              userName: null,
              product: null,
              isApproved: true,
              createdAt: '2026-05-01T00:00:00.000Z',
              updatedContent: null,
            },
          ],
        },
      }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    const c = card(page, 'No user or product');
    await expect(c.getByText('Anonymous')).toBeVisible();
    await expect(c.locator('text=N/A')).toBeVisible();
  });

  test('long comment is rendered', async ({ page }) => {
    const longComment = 'A'.repeat(200);
    await page.route('**/api/product-reviews', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: [
            {
              _id: 'r-long',
              rating: 5,
              comment: longComment,
              user: { fullName: 'Long User' },
              userName: 'long',
              product: { name: 'Long Product', slug: 'long' },
              isApproved: false,
              createdAt: '2026-05-02T00:00:00.000Z',
              updatedContent: null,
            },
          ],
        },
      }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(card(page, 'Long User').getByText(longComment)).toBeVisible();
  });

  test('special characters in comment are rendered', async ({ page }) => {
    await page.route('**/api/product-reviews', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: [
            {
              _id: 'r-special',
              rating: 2,
              comment: 'A&B (2026) #@! <script>',
              user: { fullName: 'Special User' },
              userName: 'special',
              product: { name: 'Special Product', slug: 'special' },
              isApproved: false,
              createdAt: '2026-05-03T00:00:00.000Z',
              updatedContent: null,
            },
          ],
        },
      }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(
      card(page, 'Special User').getByText('A&B (2026) #@! <script>'),
    ).toBeVisible();
  });

  test('rapid repeated approve clicks do not break the list', async ({
    page,
  }) => {
    // Fire two clicks in the same tick to simulate a double submission.
    await card(page, 'Alice')
      .getByTitle('Approve')
      .evaluate((btn) => {
        btn.click();
        btn.click();
      });
    await expect(page.locator('text=Review approved').first()).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.getByRole('heading', { name: 'Product Reviews', exact: true }),
    ).toBeVisible();
  });
});
