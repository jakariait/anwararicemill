import { expect, test } from '@playwright/test';

const URL = '/admin/product-options';

const MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJwcm9kdWN0X3NpemUiXX0.fake-signature';

const productOptionsFixture = [
  { _id: '1', name: 'Size', values: [{ value: 'S', numberOfProduct: 1 }] },
];

function optionRow(page, name) {
  return page.getByText(name, { exact: true }).locator('..').locator('..');
}
function editBtn(page, name) {
  return optionRow(page, name).locator('button').first();
}
function deleteBtn(page, name) {
  return optionRow(page, name).locator('button').last();
}

function mockProductOptionsApi({
  options = productOptionsFixture,
  createFails = false,
  updateFails = false,
  deleteFails = false,
  delayMs = 0,
} = {}) {
  test.beforeEach(async ({ page }) => {
    let currentOptions = [...options];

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
            permissions: ['product_size'],
          },
        },
      }),
    );

    await page.route('**/api/product-options/**', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      const id = route.request().url().split('/product-options/').pop();
      if (route.request().method() === 'PUT') {
        if (updateFails) {
          return route.fulfill({
            status: 500,
            json: { message: 'update boom' },
          });
        }
        const body = JSON.parse(route.request().postData() || '{}');
        currentOptions = currentOptions.map((o) =>
          o._id === id ? { ...o, ...body } : o,
        );
        return route.fulfill({ json: { message: 'ok' } });
      }
      if (route.request().method() === 'DELETE') {
        if (deleteFails) {
          return route.fulfill({
            status: 404,
            json: { message: 'delete boom' },
          });
        }
        currentOptions = currentOptions.filter((o) => o._id !== id);
        return route.fulfill({ json: { message: 'ok' } });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.route('**/api/product-options', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (route.request().method() === 'GET') {
        return route.fulfill({ json: { productOptions: currentOptions } });
      }
      if (createFails) {
        return route.fulfill({ status: 500, json: { message: 'create boom' } });
      }
      const body = JSON.parse(route.request().postData() || '{}');
      currentOptions.push({ _id: 'opt-new', ...body });
      return route.fulfill({ json: { message: 'ok' } });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=Product Option Management')).toBeVisible({
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

mockProductOptionsApi();

test.describe('Product options - initial rendering', () => {
  mockProductOptionsApi();

  test('renders page header', async ({ page }) => {
    await expect(page.locator('text=Product Option Management')).toBeVisible();
    await expect(page.getByPlaceholder('Search by name...')).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Add Option/i }),
    ).toBeVisible();
  });

  test('renders product option table with name and values', async ({
    page,
  }) => {
    await expect(page.getByText('Size', { exact: true })).toBeVisible();
    await expect(page.getByText('S (1)', { exact: true })).toBeVisible();
  });
});

test.describe('Product options - search', () => {
  mockProductOptionsApi();

  test('search filters options and shows empty state', async ({ page }) => {
    await page.getByPlaceholder('Search by name...').fill('zzz');
    await expect(page.getByText('Size', { exact: true })).toBeHidden();
    await expect(page.locator('text=No product options found.')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Product options - create', () => {
  mockProductOptionsApi();

  test('open create dialog', async ({ page }) => {
    await page.getByRole('button', { name: /Add Option/i }).click();
    await expect(page.locator('text=Add New Product Option')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('input#name')).toBeVisible();
    await expect(page.locator('input#value-0')).toBeVisible();
  });

  test('create validation requires name', async ({ page }) => {
    await page.getByRole('button', { name: /Add Option/i }).click();
    await expect(page.locator('text=Name is required')).toBeVisible();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Name is required.')).toBeVisible({
      timeout: 10000,
    });
  });

  test('create product option adds to list and shows toast', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Option/i }).click();
    await page.locator('input#name').fill('Color');
    await page.locator('input#value-0').fill('Red');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Product option added successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Color', { exact: true })).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByText('Red (1)', { exact: true })).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Product options - create server error', () => {
  mockProductOptionsApi({ createFails: true });

  test('create server error shows error toast', async ({ page }) => {
    await page.getByRole('button', { name: /Add Option/i }).click();
    await page.locator('input#name').fill('FailOption');
    await page.locator('input#value-0').fill('Red');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=create boom')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Product options - create saving state', () => {
  mockProductOptionsApi({ delayMs: 400 });

  test('create shows saving state while submitting', async ({ page }) => {
    await page.getByRole('button', { name: /Add Option/i }).click();
    await page.locator('input#name').fill('New Option');
    await page.locator('input#value-0').fill('Red');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeVisible();
    await expect(
      page.locator('text=Product option added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Product options - edit', () => {
  mockProductOptionsApi();

  test('open edit dialog prefilled with option values', async ({ page }) => {
    await editBtn(page, 'Size').click();
    await expect(page.locator('text=Edit Product Option')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('input#name')).toHaveValue('Size');
    await expect(page.locator('input#value-0')).toHaveValue('S');
  });

  test('update product option shows toast and updates table', async ({
    page,
  }) => {
    await editBtn(page, 'Size').click();
    await page.locator('input#name').fill('Size XL');
    await page.locator('input#value-0').fill('Large');
    await page.getByRole('button', { name: /^(Save|Update)$/i }).click();
    await expect(
      page.locator('text=Product option updated successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Size XL', { exact: true })).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByText('Large (1)', { exact: true })).toBeVisible({
      timeout: 10000,
    });
  });

  test('edit cancel discards changes', async ({ page }) => {
    await editBtn(page, 'Size').click();
    await page.locator('input#name').fill('Tampered');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Edit Product Option')).toBeHidden();
    await expect(page.getByText('Size', { exact: true })).toBeVisible();
  });
});

test.describe('Product options - update server error', () => {
  mockProductOptionsApi({ updateFails: true });

  test('update server error shows error toast', async ({ page }) => {
    await editBtn(page, 'Size').click();
    await page.locator('input#name').fill('FailOption');
    await page.getByRole('button', { name: /^(Save|Update)$/i }).click();
    await expect(page.locator('text=update boom')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Product options - edit saving state', () => {
  mockProductOptionsApi({ delayMs: 400 });

  test('edit shows saving state while submitting', async ({ page }) => {
    await editBtn(page, 'Size').click();
    await page.locator('input#name').fill('Size XL');
    await page.getByRole('button', { name: /^(Save|Update)$/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeVisible();
    await expect(
      page.locator('text=Product option updated successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Product options - delete', () => {
  mockProductOptionsApi();

  test('open delete confirmation dialog', async ({ page }) => {
    await deleteBtn(page, 'Size').click();
    await expect(page.locator('text=Confirm Delete')).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.locator('text=Are you sure you want to delete option'),
    ).toBeVisible();
    await expect(
      page.locator('strong').filter({ hasText: 'Size' }),
    ).toBeVisible();
  });

  test('confirm delete removes option and shows toast', async ({ page }) => {
    await deleteBtn(page, 'Size').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Product option deleted successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Size', { exact: true })).toBeHidden();
  });

  test('delete persists after page reload', async ({ page }) => {
    await deleteBtn(page, 'Size').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Product option deleted successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText('Size', { exact: true })).toBeHidden();
  });

  test('cancel delete keeps option', async ({ page }) => {
    await deleteBtn(page, 'Size').click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Confirm Delete')).toBeHidden();
    await expect(page.getByText('Size', { exact: true })).toBeVisible();
  });
});

test.describe('Product options - delete server error', () => {
  mockProductOptionsApi({ deleteFails: true });

  test('delete server error shows failure toast and keeps option', async ({
    page,
  }) => {
    await deleteBtn(page, 'Size').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Failed to delete product option.'),
    ).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.locator('table td').filter({ hasText: 'Size' }),
    ).toBeVisible();
  });
});

test.describe('Product options - empty and loading states', () => {
  test('shows empty state when no options', async ({ page }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA Admin',
            token: MOCK_JWT,
            permissions: ['product_size'],
          },
        },
      }),
    );
    await page.route('**/api/product-options', (route) =>
      route.fulfill({ json: { productOptions: [] } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=No product options found.')).toBeVisible({
      timeout: 10000,
    });
  });

  test('shows loader while loading', async ({ page }) => {
    const context = await page.context().browser().newContext();
    const loadingPage = await context.newPage();
    await loadingPage.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await loadingPage.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA Admin',
            token: MOCK_JWT,
            permissions: ['product_size'],
          },
        },
      }),
    );
    await loadingPage.route('**/api/product-options', async (route) => {
      await new Promise((r) => setTimeout(r, 900));
      await route.fulfill({ json: { productOptions: productOptionsFixture } });
    });
    await loadingPage.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(loadingPage.locator('.animate-spin')).toBeVisible();
    await expect(loadingPage.getByText('Size', { exact: true })).toBeVisible({
      timeout: 10000,
    });
    await context.close();
  });
});

test.describe('Product options - authentication', () => {
  test('without token redirects to admin login', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });

  test('with expired token redirects to admin login', async ({ browser }) => {
    const expired =
      'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJwcm9kdWN0X3NpemUiXX0.fake';
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      expired,
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });
});
