import { expect, test } from '@playwright/test';

// E2E tests run against the Vite dev server and mock ALL backend API calls,
// so they are fully deterministic — no backend/DB/Redis required.
// Browsers must be installed first: npx playwright install chromium

const EDIT_URL = '/admin/edit-product/some-product';
const OPTION_ID = 'opt1234567890';
const FLAG_LIVE_ID = 'flagaaa1111111';
const FLAG_DEAD_ID = 'flagdead9999999';

// Create a valid JWT token that passes isTokenExpired check
// Header: {"alg":"HS256","typ":"JWT"}
// Payload: {"exp":9999999999,"adminId":"admin1","permissions":["edit_products"]}
const MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJlZGl0X3Byb2R1Y3RzIl19.fake-signature';

const productFixture = {
  success: true,
  data: {
    _id: 'prod123',
    name: 'Test Cotton Shirt',
    slug: 'some-product',
    isActive: true,
    freeShipping: false,
    finalPrice: 1200,
    finalDiscount: 0,
    finalStock: null,
    purchasePrice: 800,
    thumbnailImage: 'thumb.jpg',
    images: ['a.jpg', 'b.jpg'],
    category: { _id: 'cat123', name: 'Shirts' },
    subCategory: null,
    childCategory: null,
    flags: [
      { _id: FLAG_LIVE_ID, name: 'New Arrival' },
      { _id: FLAG_DEAD_ID, name: 'Deleted Flag' },
    ],
    variants: [
      {
        attributes: [
          {
            option: { _id: OPTION_ID, name: 'Size', values: ['S', 'M', 'L'] },
            value: 'XL', // stored value missing from the live option list
          },
        ],
        stock: 5,
        price: 1200,
        discount: null,
        image: 'variant1.jpg',
      },
    ],
  },
};

const flagsFixture = {
  success: true,
  data: [{ _id: FLAG_LIVE_ID, name: 'New Arrival', isActive: true }],
};

const optionsFixture = {
  message: 'Product Options fetched successfully',
  productOptions: [
    {
      _id: OPTION_ID,
      name: 'Size',
      values: ['S', 'M', 'L'], // NOTE: stored variant value 'XL' is deliberately missing here
    },
  ],
};

const categoriesFixture = { categories: [{ _id: 'cat123', name: 'Shirts' }] };

// Small 1x1 PNG used for variant image file-upload tests.
const TINY_PNG = globalThis.Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

function mockProductApi() {
  test.beforeEach(async ({ page }) => {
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
            permissions: ['edit_products'],
          },
        },
      }),
    );

    await page.route('**/api/products/slug/**', (route) =>
      route.fulfill({ json: productFixture }),
    );
    await page.route('**/api/category', (route) =>
      route.fulfill({ json: categoriesFixture }),
    );
    await page.route('**/api/sub-category', (route) =>
      route.fulfill({ json: { subCategories: [] } }),
    );
    await page.route('**/api/child-category', (route) =>
      route.fulfill({ json: { childCategories: [] } }),
    );
    await page.route('**/api/product-options', (route) =>
      route.fulfill({ json: optionsFixture }),
    );
    await page.route('**/api/flags', (route) =>
      route.fulfill({ json: flagsFixture }),
    );
    await page.route('**/api/brands', (route) =>
      route.fulfill({ json: { data: [] } }),
    );
    await page.route('**/api/getAllProductsAdmin', (route) =>
      route.fulfill({ json: { products: [], totalProducts: 0 } }),
    );
    // Mock the uploads host so variant/product image previews render
    await page.route('**/uploads/**', (route) =>
      route.fulfill({ contentType: 'image/png', body: TINY_PNG }),
    );

    await page.goto(EDIT_URL, { waitUntil: 'networkidle' });

    // Wait for the variant table to be visible (past skeleton)
    await expect(page.locator('table')).toBeVisible({ timeout: 10000 });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

mockProductApi();

test.describe('Product edit form - initial rendering', () => {
  mockProductApi();

  test('renders the variant table and option/value comboboxes', async ({
    page,
  }) => {
    const variantTable = page.locator('table');
    await expect(variantTable).toBeVisible();
    const optionSelect = variantTable.locator('[role="combobox"]').first();
    await expect(optionSelect).toBeVisible();
    await expect(optionSelect).toContainText('Size');
    const valueSelect = variantTable.locator('[role="combobox"]').nth(1);
    await expect(valueSelect).toContainText('XL');
  });
});

test.describe('Product edit form - variants', () => {
  mockProductApi();

  test('saved variant option and value always load, even when the value is missing from the current options list', async ({
    page,
  }) => {
    const variantTable = page.locator('table');
    const optionSelect = variantTable.locator('[role="combobox"]').first();
    await expect(optionSelect).toBeVisible();
    await expect(optionSelect).toContainText('Size');

    // Value select shows the STORED value 'XL' even though the live option
    // list only has S/M/L — regression test for the "value missing" bug.
    const valueSelect = variantTable.locator('[role="combobox"]').nth(1);
    await expect(valueSelect).toContainText('XL');
  });

  test('variant image always loads, can be removed and re-added', async ({
    page,
  }) => {
    const variantImage = page.locator('img[alt="Variant 1"]');
    await expect(variantImage).toBeVisible();

    // Removing the stored image clears the preview and reveals the placeholder
    await variantImage.locator('..').locator('button').click();
    await expect(page.locator('img[alt="Variant 1"]')).toHaveCount(0);
    await expect(page.locator('label[for="variant-image-0"]')).toBeVisible();

    // Re-adding an image file shows a local preview again
    await page.setInputFiles('#variant-image-0', {
      name: 'new-variant.png',
      mimeType: 'image/png',
      buffer: TINY_PNG,
    });
    await expect(page.locator('img[alt="Variant 1"]')).toBeVisible();
  });

  test('variant edits are isolated: adding rows never disturbs neighbouring values', async ({
    page,
  }) => {
    const variantTable = page.locator('table');
    const firstValueSelect = variantTable.locator('[role="combobox"]').nth(1);
    await expect(firstValueSelect).toContainText('XL');

    // Add a second variant row, then add an attribute to it
    await page.getByRole('button', { name: /Add Another Variant/i }).click();
    const addAttributeButtons = page.getByRole('button', {
      name: /Add Attribute/i,
    });
    await expect(addAttributeButtons).toHaveCount(2);
    await addAttributeButtons.nth(1).click();

    // The FIRST variant keeps its stored option/value
    await expect(
      variantTable.locator('[role="combobox"]').first(),
    ).toContainText('Size');
    await expect(
      variantTable.locator('[role="combobox"]').nth(1),
    ).toContainText('XL');

    // Both variant rows have a stock input
    const stockInputs = await page
      .locator('table input[type="number"]')
      .count();
    expect(stockInputs).toBeGreaterThanOrEqual(2);
  });
});

test.describe('Product edit form - flags', () => {
  mockProductApi();

  test('selected flags always render, even when a flag was deleted after the product was saved', async ({
    page,
  }) => {
    // Existing flag renders by name (in the flags multiselect/popover)
    await expect(page.locator('text=New Arrival').first()).toBeVisible();

    // Flag deleted after save must not silently vanish — shows as unavailable
    await expect(page.locator('text=Unavailable flag').first()).toBeVisible();

    // Selection count still includes the missing flag
    await expect(page.locator('text=/2 flag\\(s\\) selected/')).toBeVisible();
  });
});

test.describe('Product edit form - authentication', () => {
  test('without token redirects to admin login', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(EDIT_URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });

  test('with expired token redirects to admin login', async ({ browser }) => {
    const expired =
      'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJlZGl0X3Byb2R1Y3RzIl19.fake';
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      expired,
    );
    await page.goto(EDIT_URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });
});
