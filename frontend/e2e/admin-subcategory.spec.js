import { expect, test } from '@playwright/test';
import { Buffer } from 'buffer';

const URL = '/admin/subcategory';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJzdWJfY2F0ZWdvcnkiXX0.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJzdWJfY2F0ZWdvcnkiXX0.fake';

const categories = [
  { _id: 'cat1', name: 'Electronics' },
  { _id: 'cat2', name: 'Clothing' },
];

const subs = [
  {
    _id: 'sub1',
    name: 'Smartphones',
    image: 'sub1.jpg',
    category: { _id: 'cat1', name: 'Electronics' },
    isActive: true,
    showOnHomePage: true,
  },
  {
    _id: 'sub2',
    name: 'Laptops',
    image: null,
    category: { _id: 'cat1', name: 'Electronics' },
    isActive: false,
    showOnHomePage: false,
  },
  {
    _id: 'sub3',
    name: 'T-Shirts',
    image: 'sub3.jpg',
    category: { _id: 'cat2', name: 'Clothing' },
    isActive: true,
    showOnHomePage: false,
  },
];

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

// Rows render in reverse order, so target a row by its name then pick the
// edit (first button) or delete (last button) action within that row.
function editRow(page, name) {
  return page
    .locator('tbody tr')
    .filter({ hasText: name })
    .locator('button')
    .first();
}
function deleteRow(page, name) {
  return page
    .locator('tbody tr')
    .filter({ hasText: name })
    .locator('button')
    .last();
}

function mockAdminApi({ subCategoryList = subs } = {}) {
  test.beforeEach(async ({ page }) => {
    // Mutable copy so CRUD mutations are reflected on subsequent fetches,
    // mirroring a real backend for the duration of a single test.
    let currentSubs = [...subCategoryList];

    await page.addInitScript((token) => {
      localStorage.setItem('token', token);
    }, MOCK_JWT);

    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA Admin',
            token: MOCK_JWT,
            permissions: ['sub_category'],
          },
        },
      }),
    );

    await page.route('**/api/category', (route) =>
      route.fulfill({ json: { categories } }),
    );

    await page.route('**/api/sub-category', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ json: { subCategories: currentSubs } });
      }
      if (route.request().method() === 'POST') {
        currentSubs.push({
          _id: 'new1',
          name: 'New Sub',
          image: null,
          category: { _id: 'cat1', name: 'Electronics' },
          isActive: true,
          showOnHomePage: false,
        });
        return route.fulfill({
          status: 201,
          json: {
            message: 'Subcategory created successfully',
            subCategory: currentSubs[currentSubs.length - 1],
          },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.route('**/api/sub-category/**', (route) => {
      const method = route.request().method();
      const id = route.request().url().split('/sub-category/').pop();
      if (method === 'PUT') {
        currentSubs = currentSubs.map((s) =>
          s._id === id ? { ...s, name: 'Updated' } : s,
        );
        return route.fulfill({
          json: {
            message: 'Subcategory updated successfully',
            subCategory: currentSubs.find((s) => s._id === id),
          },
        });
      }
      if (method === 'DELETE') {
        currentSubs = currentSubs.filter((s) => s._id !== id);
        return route.fulfill({
          json: { message: 'Subcategory deleted successfully' },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=Subcategory Management')).toBeVisible({
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

test.describe('SubCategory - initial rendering', () => {
  mockAdminApi();

  test('renders page header', async ({ page }) => {
    await expect(page.locator('text=Subcategory Management')).toBeVisible();
  });

  test('renders subcategory table rows', async ({ page }) => {
    await expect(page.locator('text=Smartphones')).toBeVisible();
    await expect(page.locator('text=Laptops')).toBeVisible();
    await expect(page.locator('text=T-Shirts')).toBeVisible();
  });

  test('displays category badge for each row', async ({ page }) => {
    await expect(page.locator('text=Electronics').first()).toBeVisible();
    await expect(page.locator('text=Clothing')).toBeVisible();
  });

  test('displays active and show-on-home-page badges', async ({ page }) => {
    await expect(page.locator('text=Yes').first()).toBeVisible();
    await expect(page.locator('text=No').first()).toBeVisible();
  });

  test('renders image when present and No Image when absent', async ({
    page,
  }) => {
    await expect(page.locator('img[alt="Smartphones"]')).toBeVisible();
    await expect(page.locator('text=No Image')).toBeVisible();
  });

  test('renders two action buttons per row (edit and delete)', async ({
    page,
  }) => {
    await expect(page.locator('tbody button')).toHaveCount(6);
  });

  test('add subcategory button is visible', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /Add Subcategory/i }),
    ).toBeVisible();
  });

  test('search input has correct placeholder', async ({ page }) => {
    await expect(
      page.getByPlaceholder('Search subcategories...'),
    ).toBeVisible();
  });
});

test.describe('SubCategory - search and filtering', () => {
  mockAdminApi();

  test('filters subcategories by name', async ({ page }) => {
    await page.getByPlaceholder('Search subcategories...').fill('Laptops');
    await expect(page.locator('text=Smartphones')).toBeHidden();
    await expect(page.locator('text=T-Shirts')).toBeHidden();
    await expect(page.locator('text=Laptops')).toBeVisible();
  });

  test('filters subcategories by category name', async ({ page }) => {
    await page.getByPlaceholder('Search subcategories...').fill('Clothing');
    await expect(page.locator('text=T-Shirts')).toBeVisible();
    await expect(page.locator('text=Smartphones')).toBeHidden();
    await expect(page.locator('text=Laptops')).toBeHidden();
  });

  test('search is case-insensitive', async ({ page }) => {
    await page.getByPlaceholder('Search subcategories...').fill('smartphones');
    await expect(page.locator('text=Smartphones')).toBeVisible();
    await expect(page.locator('text=Laptops')).toBeHidden();
  });

  test('shows empty state when search matches nothing', async ({ page }) => {
    await page.getByPlaceholder('Search subcategories...').fill('zzzznomatch');
    await expect(page.locator('text=No subcategories found.')).toBeVisible();
  });

  test('clearing search restores full list', async ({ page }) => {
    await page.getByPlaceholder('Search subcategories...').fill('zzzznomatch');
    await expect(page.locator('text=No subcategories found.')).toBeVisible();
    await page.getByPlaceholder('Search subcategories...').fill('');
    await expect(page.locator('text=Smartphones')).toBeVisible();
    await expect(page.locator('text=Laptops')).toBeVisible();
    await expect(page.locator('text=T-Shirts')).toBeVisible();
  });
});

test.describe('SubCategory - create (add) dialog', () => {
  mockAdminApi();

  test('opens add dialog with correct title', async ({ page }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await expect(page.locator('text=Add New Subcategory')).toBeVisible();
    await expect(page.locator('text=Create a new subcategory.')).toBeVisible();
  });

  test('add dialog contains name input, category select, image input, and toggles', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await expect(page.getByPlaceholder('e.g. Smartphones')).toBeVisible();
    await expect(
      page.locator('[data-slot="select-trigger"]').first(),
    ).toBeVisible();
    await expect(
      page.getByRole('dialog').getByText('Show on Home Page'),
    ).toBeVisible();
    await expect(page.locator('input[type="file"]')).toBeVisible();
    // Create dialog has only Category + Show on Home Page selects (no Active)
    await expect(page.locator('[data-slot="select-trigger"]')).toHaveCount(2);
  });

  test('cancel button closes the dialog without saving', async ({ page }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('Draft');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Add New Subcategory')).toBeHidden();
    await expect(page.locator('text=Draft')).toBeHidden();
    await expect(page.locator('text=Smartphones')).toBeVisible();
  });

  test('submit with empty fields shows required warning', async ({ page }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Name and category are required.'),
    ).toBeVisible();
    await expect(
      page.locator('text=Subcategory name is required'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /^Save$/i })).toBeVisible();
  });

  test('submit with only name shows category required warning', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('OnlyName');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Name and category are required.'),
    ).toBeVisible();
  });

  test('submit with only category shows name required warning', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Name and category are required.'),
    ).toBeVisible();
  });

  test('successful create shows toast and closes dialog', async ({ page }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('Headphones');
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Subcategory added successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Add New Subcategory')).toBeHidden();
  });

  test('create with image shows preview, remove works, then saves', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('WithImage');
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.locator('input[type="file"]').setInputFiles({
      name: 'img.png',
      mimeType: 'image/png',
      buffer: TINY_PNG,
    });
    await expect(page.locator('img[alt="Preview"]')).toBeVisible();
    await page.getByRole('button', { name: /Remove/i }).click();
    await expect(page.locator('img[alt="Preview"]')).toBeHidden();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Subcategory added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('create with showOnHomePage set to Yes', async ({ page }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('HomeItem');
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.locator('[data-slot="select-trigger"]').nth(1).click();
    await page.getByRole('option', { name: 'Yes' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Subcategory added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('create server error shows error toast', async ({ page }) => {
    await page.route('**/api/sub-category', (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, json: { message: 'create boom' } });
      }
      return route.fulfill({ json: { subCategories: subs } });
    });
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('FailCat');
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=create boom')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Add New Subcategory')).toBeVisible();
  });

  test('create network failure shows operation failed toast', async ({
    page,
  }) => {
    await page.route('**/api/sub-category', (route) => {
      if (route.request().method() === 'POST') {
        return route.abort();
      }
      return route.fulfill({ json: { subCategories: subs } });
    });
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('NetFail');
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Operation failed.')).toBeVisible({
      timeout: 10000,
    });
  });

  test('create request payload includes name and category', async ({
    page,
  }) => {
    const captured = [];
    page.on('request', (request) => {
      if (
        request.url().includes('/api/sub-category') &&
        request.method() === 'POST'
      ) {
        captured.push(request.postData());
      }
    });
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('PayloadCheck');
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Subcategory added successfully!'),
    ).toBeVisible({ timeout: 10000 });
    expect(captured.length).toBeGreaterThan(0);
    const body = captured[captured.length - 1] || '';
    expect(String(body)).toContain('PayloadCheck');
    expect(String(body)).toContain('cat1');
  });

  test('save button shows Saving... and is disabled while submitting', async ({
    page,
  }) => {
    await page.route('**/api/sub-category', (route) => {
      if (route.request().method() === 'POST') {
        return new Promise((resolve) => {
          setTimeout(() => {
            resolve(
              route.fulfill({
                status: 201,
                json: {
                  message: 'Subcategory created successfully',
                  subCategory: {},
                },
              }),
            );
          }, 800);
        });
      }
      return route.fulfill({ json: { subCategories: subs } });
    });
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('SlowSave');
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeVisible();
    await expect(
      page.locator('text=Subcategory added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('SubCategory - edit dialog', () => {
  mockAdminApi();

  test('opens edit dialog prefilled with subcategory data', async ({
    page,
  }) => {
    await editRow(page, 'Smartphones').click();
    await expect(page.locator('text=Edit Subcategory')).toBeVisible();
    await expect(
      page.locator('text=Update the subcategory details.'),
    ).toBeVisible();
    await expect(page.getByPlaceholder('e.g. Smartphones')).toHaveValue(
      'Smartphones',
    );
    await expect(page.locator('img[alt="Smartphones"]')).toBeVisible();
  });

  test('edit dialog shows Active select and image preview', async ({
    page,
  }) => {
    await editRow(page, 'Smartphones').click();
    await expect(page.getByRole('dialog').getByText('Active')).toBeVisible();
    await expect(page.locator('img[alt="Preview"]')).toBeVisible();
  });

  test('edit subcategory without image shows No Image in table row', async ({
    page,
  }) => {
    await expect(page.locator('text=Laptops')).toBeVisible();
    await expect(page.locator('text=No Image')).toBeVisible();
    await editRow(page, 'Laptops').click();
    await expect(page.locator('text=Edit Subcategory')).toBeVisible();
    await expect(page.locator('img[alt="Preview"]')).toBeHidden();
  });

  test('updating subcategory shows toast and refreshes list', async ({
    page,
  }) => {
    await editRow(page, 'Smartphones').click();
    await page.getByPlaceholder('e.g. Smartphones').fill('Smartphones Pro');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(
      page.locator('text=Subcategory updated successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Edit Subcategory')).toBeHidden();
  });

  test('edit cancel closes dialog without changes', async ({ page }) => {
    await editRow(page, 'Smartphones').click();
    await page.getByPlaceholder('e.g. Smartphones').fill('ShouldNotPersist');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Edit Subcategory')).toBeHidden();
    await expect(page.locator('text=ShouldNotPersist')).toBeHidden();
    await expect(page.locator('text=Smartphones')).toBeVisible();
  });

  test('update server error shows error toast', async ({ page }) => {
    await page.route('**/api/sub-category/**', (route) => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({ status: 500, json: { message: 'update boom' } });
      }
      return route.fulfill({ json: { subCategories: subs } });
    });
    await editRow(page, 'Smartphones').click();
    await page.getByPlaceholder('e.g. Smartphones').fill('FailUpdate');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(page.locator('text=update boom')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Edit Subcategory')).toBeVisible();
  });
});

test.describe('SubCategory - delete', () => {
  mockAdminApi();

  test('opens delete confirmation dialog with subcategory name', async ({
    page,
  }) => {
    await deleteRow(page, 'Smartphones').click();
    await expect(page.locator('text=Confirm Delete')).toBeVisible();
    await expect(
      page.getByRole('dialog').getByText('Smartphones'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cancel$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Delete$/i })).toBeVisible();
  });

  test('cancel delete keeps the subcategory', async ({ page }) => {
    await deleteRow(page, 'Smartphones').click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Confirm Delete')).toBeHidden();
    await expect(page.locator('text=Smartphones')).toBeVisible();
  });

  test('confirm delete removes subcategory and shows toast', async ({
    page,
  }) => {
    await deleteRow(page, 'Smartphones').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Subcategory deleted successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Smartphones')).toBeHidden();
  });

  test('delete persists after page reload', async ({ page }) => {
    await deleteRow(page, 'Smartphones').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Subcategory deleted successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('text=Smartphones')).toBeHidden();
  });

  test('delete server error shows failure toast and keeps dialog closed', async ({
    page,
  }) => {
    await page.route('**/api/sub-category/**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 404, json: { message: 'not found' } });
      }
      return route.fulfill({ json: { subCategories: subs } });
    });
    await deleteRow(page, 'Smartphones').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Failed to delete subcategory.'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Smartphones')).toBeVisible();
  });
});

test.describe('SubCategory - pagination', () => {
  const manySubs = Array.from({ length: 15 }, (_, i) => ({
    _id: `sub${i + 10}`,
    name: `Product ${i + 10}`,
    image: null,
    category: { _id: 'cat1', name: 'Electronics' },
    isActive: true,
    showOnHomePage: false,
  }));

  mockAdminApi({ subCategoryList: manySubs });

  test('shows pagination controls when more than one page', async ({
    page,
  }) => {
    await expect(page.getByText('Page 1 of 2')).toBeVisible();
    const prev = page.locator('button:has(.lucide-chevron-left)');
    const next = page.locator('button:has(.lucide-chevron-right)');
    await expect(prev).toBeDisabled();
    await expect(next).toBeEnabled();
  });

  test('navigates to next page and disables prev/enables prev', async ({
    page,
  }) => {
    await page.locator('button:has(.lucide-chevron-right)').click();
    await expect(page.getByText('Page 2 of 2')).toBeVisible();
    await expect(
      page.locator('button:has(.lucide-chevron-left)'),
    ).toBeEnabled();
    await expect(
      page.locator('button:has(.lucide-chevron-right)'),
    ).toBeDisabled();
  });

  test('searching while on page 2 hides pagination and shows match', async ({
    page,
  }) => {
    await page.locator('button:has(.lucide-chevron-right)').click();
    await expect(page.getByText('Page 2 of 2')).toBeVisible();
    await page.getByPlaceholder('Search subcategories...').fill('Product 11');
    await expect(page.locator('text=Product 11')).toBeVisible();
    await expect(page.locator('text=Smartphones')).toBeHidden();
    // Only one match, so pagination controls disappear
    await expect(
      page.locator('button:has(.lucide-chevron-right)'),
    ).toBeHidden();
  });
});

test.describe('SubCategory - empty and loading states', () => {
  test('shows empty state when no subcategories', async ({ page }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA',
            token: MOCK_JWT,
            permissions: ['sub_category'],
          },
        },
      }),
    );
    await page.route('**/api/category', (route) =>
      route.fulfill({ json: { categories } }),
    );
    await page.route('**/api/sub-category', (route) =>
      route.fulfill({ json: { subCategories: [] } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=No subcategories found.')).toBeVisible({
      timeout: 10000,
    });
  });

  test('shows loading indicator while fetching', async ({ page }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA',
            token: MOCK_JWT,
            permissions: ['sub_category'],
          },
        },
      }),
    );
    await page.route('**/api/category', (route) =>
      route.fulfill({ json: { categories } }),
    );
    // Delay the response so the loading state is observable.
    await page.route('**/api/sub-category', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({ json: { subCategories: subs } });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.animate-spin')).toBeVisible();
    await expect(page.locator('text=Smartphones')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('.animate-spin')).toBeHidden();
  });
});

test.describe('SubCategory - authentication', () => {
  test('without token redirects to admin login', async ({ page }) => {
    // A fresh page has no token, so the protected route redirects to login.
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
});

test.describe('SubCategory - edge cases', () => {
  mockAdminApi();

  test('long subcategory name is accepted', async ({ page }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('A'.repeat(200));
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Subcategory added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('special characters in subcategory name are accepted', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Subcategory/i }).click();
    await page
      .getByPlaceholder('e.g. Smartphones')
      .fill('Phones & Tablets (2026) #@!');
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Subcategory added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('rapid open/close of add dialog does not break state', async ({
    page,
  }) => {
    const addBtn = page.getByRole('button', { name: /Add Subcategory/i });
    for (let i = 0; i < 3; i++) {
      await addBtn.click();
      await expect(page.locator('text=Add New Subcategory')).toBeVisible();
      await page.getByRole('button', { name: /^Cancel$/i }).click();
      await expect(page.locator('text=Add New Subcategory')).toBeHidden();
    }
    await expect(page.locator('text=Smartphones')).toBeVisible();
  });

  test('null image field renders No Image without crashing', async ({
    page,
  }) => {
    await expect(page.locator('text=Laptops')).toBeVisible();
    await expect(page.locator('text=No Image')).toBeVisible();
  });

  test('undefined category name falls back to N/A badge', async ({ page }) => {
    await page.route('**/api/sub-category', (route) =>
      route.fulfill({
        json: {
          subCategories: [
            {
              _id: 'sub-nocat',
              name: 'NoCat',
              image: null,
              category: null,
              isActive: true,
              showOnHomePage: false,
            },
          ],
        },
      }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('text=NoCat')).toBeVisible();
    await expect(page.locator('text=N/A')).toBeVisible();
  });
});
