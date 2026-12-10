import { test, expect } from '@playwright/test';

const URL = '/admin/category';

const MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjYXRlZ29yeSJdfQ.fake-signature';

const cats = [
  {
    _id: 'cat1',
    name: 'Electronics',
    showOnNavbar: true,
    showOnHomePage: false,
  },
];

const TINY_PNG = globalThis.Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

test.beforeEach(async ({ page }) => {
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
          permissions: ['category'],
        },
      },
    }),
  );
  await page.route('**/api/category', (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ json: { categories: cats } });
    }
    return route.fulfill({ json: { message: 'ok' } });
  });
  await page.route('**/api/category/**', (route) =>
    route.fulfill({ json: { message: 'ok' } }),
  );

  await page.goto(URL, { waitUntil: 'networkidle' });
  await expect(page.locator('text=Electronics')).toBeVisible({
    timeout: 10000,
  });
});

test.describe('Category management', () => {
  test('lists categories', async ({ page }) => {
    await expect(page.locator('text=Electronics')).toBeVisible();
  });

  test('search filters', async ({ page }) => {
    await page.getByPlaceholder('Search categories...').fill('zzz');
    await expect(page.locator('text=No categories found.')).toBeVisible();
  });

  test('create requires name', async ({ page }) => {
    await page.getByRole('button', { name: /Add Category/i }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Category name is required')).toBeVisible();
  });

  test('create success', async ({ page }) => {
    await page.getByRole('button', { name: /Add Category/i }).click();
    await page.locator('input#name').fill('Books');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Category added successfully!')).toBeVisible(
      { timeout: 10000 },
    );
  });

  test('create with image shows preview and succeeds', async ({ page }) => {
    await page.getByRole('button', { name: /Add Category/i }).click();
    await page.locator('input#name').fill('WithImage');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'img.png',
      mimeType: 'image/png',
      buffer: TINY_PNG,
    });
    await expect(page.locator('img[alt="Preview"]')).toBeVisible();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Category added successfully!')).toBeVisible(
      { timeout: 10000 },
    );
  });

  test('edit category', async ({ page }) => {
    await page.locator('tbody button').nth(0).click();
    await expect(page.locator('text=Edit Category')).toBeVisible();
    await page.locator('input#name').fill('Electronics2');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(
      page.locator('text=Category updated successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('delete category', async ({ page }) => {
    await page.locator('tbody button').nth(1).click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Category deleted successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Category extra', () => {
  test('cancel delete keeps category', async ({ page }) => {
    await page.locator('tbody button').nth(1).click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Electronics')).toBeVisible();
  });

  test('create server error shows toast', async ({ page }) => {
    await page.route('**/api/category', (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, json: { message: 'boom' } });
      }
      return route.fulfill({ json: { categories: cats } });
    });
    await page.getByRole('button', { name: /Add Category/i }).click();
    await page.locator('input#name').fill('FailCat');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=boom')).toBeVisible({ timeout: 10000 });
  });

  test('empty state', async ({ page }) => {
    await page.route('**/api/category', (route) =>
      route.fulfill({ json: { categories: [] } }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('text=No categories found.')).toBeVisible({
      timeout: 10000,
    });
  });
});
