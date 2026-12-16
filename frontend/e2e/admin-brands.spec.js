import { expect, test } from '@playwright/test';
import { Buffer } from 'buffer';

const URL = '/admin/brands';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJicmFuZHMiXX0.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJicmFuZHMiXX0.fake';

const brands = [
  { _id: 'b1', name: 'Samsung', logo: 'samsung.jpg', isTopBrand: true },
  { _id: 'b2', name: 'Apple', logo: null, isTopBrand: false },
  { _id: 'b3', name: 'Nike', logo: 'nike.jpg', isTopBrand: false },
];

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

// Cards render in reverse order. Each card is a `div.group` containing the
// brand name plus edit (first button) and delete (last button) actions.
function card(page, name) {
  return page.locator('div.group').filter({ hasText: name });
}
function editCard(page, name) {
  return card(page, name).getByRole('button').first();
}
function deleteCard(page, name) {
  return card(page, name).getByRole('button').last();
}

function mockAdminApi({ brandList = brands } = {}) {
  test.beforeEach(async ({ page }) => {
    // Mutable copy so CRUD mutations are reflected on subsequent fetches,
    // mirroring a real backend for the duration of a single test.
    let currentBrands = [...brandList];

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
            permissions: ['brands'],
          },
        },
      }),
    );

    await page.route('**/api/brands', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ json: { success: true, data: currentBrands } });
      }
      if (route.request().method() === 'POST') {
        currentBrands.push({
          _id: 'b-new',
          name: 'New Brand',
          logo: null,
          isTopBrand: false,
        });
        return route.fulfill({
          status: 201,
          json: {
            success: true,
            message: 'Brand created successfully',
            data: currentBrands[currentBrands.length - 1],
          },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.route('**/api/brands/**', (route) => {
      const method = route.request().method();
      const id = route.request().url().split('/brands/').pop();
      if (method === 'PUT') {
        currentBrands = currentBrands.map((b) =>
          b._id === id ? { ...b, name: 'Updated Brand' } : b,
        );
        return route.fulfill({
          json: {
            success: true,
            message: 'Brand updated successfully',
            data: currentBrands.find((b) => b._id === id),
          },
        });
      }
      if (method === 'DELETE') {
        currentBrands = currentBrands.filter((b) => b._id !== id);
        return route.fulfill({
          json: { success: true, message: 'Brand deleted successfully' },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=Brand Management')).toBeVisible({
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

test.describe('Brands - initial rendering', () => {
  mockAdminApi();

  test('renders page header title', async ({ page }) => {
    await expect(page.locator('text=Brand Management')).toBeVisible();
  });

  test('renders total count description', async ({ page }) => {
    await expect(page.locator('text=3 total brands')).toBeVisible();
  });

  test('renders all brand cards', async ({ page }) => {
    await expect(page.locator('text=Samsung')).toBeVisible();
    await expect(page.locator('text=Apple')).toBeVisible();
    await expect(page.locator('text=Nike')).toBeVisible();
  });

  test('renders logo image when present and No Logo when absent', async ({
    page,
  }) => {
    await expect(page.locator('img[alt="Samsung"]')).toBeVisible();
    await expect(page.locator('text=No Logo')).toBeVisible();
  });

  test('renders Top badge only for top brands', async ({ page }) => {
    await expect(card(page, 'Samsung').getByText('Top')).toBeVisible();
    await expect(card(page, 'Apple').getByText('Top')).toBeHidden();
  });

  test('renders two action buttons per card (edit and delete)', async ({
    page,
  }) => {
    await expect(page.locator('div.group button')).toHaveCount(6);
  });

  test('add brand button is visible', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /Add Brand/i }),
    ).toBeVisible();
  });

  test('search input has correct placeholder', async ({ page }) => {
    await expect(page.getByPlaceholder('Search brands...')).toBeVisible();
  });
});

test.describe('Brands - search and filtering', () => {
  mockAdminApi();

  test('filters brands by name', async ({ page }) => {
    await page.getByPlaceholder('Search brands...').fill('Sam');
    await expect(page.locator('text=Samsung')).toBeVisible();
    await expect(page.locator('text=Apple')).toBeHidden();
    await expect(page.locator('text=Nike')).toBeHidden();
  });

  test('search is case-insensitive', async ({ page }) => {
    await page.getByPlaceholder('Search brands...').fill('apple');
    await expect(page.locator('text=Apple')).toBeVisible();
    await expect(page.locator('text=Samsung')).toBeHidden();
  });

  test('shows empty state when search matches nothing', async ({ page }) => {
    await page.getByPlaceholder('Search brands...').fill('zzzznomatch');
    await expect(page.locator('text=No brands found.')).toBeVisible();
  });

  test('clearing search restores full list', async ({ page }) => {
    await page.getByPlaceholder('Search brands...').fill('zzzznomatch');
    await expect(page.locator('text=No brands found.')).toBeVisible();
    await page.getByPlaceholder('Search brands...').fill('');
    await expect(page.locator('text=Samsung')).toBeVisible();
    await expect(page.locator('text=Apple')).toBeVisible();
    await expect(page.locator('text=Nike')).toBeVisible();
  });
});

test.describe('Brands - create (add) dialog', () => {
  mockAdminApi();

  test('opens add dialog with correct title and description', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await expect(page.locator('text=Add New Brand')).toBeVisible();
    await expect(page.locator('text=Create a new brand.')).toBeVisible();
  });

  test('add dialog contains name input, top brand checkbox, and logo input', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await expect(page.getByPlaceholder('e.g. Samsung')).toBeVisible();
    await expect(page.getByRole('checkbox')).toBeVisible();
    await expect(page.locator('input[type="file"]')).toBeVisible();
  });

  test('inline required message shows while name is empty', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await expect(page.locator('text=Brand name is required')).toBeVisible();
  });

  test('cancel button closes the dialog without saving', async ({ page }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('Draft');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Add New Brand')).toBeHidden();
    await expect(page.locator('text=Draft')).toBeHidden();
    await expect(page.locator('text=Samsung')).toBeVisible();
  });

  test('submit with empty name shows required warning', async ({ page }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Brand name is required.')).toBeVisible();
    await expect(page.locator('text=Add New Brand')).toBeVisible();
  });

  test('whitespace-only name is treated as missing', async ({ page }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('   ');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Brand name is required.')).toBeVisible();
  });

  test('successful create shows toast and closes dialog', async ({ page }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('Sony');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Brand added successfully!')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Add New Brand')).toBeHidden();
  });

  test('create with logo shows preview, remove works, then saves', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('WithLogo');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'logo.png',
      mimeType: 'image/png',
      buffer: TINY_PNG,
    });
    await expect(page.locator('img[alt="Preview"]')).toBeVisible();
    await page.getByRole('button', { name: /Remove/i }).click();
    await expect(page.locator('img[alt="Preview"]')).toBeHidden();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Brand added successfully!')).toBeVisible({
      timeout: 10000,
    });
  });

  test('create with Top Brand checked succeeds', async ({ page }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('TopOne');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Brand added successfully!')).toBeVisible({
      timeout: 10000,
    });
  });

  test('create server error shows error toast and keeps dialog open', async ({
    page,
  }) => {
    await page.route('**/api/brands', (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, json: { message: 'create boom' } });
      }
      return route.fulfill({ json: { success: true, data: brands } });
    });
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('FailBrand');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=create boom')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Add New Brand')).toBeVisible();
  });

  test('create network failure shows operation failed toast', async ({
    page,
  }) => {
    await page.route('**/api/brands', (route) => {
      if (route.request().method() === 'POST') {
        return route.abort();
      }
      return route.fulfill({ json: { success: true, data: brands } });
    });
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('NetFail');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Operation failed.')).toBeVisible({
      timeout: 10000,
    });
  });

  test('create request payload includes name and isTopBrand', async ({
    page,
  }) => {
    const captured = [];
    page.on('request', (request) => {
      if (
        request.url().includes('/api/brands') &&
        request.method() === 'POST'
      ) {
        captured.push(request.postData());
      }
    });
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('PayloadBrand');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Brand added successfully!')).toBeVisible({
      timeout: 10000,
    });
    expect(captured.length).toBeGreaterThan(0);
    const body = String(captured[captured.length - 1] || '');
    expect(body).toContain('PayloadBrand');
    expect(body).toContain('isTopBrand');
  });

  test('save button shows Saving... and is disabled while submitting', async ({
    page,
  }) => {
    await page.route('**/api/brands', (route) => {
      if (route.request().method() === 'POST') {
        return new Promise((resolve) => {
          setTimeout(() => {
            resolve(
              route.fulfill({
                status: 201,
                json: { success: true, message: 'Brand created', data: {} },
              }),
            );
          }, 800);
        });
      }
      return route.fulfill({ json: { success: true, data: brands } });
    });
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('SlowSave');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeVisible();
    await expect(page.locator('text=Brand added successfully!')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Brands - edit dialog', () => {
  mockAdminApi();

  test('opens edit dialog prefilled with brand data', async ({ page }) => {
    await editCard(page, 'Samsung').click();
    await expect(page.locator('text=Edit Brand')).toBeVisible();
    await expect(page.locator('text=Update the brand details.')).toBeVisible();
    await expect(page.getByPlaceholder('e.g. Samsung')).toHaveValue('Samsung');
    await expect(page.locator('img[alt="Samsung"]')).toBeVisible();
  });

  test('edit dialog shows logo preview when brand has a logo', async ({
    page,
  }) => {
    await editCard(page, 'Samsung').click();
    await expect(page.locator('img[alt="Preview"]')).toBeVisible();
  });

  test('edit brand without logo shows no preview', async ({ page }) => {
    await expect(page.locator('text=Apple')).toBeVisible();
    await expect(page.locator('text=No Logo')).toBeVisible();
    await editCard(page, 'Apple').click();
    await expect(page.locator('text=Edit Brand')).toBeVisible();
    await expect(page.locator('img[alt="Preview"]')).toBeHidden();
  });

  test('updating brand shows toast and closes dialog', async ({ page }) => {
    await editCard(page, 'Samsung').click();
    await page.getByPlaceholder('e.g. Samsung').fill('Samsung Pro');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(page.locator('text=Brand updated successfully!')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Edit Brand')).toBeHidden();
  });

  test('edit cancel closes dialog without changes', async ({ page }) => {
    await editCard(page, 'Samsung').click();
    await page.getByPlaceholder('e.g. Samsung').fill('ShouldNotPersist');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Edit Brand')).toBeHidden();
    await expect(page.locator('text=ShouldNotPersist')).toBeHidden();
    await expect(page.locator('text=Samsung')).toBeVisible();
  });

  test('toggling Top Brand and updating succeeds', async ({ page }) => {
    await editCard(page, 'Apple').click();
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(page.locator('text=Brand updated successfully!')).toBeVisible({
      timeout: 10000,
    });
  });

  test('removing logo in edit hides the preview', async ({ page }) => {
    await editCard(page, 'Samsung').click();
    await expect(page.locator('img[alt="Preview"]')).toBeVisible();
    await page.getByRole('button', { name: /Remove/i }).click();
    await expect(page.locator('img[alt="Preview"]')).toBeHidden();
  });

  test('update server error shows error toast and keeps dialog open', async ({
    page,
  }) => {
    await page.route('**/api/brands/**', (route) => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({ status: 500, json: { message: 'update boom' } });
      }
      return route.fulfill({ json: { success: true, data: brands } });
    });
    await editCard(page, 'Samsung').click();
    await page.getByPlaceholder('e.g. Samsung').fill('FailUpdate');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(page.locator('text=update boom')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Edit Brand')).toBeVisible();
  });

  test('update network failure shows operation failed toast', async ({
    page,
  }) => {
    await page.route('**/api/brands/**', (route) => {
      if (route.request().method() === 'PUT') {
        return route.abort();
      }
      return route.fulfill({ json: { success: true, data: brands } });
    });
    await editCard(page, 'Samsung').click();
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(page.locator('text=Operation failed.')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Brands - delete', () => {
  mockAdminApi();

  test('opens delete confirmation dialog with brand name', async ({ page }) => {
    await deleteCard(page, 'Samsung').click();
    await expect(page.locator('text=Confirm Delete')).toBeVisible();
    await expect(page.getByRole('dialog').getByText('Samsung')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cancel$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Delete$/i })).toBeVisible();
  });

  test('cancel delete keeps the brand', async ({ page }) => {
    await deleteCard(page, 'Samsung').click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Confirm Delete')).toBeHidden();
    await expect(page.locator('text=Samsung')).toBeVisible();
  });

  test('confirm delete removes brand and shows toast', async ({ page }) => {
    await deleteCard(page, 'Samsung').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Brand deleted successfully!')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Samsung')).toBeHidden();
  });

  test('delete persists after page reload', async ({ page }) => {
    await deleteCard(page, 'Samsung').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Brand deleted successfully!')).toBeVisible({
      timeout: 10000,
    });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('text=Samsung')).toBeHidden();
  });

  test('delete server error shows failure toast and keeps card', async ({
    page,
  }) => {
    await page.route('**/api/brands/**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 404, json: { message: 'not found' } });
      }
      return route.fulfill({ json: { success: true, data: brands } });
    });
    await deleteCard(page, 'Samsung').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Failed to delete brand.')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Samsung')).toBeVisible();
  });
});

test.describe('Brands - pagination', () => {
  const manyBrands = Array.from({ length: 25 }, (_, i) => ({
    _id: `b${i + 10}`,
    name: `Brand ${i + 10}`,
    logo: null,
    isTopBrand: false,
  }));

  mockAdminApi({ brandList: manyBrands });

  test('shows pagination controls when more than one page', async ({
    page,
  }) => {
    await expect(page.getByText('Showing')).toBeVisible();
    await expect(page.getByText('20 of 25 brands')).toBeVisible();
    await expect(page.getByText('1 / 2')).toBeVisible();
    await expect(page.getByRole('button', { name: /Prev/ })).toBeDisabled();
    await expect(page.getByRole('button', { name: /Next/ })).toBeEnabled();
  });

  test('navigates to next page and updates controls', async ({ page }) => {
    await page.getByRole('button', { name: /Next/ }).click();
    await expect(page.getByText('2 / 2')).toBeVisible();
    await expect(page.getByText('5 of 25 brands')).toBeVisible();
    await expect(page.getByRole('button', { name: /Prev/ })).toBeEnabled();
    await expect(page.getByRole('button', { name: /Next/ })).toBeDisabled();
  });

  test('searching while on page 2 hides pagination and shows match', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Next/ }).click();
    await expect(page.getByText('2 / 2')).toBeVisible();
    await page.getByPlaceholder('Search brands...').fill('Brand 11');
    await expect(page.locator('text=Brand 11')).toBeVisible();
    await expect(page.getByRole('button', { name: /Next/ })).toBeHidden();
  });
});

test.describe('Brands - empty and loading states', () => {
  test('shows empty state when no brands', async ({ page }) => {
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
            permissions: ['brands'],
          },
        },
      }),
    );
    await page.route('**/api/brands', (route) =>
      route.fulfill({ json: { success: true, data: [] } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=No brands found.')).toBeVisible({
      timeout: 10000,
    });
  });

  test('shows skeleton loading while fetching', async ({ page }) => {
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
            permissions: ['brands'],
          },
        },
      }),
    );
    // Delay the response so the skeleton state is observable.
    await page.route('**/api/brands', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({ json: { success: true, data: brands } });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.react-loading-skeleton').first()).toBeVisible();
    await expect(page.locator('text=Samsung')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.react-loading-skeleton').first()).toBeHidden();
  });

  test('fetch error shows error toast and empty state', async ({ page }) => {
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
            permissions: ['brands'],
          },
        },
      }),
    );
    await page.route('**/api/brands', (route) =>
      route.fulfill({ status: 500, json: { message: 'fetch boom' } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.locator('text=Error fetching brands.').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=No brands found.')).toBeVisible();
  });
});

test.describe('Brands - authentication and authorization', () => {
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

  test('without required permission shows permission message', async ({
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
    await expect(page.locator('text=Brand Management')).toBeHidden();
  });
});

test.describe('Brands - edge cases', () => {
  mockAdminApi();

  test('long brand name is accepted', async ({ page }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('A'.repeat(200));
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Brand added successfully!')).toBeVisible({
      timeout: 10000,
    });
  });

  test('special characters in name are accepted', async ({ page }) => {
    await page.getByRole('button', { name: /Add Brand/i }).click();
    await page.getByPlaceholder('e.g. Samsung').fill('A&B (2026) #@! <Ltd>');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Brand added successfully!')).toBeVisible({
      timeout: 10000,
    });
  });

  test('rapid open/close of add dialog does not break state', async ({
    page,
  }) => {
    const addBtn = page.getByRole('button', { name: /Add Brand/i });
    for (let i = 0; i < 3; i++) {
      await addBtn.click();
      await expect(page.locator('text=Add New Brand')).toBeVisible();
      await page.getByRole('button', { name: /^Cancel$/i }).click();
      await expect(page.locator('text=Add New Brand')).toBeHidden();
    }
    await expect(page.locator('text=Samsung')).toBeVisible();
  });

  test('null logo field renders No Logo without crashing', async ({ page }) => {
    await expect(page.locator('text=Apple')).toBeVisible();
    await expect(page.locator('text=No Logo')).toBeVisible();
  });

  test('brand without logo and not top renders plain card', async ({
    page,
  }) => {
    await expect(card(page, 'Apple').getByText('Top')).toBeHidden();
    await expect(card(page, 'Apple').getByText('No Logo')).toBeVisible();
  });
});
