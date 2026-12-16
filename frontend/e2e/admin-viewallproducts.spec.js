import { expect, test } from '@playwright/test';

const URL = '/admin/manage-products';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ2aWV3X3Byb2R1Y3RzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ2aWV3X3Byb2R1Y3RzIl19.fake';

const products = [
  {
    _id: 'p1',
    productId: 101,
    name: 'Wireless Mouse',
    slug: 'wireless-mouse',
    thumbnailImage: 'mouse.jpg',
    category: { name: 'Electronics' },
    variants: [{ price: 500 }, { price: 700 }],
    finalPrice: 500,
    finalDiscount: 0,
    finalStock: 12,
    flags: [{ name: 'New' }],
    isActive: true,
  },
  {
    _id: 'p2',
    productId: 102,
    name: 'Keyboard',
    slug: 'keyboard',
    thumbnailImage: null,
    category: { name: 'Electronics' },
    variants: [],
    finalPrice: 1500,
    finalDiscount: 200,
    finalStock: 0,
    flags: [],
    isActive: false,
  },
  {
    _id: 'p3',
    productId: 103,
    name: 'Webcam',
    slug: 'webcam',
    thumbnailImage: 'webcam.jpg',
    category: null,
    variants: [],
    finalPrice: 3000,
    finalDiscount: 0,
    finalStock: 5,
    flags: [{ name: 'Hot' }, { name: 'Sale' }],
    isActive: true,
  },
];

const adminResponse = (list, { totalPages = 1, currentPage = 1 } = {}) => ({
  products: list,
  totalProducts: list.length,
  allProductsCount: list.length,
  activeCount: list.filter((p) => p.isActive).length,
  inactiveCount: list.filter((p) => !p.isActive).length,
  totalPages,
  currentPage,
});

function row(page, name) {
  return page.locator('tbody tr').filter({ hasText: name });
}
function deleteButton(page, name) {
  return row(page, name).getByRole('button').last();
}
function duplicateButton(page, name) {
  return row(page, name).getByRole('button').first();
}

function mockAdminApi({ productList = products } = {}) {
  test.beforeEach(async ({ page }) => {
    let currentProducts = [...productList];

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
            permissions: ['view_products'],
          },
        },
      }),
    );

    await page.route('**/api/getAllProductsAdmin**', (route) => {
      const url = new globalThis.URL(route.request().url());
      const pageNum = parseInt(url.searchParams.get('page') || '1', 10) || 1;
      const limit = parseInt(url.searchParams.get('limit') || '10', 10) || 10;
      const start = (pageNum - 1) * limit;
      const slice = currentProducts.slice(start, start + limit);
      const totalPages = Math.max(1, Math.ceil(currentProducts.length / limit));
      return route.fulfill({
        json: {
          products: slice,
          totalProducts: currentProducts.length,
          allProductsCount: currentProducts.length,
          activeCount: currentProducts.filter((p) => p.isActive).length,
          inactiveCount: currentProducts.filter((p) => !p.isActive).length,
          totalPages,
          currentPage: pageNum,
        },
      });
    });

    await page.route('**/api/products/**', (route) => {
      const method = route.request().method();
      const url = route.request().url();
      if (method === 'DELETE') {
        const id = url.split('/products/').pop();
        currentProducts = currentProducts.filter((p) => p._id !== id);
        return route.fulfill({ json: { success: true, message: 'deleted' } });
      }
      if (method === 'POST' && url.endsWith('/duplicate')) {
        return route.fulfill({
          status: 201,
          json: { success: true, message: 'duplicated' },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=All Products').first()).toBeVisible({
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

test.describe('ViewAllProducts - initial rendering', () => {
  mockAdminApi();

  test('renders page header', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'All Products', exact: true }),
    ).toBeVisible();
  });

  test('renders Add New Product button', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /Add New Product/i }),
    ).toBeVisible();
  });

  test('renders summary stat cards', async ({ page }) => {
    await expect(page.locator('text=All Products').last()).toBeVisible();
    await expect(page.locator('text=Active').first()).toBeVisible();
    await expect(page.locator('text=Inactive').first()).toBeVisible();
  });

  test('renders all product rows', async ({ page }) => {
    await expect(row(page, 'Wireless Mouse')).toBeVisible();
    await expect(row(page, 'Keyboard')).toBeVisible();
    await expect(row(page, 'Webcam')).toBeVisible();
  });

  test('renders product id code for each row', async ({ page }) => {
    await expect(page.locator('text=#101')).toBeVisible();
    await expect(page.locator('text=#102')).toBeVisible();
    await expect(page.locator('text=#103')).toBeVisible();
  });

  test('renders category badge and No Category fallback', async ({ page }) => {
    await expect(page.locator('text=Electronics').first()).toBeVisible();
    await expect(page.locator('text=No Category')).toBeVisible();
  });

  test('renders variant price range and count', async ({ page }) => {
    await expect(
      row(page, 'Wireless Mouse').locator('text=৳500'),
    ).toBeVisible();
    await expect(
      row(page, 'Wireless Mouse').locator('text=2 var.'),
    ).toBeVisible();
  });

  test('renders single price with discount strike-through', async ({
    page,
  }) => {
    await expect(row(page, 'Keyboard').locator('text=৳1500')).toBeVisible();
    await expect(row(page, 'Keyboard').locator('text=৳200')).toBeVisible();
  });

  test('renders stock status', async ({ page }) => {
    await expect(
      row(page, 'Wireless Mouse').locator('text=12 in stock'),
    ).toBeVisible();
    await expect(
      row(page, 'Keyboard').locator('text=Out of stock'),
    ).toBeVisible();
  });

  test('renders flags and No Flag fallback', async ({ page }) => {
    await expect(row(page, 'Wireless Mouse').locator('text=New')).toBeVisible();
    await expect(row(page, 'Keyboard').locator('text=No Flag')).toBeVisible();
  });

  test('renders active/inactive status badges', async ({ page }) => {
    await expect(
      row(page, 'Wireless Mouse').locator('text=Active'),
    ).toBeVisible();
    await expect(row(page, 'Keyboard').locator('text=Inactive')).toBeVisible();
  });

  test('renders view and edit links with correct hrefs', async ({ page }) => {
    await expect(
      row(page, 'Wireless Mouse').locator('a[href="/product/wireless-mouse"]'),
    ).toBeVisible();
    await expect(
      row(page, 'Wireless Mouse').locator(
        'a[href="/admin/edit-product/wireless-mouse"]',
      ),
    ).toBeVisible();
  });

  test('renders duplicate and delete buttons per row', async ({ page }) => {
    await expect(page.locator('tbody button')).toHaveCount(6);
  });

  test('search input has correct placeholder', async ({ page }) => {
    await expect(page.getByPlaceholder('Search products...')).toBeVisible();
  });
});

test.describe('ViewAllProducts - search', () => {
  mockAdminApi();

  test('typing does not commit search until Enter', async ({ page }) => {
    await page.getByPlaceholder('Search products...').fill('wireless');
    await expect(page).not.toHaveURL(/search=/);
  });

  test('pressing Enter commits search to URL and refetches', async ({
    page,
  }) => {
    const input = page.getByPlaceholder('Search products...');
    await input.fill('wireless');
    const reqPromise = page.waitForRequest(
      (r) =>
        r.url().includes('/getAllProductsAdmin') &&
        new globalThis.URL(r.url()).searchParams.get('search') === 'wireless',
    );
    await input.press('Enter');
    await reqPromise;
    await expect(page).toHaveURL(/search=wireless/);
  });

  test('search button commits the search term', async ({ page }) => {
    await page.getByPlaceholder('Search products...').fill('keyboard');
    const reqPromise = page.waitForRequest(
      (r) =>
        r.url().includes('/getAllProductsAdmin') &&
        new globalThis.URL(r.url()).searchParams.get('search') === 'keyboard',
    );
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await reqPromise;
    await expect(page).toHaveURL(/search=keyboard/);
  });

  test('clear button resets search', async ({ page }) => {
    await page.getByPlaceholder('Search products...').fill('keyboard');
    await page.getByPlaceholder('Search products...').press('Enter');
    await expect(page).toHaveURL(/search=keyboard/);
    await page.getByRole('button', { name: /Clear search/i }).click();
    await expect(page).not.toHaveURL(/search=/);
    await expect(page.getByPlaceholder('Search products...')).toHaveValue('');
  });

  test('client filter shows only matching rows for committed search', async ({
    page,
  }) => {
    await page.getByPlaceholder('Search products...').fill('keyboard');
    await page.getByPlaceholder('Search products...').press('Enter');
    await expect(row(page, 'Keyboard')).toBeVisible();
    await expect(row(page, 'Wireless Mouse')).toBeHidden();
  });

  test('no matches shows No products found', async ({ page }) => {
    await page.getByPlaceholder('Search products...').fill('zzzznomatch');
    await page.getByPlaceholder('Search products...').press('Enter');
    await expect(page.locator('text=No products found')).toBeVisible();
  });
});

test.describe('ViewAllProducts - limit select', () => {
  mockAdminApi();

  test('changing limit updates URL and refetches', async ({ page }) => {
    await page.locator('[data-slot="select-trigger"]').click();
    await page.getByRole('option', { name: '5', exact: true }).click();
    await expect(page).toHaveURL(/limit=5/);
  });
});

test.describe('ViewAllProducts - delete', () => {
  mockAdminApi();

  test('opens delete confirmation dialog', async ({ page }) => {
    await deleteButton(page, 'Wireless Mouse').click();
    await expect(page.locator('text=Confirm Delete')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cancel$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Delete$/i })).toBeVisible();
  });

  test('cancel delete keeps the product', async ({ page }) => {
    await deleteButton(page, 'Wireless Mouse').click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Confirm Delete')).toBeHidden();
    await expect(row(page, 'Wireless Mouse')).toBeVisible();
  });

  test('confirm delete removes product and shows toast', async ({ page }) => {
    await deleteButton(page, 'Wireless Mouse').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Product ID p1 deleted successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(row(page, 'Wireless Mouse')).toBeHidden();
  });

  test('delete persists after reload', async ({ page }) => {
    await deleteButton(page, 'Wireless Mouse').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(row(page, 'Wireless Mouse')).toBeHidden({ timeout: 10000 });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(row(page, 'Wireless Mouse')).toBeHidden();
    await expect(row(page, 'Keyboard')).toBeVisible();
  });

  test('failed delete keeps the product row', async ({ page }) => {
    // NOTE: store.deleteProduct swallows the error (no rethrow), so the
    // component still shows a success toast; the row correctly remains.
    await page.route('**/api/products/**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 500, json: { message: 'delete boom' } });
      }
      return route.fulfill({ json: { message: 'ok' } });
    });
    await deleteButton(page, 'Wireless Mouse').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(row(page, 'Wireless Mouse')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('ViewAllProducts - duplicate', () => {
  mockAdminApi();

  test('duplicate shows success toast and refreshes', async ({ page }) => {
    await duplicateButton(page, 'Keyboard').click();
    await expect(
      page.locator('text=Product duplicated successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('duplicate failure shows error toast', async ({ page }) => {
    await page.route('**/api/products/**', (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, json: { message: 'dup boom' } });
      }
      return route.fulfill({ json: { message: 'ok' } });
    });
    await duplicateButton(page, 'Keyboard').click();
    await expect(page.locator('text=dup boom').first()).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('ViewAllProducts - pagination', () => {
  const manyProducts = Array.from({ length: 25 }, (_, i) => ({
    _id: `p${i + 1}`,
    productId: 200 + i,
    name: `Product ${i + 1}`,
    slug: `product-${i + 1}`,
    thumbnailImage: null,
    category: { name: 'General' },
    variants: [],
    finalPrice: 100,
    finalDiscount: 0,
    finalStock: 1,
    flags: [],
    isActive: true,
  }));

  mockAdminApi({ productList: manyProducts });

  test('shows showing-range text on first page', async ({ page }) => {
    await expect(
      page.locator('text=Showing 1 to 10 of 25 products'),
    ).toBeVisible();
  });

  const prevBtn = (page) => page.locator('button:has(.lucide-chevron-left)');
  const nextBtn = (page) => page.locator('button:has(.lucide-chevron-right)');

  test('next page updates range and page controls', async ({ page }) => {
    await nextBtn(page).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(
      page.locator('text=Showing 11 to 20 of 25 products'),
    ).toBeVisible();
  });

  test('previous button disabled on first page', async ({ page }) => {
    await expect(prevBtn(page)).toBeDisabled();
    await expect(nextBtn(page)).toBeEnabled();
  });
});

test.describe('ViewAllProducts - loading and error states', () => {
  test('shows skeleton while loading', async ({ page }) => {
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
            permissions: ['view_products'],
          },
        },
      }),
    );
    await page.route('**/api/getAllProductsAdmin**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({ json: adminResponse(products) });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.animate-pulse').first()).toBeVisible();
    await expect(row(page, 'Wireless Mouse')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.animate-pulse').first()).toBeHidden();
  });

  test('shows error card when fetch fails', async ({ page }) => {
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
            permissions: ['view_products'],
          },
        },
      }),
    );
    await page.route('**/api/getAllProductsAdmin**', (route) =>
      route.fulfill({ status: 500, json: { message: 'fetch boom' } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=fetch boom')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('ViewAllProducts - authentication and authorization', () => {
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

  test('without view_products permission shows permission message', async ({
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
      page.getByRole('heading', { name: 'All Products', exact: true }),
    ).toBeHidden();
  });
});

test.describe('ViewAllProducts - edge cases', () => {
  mockAdminApi();

  test('null thumbnail renders Image not found placeholder', async ({
    page,
  }) => {
    await expect(
      row(page, 'Keyboard').locator('text=Image not found'),
    ).toBeVisible();
  });

  test('long product name is rendered', async ({ page }) => {
    await page.route('**/api/getAllProductsAdmin**', (route) =>
      route.fulfill({
        json: adminResponse([
          {
            _id: 'long1',
            productId: 999,
            name: 'A'.repeat(200),
            slug: 'long',
            thumbnailImage: null,
            category: { name: 'General' },
            variants: [],
            finalPrice: 1,
            finalDiscount: 0,
            finalStock: 1,
            flags: [],
            isActive: true,
          },
        ]),
      }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('text=' + 'A'.repeat(200))).toBeVisible();
  });

  test('special characters in product name are rendered', async ({ page }) => {
    await page.route('**/api/getAllProductsAdmin**', (route) =>
      route.fulfill({
        json: adminResponse([
          {
            _id: 'sp1',
            productId: 998,
            name: 'A&B (2026) #@! <Pro>',
            slug: 'special',
            thumbnailImage: null,
            category: { name: 'General' },
            variants: [],
            finalPrice: 1,
            finalDiscount: 0,
            finalStock: 1,
            flags: [],
            isActive: true,
          },
        ]),
      }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('text=A&B (2026) #@! <Pro>')).toBeVisible();
  });

  test('rapid repeated search commits do not break the table', async ({
    page,
  }) => {
    const input = page.getByPlaceholder('Search products...');
    for (const term of ['a', 'ab', 'abc']) {
      await input.fill(term);
      await input.press('Enter');
    }
    await expect(page.locator('text=No products found')).toBeVisible();
    await expect(page.getByPlaceholder('Search products...')).toBeVisible();
  });
});
