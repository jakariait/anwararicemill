import { expect, test } from '@playwright/test';

const URL = '/admin/products-questions';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJwcm9kdWN0X3F1ZXN0aW9ucyJdfQ.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJwcm9kdWN0X3F1ZXN0aW9ucyJdfQ.fake';

const questions = [
  {
    _id: 'q1',
    question: 'What is the warranty?',
    answer: null,
    status: 'pending',
    userId: { fullName: 'Dave' },
    productId: { name: 'Widget', slug: 'widget' },
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    _id: 'q2',
    question: 'Does it come in blue?',
    answer: 'Yes, it does.',
    status: 'answered',
    userId: { fullName: 'Eve' },
    productId: { name: 'Gadget', slug: 'gadget' },
    createdAt: '2026-02-11T00:00:00.000Z',
  },
  {
    _id: 'q3',
    question: 'Is it waterproof?',
    answer: 'No.',
    status: 'hidden',
    userId: { fullName: 'Frank' },
    productId: { name: 'Gizmo', slug: 'gizmo' },
    createdAt: '2026-03-12T00:00:00.000Z',
  },
];

// Question cards are `div.rounded-xl` blocks; scope actions to a card by text.
function card(page, text) {
  return page.locator('div.rounded-xl').filter({ hasText: text });
}

function mockAdminApi({ questionList = questions } = {}) {
  test.beforeEach(async ({ page }) => {
    let currentQuestions = [...questionList];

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
            permissions: ['product_questions'],
          },
        },
      }),
    );

    await page.route('**/api/questions', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          json: { success: true, questions: currentQuestions },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.route('**/api/questions/**', (route) => {
      const method = route.request().method();
      const id = route.request().url().split('/questions/').pop();
      if (method === 'PUT') {
        const body = route.request().postDataJSON() || {};
        currentQuestions = currentQuestions.map((q) => {
          if (q._id !== id) return q;
          const next = { ...q };
          if (body.answer !== undefined) next.answer = body.answer;
          if (body.status) next.status = body.status;
          return next;
        });
        return route.fulfill({
          json: {
            success: true,
            question: currentQuestions.find((q) => q._id === id),
          },
        });
      }
      if (method === 'DELETE') {
        currentQuestions = currentQuestions.filter((q) => q._id !== id);
        return route.fulfill({ json: { success: true, message: 'deleted' } });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'Product Questions', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

test.describe('AdminProductQuestions - initial rendering', () => {
  mockAdminApi();

  test('renders page heading', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Product Questions', exact: true }),
    ).toBeVisible();
  });

  test('renders summary counts', async ({ page }) => {
    await expect(page.locator('text=3 total')).toBeVisible();
    await expect(page.locator('text=1 pending')).toBeVisible();
    await expect(page.locator('text=1 answered')).toBeVisible();
  });

  test('renders all question cards with user names', async ({ page }) => {
    await expect(card(page, 'Dave')).toBeVisible();
    await expect(card(page, 'Eve')).toBeVisible();
    await expect(card(page, 'Frank')).toBeVisible();
  });

  test('renders status badges per card', async ({ page }) => {
    await expect(card(page, 'Dave').getByText('pending')).toBeVisible();
    await expect(card(page, 'Eve').getByText('answered')).toBeVisible();
    await expect(card(page, 'Frank').getByText('hidden')).toBeVisible();
  });

  test('renders question text', async ({ page }) => {
    await expect(
      card(page, 'Dave').getByText('What is the warranty?'),
    ).toBeVisible();
    await expect(
      card(page, 'Eve').getByText('Does it come in blue?'),
    ).toBeVisible();
  });

  test('renders answer block only when answered', async ({ page }) => {
    await expect(card(page, 'Eve').getByText('Yes, it does.')).toBeVisible();
    await expect(card(page, 'Dave').getByText('A:')).toBeHidden();
  });

  test('renders product link with correct href', async ({ page }) => {
    await expect(
      card(page, 'Dave').locator('a[href="/product/widget"]'),
    ).toBeVisible();
  });

  test('renders status-specific action buttons', async ({ page }) => {
    // pending -> Answer + Delete
    await expect(card(page, 'Dave').getByTitle('Answer')).toBeVisible();
    await expect(card(page, 'Dave').getByTitle('Edit answer')).toBeHidden();
    // answered -> Edit answer + Hide + Delete
    await expect(card(page, 'Eve').getByTitle('Edit answer')).toBeVisible();
    await expect(card(page, 'Eve').getByTitle('Hide')).toBeVisible();
    // hidden -> Show + Delete
    await expect(card(page, 'Frank').getByTitle('Show')).toBeVisible();
    await expect(card(page, 'Frank').getByTitle('Answer')).toBeHidden();
  });

  test('renders a delete button for every question', async ({ page }) => {
    await expect(page.getByTitle('Delete')).toHaveCount(3);
  });

  test('search input has correct placeholder', async ({ page }) => {
    await expect(page.getByPlaceholder('Search questions...')).toBeVisible();
  });
});

test.describe('AdminProductQuestions - search', () => {
  mockAdminApi();

  test('filters by question text', async ({ page }) => {
    await page.getByPlaceholder('Search questions...').fill('warranty');
    await expect(card(page, 'Dave')).toBeVisible();
    await expect(card(page, 'Eve')).toBeHidden();
    await expect(card(page, 'Frank')).toBeHidden();
  });

  test('filters by answer text', async ({ page }) => {
    await page.getByPlaceholder('Search questions...').fill('blue');
    await expect(card(page, 'Eve')).toBeVisible();
    await expect(card(page, 'Dave')).toBeHidden();
  });

  test('filters by user name', async ({ page }) => {
    await page.getByPlaceholder('Search questions...').fill('Frank');
    await expect(card(page, 'Frank')).toBeVisible();
    await expect(card(page, 'Dave')).toBeHidden();
  });

  test('filters by product name', async ({ page }) => {
    await page.getByPlaceholder('Search questions...').fill('Gizmo');
    await expect(card(page, 'Frank')).toBeVisible();
    await expect(card(page, 'Dave')).toBeHidden();
  });

  test('shows no-match message when nothing matches', async ({ page }) => {
    await page.getByPlaceholder('Search questions...').fill('zzzznomatch');
    await expect(
      page.locator('text=No questions match your search.'),
    ).toBeVisible();
  });

  test('clearing search restores all questions', async ({ page }) => {
    const input = page.getByPlaceholder('Search questions...');
    await input.fill('warranty');
    await expect(card(page, 'Eve')).toBeHidden();
    await input.fill('');
    await expect(card(page, 'Dave')).toBeVisible();
    await expect(card(page, 'Eve')).toBeVisible();
    await expect(card(page, 'Frank')).toBeVisible();
  });
});

test.describe('AdminProductQuestions - answer', () => {
  mockAdminApi();

  test('opens inline answer input for a pending question', async ({ page }) => {
    await card(page, 'Dave').getByTitle('Answer').click();
    await expect(page.getByPlaceholder('Type your answer...')).toBeVisible();
  });

  test('submitting an answer shows toast and marks answered', async ({
    page,
  }) => {
    await card(page, 'Dave').getByTitle('Answer').click();
    await page.getByPlaceholder('Type your answer...').fill('It is durable.');
    await card(page, 'Dave').getByTitle('Submit answer').click();
    await expect(page.locator('text=Question answered')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Dave').getByText('answered')).toBeVisible();
    await expect(card(page, 'Dave').getByText('It is durable.')).toBeVisible();
  });

  test('empty answer shows validation toast', async ({ page }) => {
    await card(page, 'Dave').getByTitle('Answer').click();
    await card(page, 'Dave').getByTitle('Submit answer').click();
    await expect(page.locator('text=Please enter an answer')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByPlaceholder('Type your answer...')).toBeVisible();
  });

  test('Enter key submits the answer', async ({ page }) => {
    await card(page, 'Dave').getByTitle('Answer').click();
    await page.getByPlaceholder('Type your answer...').fill('Via enter key.');
    await page.getByPlaceholder('Type your answer...').press('Enter');
    await expect(page.locator('text=Question answered')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Dave').getByText('Via enter key.')).toBeVisible();
  });

  test('Escape cancels the inline answer input', async ({ page }) => {
    await card(page, 'Dave').getByTitle('Answer').click();
    await page.getByPlaceholder('Type your answer...').fill('Draft');
    await page.getByPlaceholder('Type your answer...').press('Escape');
    await expect(page.getByPlaceholder('Type your answer...')).toBeHidden();
    await expect(card(page, 'Dave').getByText('pending')).toBeVisible();
  });

  test('answer failure shows error toast and keeps input open', async ({
    page,
  }) => {
    await page.route('**/api/questions/**', (route) => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({ status: 500, json: { message: 'answer boom' } });
      }
      return route.fulfill({ json: { success: true, questions } });
    });
    await card(page, 'Dave').getByTitle('Answer').click();
    await page.getByPlaceholder('Type your answer...').fill('Fail answer');
    await card(page, 'Dave').getByTitle('Submit answer').click();
    await expect(page.locator('text=Failed to save answer')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByPlaceholder('Type your answer...')).toBeVisible();
  });
});

test.describe('AdminProductQuestions - edit answer', () => {
  mockAdminApi();

  test('edit answer input is prefilled with the current answer', async ({
    page,
  }) => {
    await card(page, 'Eve').getByTitle('Edit answer').click();
    await expect(page.getByPlaceholder('Type your answer...')).toHaveValue(
      'Yes, it does.',
    );
  });

  test('updating an answer shows updated toast', async ({ page }) => {
    await card(page, 'Eve').getByTitle('Edit answer').click();
    await page.getByPlaceholder('Type your answer...').fill('Actually, no.');
    await card(page, 'Eve').getByTitle('Update answer').click();
    await expect(page.locator('text=Answer updated')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Eve').getByText('Actually, no.')).toBeVisible();
  });
});

test.describe('AdminProductQuestions - hide and unhide', () => {
  mockAdminApi();

  test('hiding an answered question shows toast and updates status', async ({
    page,
  }) => {
    await card(page, 'Eve').getByTitle('Hide').click();
    await expect(page.locator('text=Question hidden')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Eve').getByText('hidden')).toBeVisible();
    await expect(card(page, 'Eve').getByTitle('Show')).toBeVisible();
  });

  test('hide failure shows error toast', async ({ page }) => {
    await page.route('**/api/questions/**', (route) => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({ status: 500, json: { message: 'hide boom' } });
      }
      return route.fulfill({ json: { success: true, questions } });
    });
    await card(page, 'Eve').getByTitle('Hide').click();
    await expect(page.locator('text=Failed to hide question')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Eve').getByText('answered')).toBeVisible();
  });

  test('showing a hidden question shows toast and updates status', async ({
    page,
  }) => {
    await card(page, 'Frank').getByTitle('Show').click();
    await expect(page.locator('text=Question visible')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Frank').getByText('pending')).toBeVisible();
    await expect(card(page, 'Frank').getByTitle('Answer')).toBeVisible();
  });

  test('unhide failure shows error toast', async ({ page }) => {
    await page.route('**/api/questions/**', (route) => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({ status: 500, json: { message: 'unhide boom' } });
      }
      return route.fulfill({ json: { success: true, questions } });
    });
    await card(page, 'Frank').getByTitle('Show').click();
    await expect(page.locator('text=Failed to update question')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Frank').getByText('hidden')).toBeVisible();
  });
});

test.describe('AdminProductQuestions - delete', () => {
  mockAdminApi();

  test('opens delete confirmation dialog', async ({ page }) => {
    await card(page, 'Eve').getByTitle('Delete').click();
    await expect(page.locator('text=Delete Question')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cancel$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Delete$/i })).toBeVisible();
  });

  test('cancel delete keeps the question', async ({ page }) => {
    await card(page, 'Eve').getByTitle('Delete').click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Delete Question')).toBeHidden();
    await expect(card(page, 'Eve')).toBeVisible();
  });

  test('confirm delete removes question and shows toast', async ({ page }) => {
    await card(page, 'Eve').getByTitle('Delete').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Question deleted')).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Eve')).toBeHidden();
  });

  test('delete persists after reload', async ({ page }) => {
    await card(page, 'Eve').getByTitle('Delete').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(card(page, 'Eve')).toBeHidden({ timeout: 10000 });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(card(page, 'Eve')).toBeHidden();
    await expect(card(page, 'Dave')).toBeVisible();
  });

  test('delete failure shows error toast and keeps dialog open', async ({
    page,
  }) => {
    await page.route('**/api/questions/**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 500, json: { message: 'delete boom' } });
      }
      return route.fulfill({ json: { success: true, questions } });
    });
    await card(page, 'Eve').getByTitle('Delete').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Failed to delete question')).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.getByRole('heading', { name: 'Delete Question', exact: true }),
    ).toBeVisible();
    await expect(card(page, 'Eve')).toBeVisible();
  });
});

test.describe('AdminProductQuestions - loading and error states', () => {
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
            permissions: ['product_questions'],
          },
        },
      }),
    );
    await page.route('**/api/questions', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({ json: { success: true, questions } });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.animate-spin')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Product Questions', exact: true }),
    ).toBeVisible({ timeout: 10000 });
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
            permissions: ['product_questions'],
          },
        },
      }),
    );
    await page.route('**/api/questions', (route) =>
      route.fulfill({ status: 500, json: { message: 'fetch boom' } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.locator('text=Failed to load questions').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=No questions yet.')).toBeVisible();
  });
});

test.describe('AdminProductQuestions - authentication and authorization', () => {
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

  test('without product_questions permission shows permission message', async ({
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
      page.getByRole('heading', { name: 'Product Questions', exact: true }),
    ).toBeHidden();
  });
});

test.describe('AdminProductQuestions - edge cases', () => {
  mockAdminApi();

  test('null user and product fall back to Anonymous and N/A', async ({
    page,
  }) => {
    await page.route('**/api/questions', (route) =>
      route.fulfill({
        json: {
          success: true,
          questions: [
            {
              _id: 'q-null',
              question: 'No user or product',
              answer: null,
              status: 'pending',
              userId: null,
              productId: null,
              createdAt: '2026-04-01T00:00:00.000Z',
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

  test('long question text is rendered', async ({ page }) => {
    const longQuestion = 'Q'.repeat(200);
    await page.route('**/api/questions', (route) =>
      route.fulfill({
        json: {
          success: true,
          questions: [
            {
              _id: 'q-long',
              question: longQuestion,
              answer: null,
              status: 'pending',
              userId: { fullName: 'Long User' },
              productId: { name: 'Long Product', slug: 'long' },
              createdAt: '2026-04-02T00:00:00.000Z',
            },
          ],
        },
      }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(card(page, 'Long User').getByText(longQuestion)).toBeVisible();
  });

  test('special characters in question are rendered', async ({ page }) => {
    await page.route('**/api/questions', (route) =>
      route.fulfill({
        json: {
          success: true,
          questions: [
            {
              _id: 'q-special',
              question: 'A&B (2026) #@! <script>',
              answer: null,
              status: 'pending',
              userId: { fullName: 'Special User' },
              productId: { name: 'Special Product', slug: 'special' },
              createdAt: '2026-04-03T00:00:00.000Z',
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

  test('rapid repeated answer submits do not break the list', async ({
    page,
  }) => {
    await card(page, 'Dave').getByTitle('Answer').click();
    await page.getByPlaceholder('Type your answer...').fill('Fast answer.');
    await card(page, 'Dave')
      .getByTitle('Submit answer')
      .evaluate((btn) => {
        btn.click();
        btn.click();
      });
    await expect(page.locator('text=Question answered').first()).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.getByRole('heading', { name: 'Product Questions', exact: true }),
    ).toBeVisible();
  });
});
