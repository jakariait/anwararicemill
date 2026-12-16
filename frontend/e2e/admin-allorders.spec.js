import { expect, test } from '@playwright/test';

const URL = '/admin/manage-orders';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ2aWV3X29yZGVycyJdfQ.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ2aWV3X29yZGVycyJdfQ.fake';

const makeOrder = (over = {}) => ({
  _id: over._id || 'o1',
  orderNo: over.orderNo || 'ORD-1001',
  orderSource: over.orderSource || 'web',
  orderStatus: over.orderStatus || 'pending',
  createdAt: over.createdAt || '2026-01-05T10:00:00.000Z',
  shippingInfo: over.shippingInfo || {
    fullName: 'Alice',
    mobileNo: '01700000000',
    address: 'Dhaka',
    email: 'alice@example.com',
  },
  items: over.items || [
    {
      productId: { name: 'Widget', thumbnailImage: 'w.jpg', variants: [] },
      quantity: 2,
      price: 500,
    },
  ],
  totalAmount: over.totalAmount ?? 1000,
  dueAmount: over.dueAmount ?? 1000,
  note: over.note || '',
  sentToCourier: over.sentToCourier || false,
  customerOrderCount: over.customerOrderCount ?? 1,
  ...over,
});

const orders = [
  makeOrder({ _id: 'o1', orderNo: 'ORD-1001', orderStatus: 'pending' }),
  makeOrder({
    _id: 'o2',
    orderNo: 'ORD-1002',
    orderSource: 'admin',
    orderStatus: 'delivered',
    createdAt: '2026-02-06T11:00:00.000Z',
    shippingInfo: {
      fullName: 'Bob',
      mobileNo: '01800000000',
      address: 'Khulna',
      email: 'bob@example.com',
    },
    items: [
      {
        productId: { name: 'Gadget', thumbnailImage: null, variants: [] },
        quantity: 1,
        price: 2000,
      },
    ],
    totalAmount: 2000,
    dueAmount: 0,
    customerOrderCount: 3,
    customerTotalSpent: 5000,
  }),
  makeOrder({
    _id: 'o3',
    orderNo: 'ORD-1003',
    orderStatus: 'pending',
    createdAt: '2026-03-07T12:00:00.000Z',
    shippingInfo: {
      fullName: 'Carol',
      mobileNo: '01900000000',
      address: 'Rajshahi',
      email: 'carol@example.com',
    },
    items: [
      {
        productId: { name: 'Gizmo', thumbnailImage: null, variants: [] },
        quantity: 1,
        price: 1500,
      },
    ],
    totalAmount: 1500,
    dueAmount: 1500,
  }),
];

function row(page, orderNo) {
  return page.locator('tbody tr').filter({ hasText: orderNo });
}

function mockAdminApi({ orderList = orders } = {}) {
  test.beforeEach(async ({ page }) => {
    let currentOrders = [...orderList];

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
            permissions: ['view_orders'],
          },
        },
      }),
    );

    await page.route('**/api/orders**', (route) => {
      const url = new globalThis.URL(route.request().url());
      const status = url.searchParams.get('orderStatus');
      const limit = parseInt(url.searchParams.get('limit') || '10', 10) || 10;
      const pageNum = parseInt(url.searchParams.get('page') || '1', 10) || 1;
      const search = url.searchParams.get('search');

      if (status) {
        const matching = currentOrders.filter((o) => o.orderStatus === status);
        return route.fulfill({
          json: {
            success: true,
            orders: matching.slice(0, 1),
            totalOrders: matching.length,
            totalPages: 1,
            currentPage: 1,
          },
        });
      }

      let list = currentOrders;
      if (search) {
        const needle = search.toLowerCase();
        list = list.filter(
          (o) =>
            o.orderNo.toLowerCase().includes(needle) ||
            o.shippingInfo?.fullName?.toLowerCase().includes(needle) ||
            o.shippingInfo?.mobileNo?.toLowerCase().includes(needle),
        );
      }
      const total = list.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const slice = list.slice((pageNum - 1) * limit, pageNum * limit);
      return route.fulfill({
        json: {
          success: true,
          orders: slice,
          totalOrders: total,
          totalPages,
          currentPage: pageNum,
        },
      });
    });

    await page.route('**/api/orders/**', (route) => {
      const method = route.request().method();
      const url = route.request().url();
      if (method === 'PUT' && url.endsWith('/bulk-update-status')) {
        const body = route.request().postDataJSON() || {};
        const ids = body.orderIds || [];
        currentOrders = currentOrders.map((o) =>
          ids.includes(o._id) ? { ...o, orderStatus: body.orderStatus } : o,
        );
        return route.fulfill({
          json: { success: true, totalUpdated: ids.length },
        });
      }
      if (method === 'DELETE' && url.endsWith('/bulk-delete')) {
        const body = route.request().postDataJSON() || {};
        const ids = body.orderIds || [];
        currentOrders = currentOrders.filter((o) => !ids.includes(o._id));
        return route.fulfill({
          json: { success: true, totalDeleted: ids.length },
        });
      }
      const id = url.split('/orders/').pop();
      if (method === 'DELETE') {
        currentOrders = currentOrders.filter((o) => o._id !== id);
        return route.fulfill({ json: { success: true, message: 'deleted' } });
      }
      if (method === 'PUT') {
        const body = route.request().postDataJSON() || {};
        currentOrders = currentOrders.map((o) =>
          o._id === id ? { ...o, ...body } : o,
        );
        return route.fulfill({
          json: {
            success: true,
            order: currentOrders.find((o) => o._id === id),
          },
        });
      }
      return route.fulfill({
        json: { success: true, order: currentOrders.find((o) => o._id === id) },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'All Orders', exact: true }),
    ).toBeVisible({ timeout: 10000 });
    await expect(row(page, 'ORD-1001')).toBeVisible({ timeout: 10000 });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

test.describe('AllOrders - initial rendering', () => {
  mockAdminApi();

  test('renders page heading and count badge', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'All Orders', exact: true }),
    ).toBeVisible();
    await expect(page.getByText('3', { exact: true }).first()).toBeVisible();
  });

  test('renders subtitle text', async ({ page }) => {
    await expect(
      page.locator('text=Review, update, and export customer orders.'),
    ).toBeVisible();
  });

  test('renders all status tabs', async ({ page }) => {
    for (const label of [
      'All',
      'Pending',
      'Approved',
      'In Transit',
      'Delivered',
      'Returned',
      'Cancelled',
    ]) {
      await expect(
        page.getByRole('button', { name: new RegExp(`^${label}`) }),
      ).toBeVisible();
    }
  });

  test('renders order rows with order numbers', async ({ page }) => {
    await expect(row(page, 'ORD-1001')).toBeVisible();
    await expect(row(page, 'ORD-1002')).toBeVisible();
    await expect(row(page, 'ORD-1003')).toBeVisible();
  });

  test('renders customer names', async ({ page }) => {
    await expect(row(page, 'ORD-1001').getByText('Alice')).toBeVisible();
    await expect(row(page, 'ORD-1002').getByText('Bob')).toBeVisible();
  });

  test('renders product names', async ({ page }) => {
    await expect(row(page, 'ORD-1001').getByText('Widget')).toBeVisible();
    await expect(row(page, 'ORD-1002').getByText('Gadget')).toBeVisible();
  });

  test('renders total amount', async ({ page }) => {
    await expect(row(page, 'ORD-1001').getByText('Tk. 1,000.00')).toBeVisible();
  });

  test('renders order source badge', async ({ page }) => {
    await expect(row(page, 'ORD-1001').getByText('Web')).toBeVisible();
    await expect(row(page, 'ORD-1002').getByText('Admin')).toBeVisible();
  });

  test('renders view and delete buttons per row', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'View order ORD-1001' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Delete order ORD-1001' }),
    ).toBeVisible();
  });

  test('search input is present', async ({ page }) => {
    await expect(page.getByRole('searchbox')).toBeVisible();
  });

  test('rows-per-page select is present', async ({ page }) => {
    await expect(page.getByLabel('Items per page')).toBeVisible();
  });

  test('download button is present', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /Download All Orders/ }),
    ).toBeVisible();
  });
});

test.describe('AllOrders - status tabs', () => {
  mockAdminApi();

  test('switching to Pending tab filters and updates URL', async ({ page }) => {
    await page.getByRole('button', { name: /Pending/ }).click();
    await expect(page).toHaveURL(/status=pending/);
    await expect(row(page, 'ORD-1001')).toBeVisible();
    await expect(row(page, 'ORD-1002')).toBeHidden();
  });

  test('All tab restores all orders', async ({ page }) => {
    await page.getByRole('button', { name: /Pending/ }).click();
    await expect(row(page, 'ORD-1002')).toBeHidden();
    await page.getByRole('button', { name: /^All/ }).click();
    await expect(row(page, 'ORD-1002')).toBeVisible();
  });
});

test.describe('AllOrders - search', () => {
  mockAdminApi();

  test('pressing Enter applies the search', async ({ page }) => {
    await page.getByRole('searchbox').fill('Bob');
    await page.getByRole('searchbox').press('Enter');
    await expect(page.locator('text=Search results for')).toBeVisible();
    await expect(row(page, 'ORD-1002')).toBeVisible();
    await expect(row(page, 'ORD-1001')).toBeHidden();
  });

  test('apply search button applies the search', async ({ page }) => {
    await page.getByRole('searchbox').fill('Carol');
    await page.getByRole('button', { name: 'Apply search' }).click();
    await expect(row(page, 'ORD-1003')).toBeVisible();
    await expect(row(page, 'ORD-1001')).toBeHidden();
  });

  test('clear search restores all orders', async ({ page }) => {
    await page.getByRole('searchbox').fill('Bob');
    await page.getByRole('searchbox').press('Enter');
    await expect(row(page, 'ORD-1001')).toBeHidden();
    await page.locator('button[aria-label="Clear search"]').first().click();
    await expect(row(page, 'ORD-1001')).toBeVisible();
    await expect(row(page, 'ORD-1002')).toBeVisible();
  });

  test('no matches shows No matching orders', async ({ page }) => {
    await page.getByRole('searchbox').fill('zzzznomatch');
    await page.getByRole('searchbox').press('Enter');
    await expect(page.locator('text=No matching orders')).toBeVisible();
  });
});

test.describe('AllOrders - sorting', () => {
  mockAdminApi();

  test('clicking a sortable header toggles aria-sort', async ({ page }) => {
    const header = page.locator('th[aria-sort="descending"]').first();
    await expect(header).toBeVisible();
    await page.getByRole('button', { name: 'Sort by Order No & Date' }).click();
    await expect(
      page.locator('th[aria-sort="ascending"]').first(),
    ).toBeVisible();
  });
});

test.describe('AllOrders - pagination', () => {
  const manyOrders = Array.from({ length: 15 }, (_, i) =>
    makeOrder({
      _id: `op${i}`,
      orderNo: i === 0 ? 'ORD-1001' : `ORD-20${String(i).padStart(2, '0')}`,
      shippingInfo: {
        fullName: `User${i}`,
        mobileNo: `017${i}`,
        address: 'X',
        email: '',
      },
    }),
  );

  mockAdminApi({ orderList: manyOrders });

  test('shows pagination controls and next page works', async ({ page }) => {
    await expect(
      page.locator('text=Showing 1 to 10 of 15 entries'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(
      page.locator('text=Showing 11 to 15 of 15 entries'),
    ).toBeVisible();
  });

  test('previous page disabled on first page', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'Previous page' }),
    ).toBeDisabled();
  });
});

test.describe('AllOrders - date filter', () => {
  mockAdminApi();

  test('apply dates is disabled until a date is chosen', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'Apply dates' }),
    ).toBeDisabled();
    await page.locator('#orders-start-date').fill('2026-01-01');
    await expect(
      page.getByRole('button', { name: 'Apply dates' }),
    ).toBeEnabled();
  });

  test('applying dates triggers a fetch with startDate', async ({ page }) => {
    const started = page.waitForRequest(
      (r) =>
        r.url().includes('/api/orders') &&
        new globalThis.URL(r.url()).searchParams.get('startDate') ===
          '2026-01-01',
    );
    await page.locator('#orders-start-date').fill('2026-01-01');
    await page.getByRole('button', { name: 'Apply dates' }).click();
    await started;
  });
});

test.describe('AllOrders - single delete', () => {
  mockAdminApi();

  test('opens delete confirmation dialog', async ({ page }) => {
    await page.getByRole('button', { name: 'Delete order ORD-1001' }).click();
    await expect(page.locator('text=Confirm Delete')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cancel$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Delete$/i })).toBeVisible();
  });

  test('cancel delete keeps the order', async ({ page }) => {
    await page.getByRole('button', { name: 'Delete order ORD-1001' }).click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Confirm Delete')).toBeHidden();
    await expect(row(page, 'ORD-1001')).toBeVisible();
  });

  test('confirm delete removes order and shows toast', async ({ page }) => {
    await page.getByRole('button', { name: 'Delete order ORD-1001' }).click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Order deleted successfully')).toBeVisible({
      timeout: 10000,
    });
    await expect(row(page, 'ORD-1001')).toBeHidden();
  });

  test('delete failure shows error toast and keeps order', async ({ page }) => {
    await page.route('**/api/orders/**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 500, json: { message: 'delete boom' } });
      }
      return route.fulfill({ json: { success: true, orders } });
    });
    await page.getByRole('button', { name: 'Delete order ORD-1001' }).click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=delete boom')).toBeVisible({
      timeout: 10000,
    });
    await expect(row(page, 'ORD-1001')).toBeVisible();
  });
});

test.describe('AllOrders - bulk selection', () => {
  mockAdminApi();

  test('select all shows the bulk action bar', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Select all orders' }).check();
    await expect(page.locator('text=3 orders selected')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Bulk update status' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Bulk delete' }),
    ).toBeVisible();
  });

  test('clear selection hides the bulk action bar', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Select all orders' }).check();
    await expect(page.locator('text=3 orders selected')).toBeVisible();
    await page.getByRole('button', { name: 'Clear selection' }).click();
    await expect(page.locator('text=3 orders selected')).toBeHidden();
  });

  test('bulk update status succeeds', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Select all orders' }).check();
    await page.getByRole('button', { name: 'Bulk update status' }).click();
    await expect(page.locator('text=Bulk Update Order Status')).toBeVisible();
    await page.getByLabel('New Status').click();
    await page.getByRole('option', { name: 'Approved' }).click();
    await page.getByRole('button', { name: 'Update', exact: true }).click();
    await expect(
      page.locator('text=3 orders updated successfully'),
    ).toBeVisible({
      timeout: 10000,
    });
  });

  test('bulk delete succeeds', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Select all orders' }).check();
    await page.getByRole('button', { name: 'Bulk delete' }).click();
    await expect(page.locator('text=Confirm Bulk Delete')).toBeVisible();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=3 orders deleted successfully'),
    ).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=No orders found')).toBeVisible();
  });
});

test.describe('AllOrders - download CSV', () => {
  mockAdminApi();

  test('downloads a CSV file', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download All Orders/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^Orders_.*\.csv$/);
    await expect(
      page.locator('text=Downloaded 3 orders successfully'),
    ).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('AllOrders - loading, error and empty states', () => {
  test('shows loading skeleton while fetching', async ({ page }) => {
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
            permissions: ['view_orders'],
          },
        },
      }),
    );
    await page.route('**/api/orders**', async (route) => {
      const url = new globalThis.URL(route.request().url());
      if (url.searchParams.get('orderStatus')) {
        return route.fulfill({
          json: { success: true, totalOrders: 0, orders: [] },
        });
      }
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({
        json: {
          success: true,
          orders,
          totalOrders: orders.length,
          totalPages: 1,
          currentPage: 1,
        },
      });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('text=Loading orders')).toBeVisible();
    await expect(row(page, 'ORD-1001')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Loading orders')).toBeHidden();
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
            permissions: ['view_orders'],
          },
        },
      }),
    );
    await page.route('**/api/orders**', (route) => {
      const url = new globalThis.URL(route.request().url());
      if (url.searchParams.get('orderStatus')) {
        return route.fulfill({
          json: { success: true, totalOrders: 0, orders: [] },
        });
      }
      return route.fulfill({ status: 500, json: { message: 'orders boom' } });
    });
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=Could not load orders')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=orders boom')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  });

  test('shows empty state when there are no orders', async ({ page }) => {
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
            permissions: ['view_orders'],
          },
        },
      }),
    );
    await page.route('**/api/orders**', (route) => {
      const url = new globalThis.URL(route.request().url());
      if (url.searchParams.get('orderStatus')) {
        return route.fulfill({
          json: { success: true, totalOrders: 0, orders: [] },
        });
      }
      return route.fulfill({
        json: {
          success: true,
          orders: [],
          totalOrders: 0,
          totalPages: 1,
          currentPage: 1,
        },
      });
    });
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=No orders found')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('AllOrders - authentication and authorization', () => {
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

  test('without view_orders permission shows permission message', async ({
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
      page.getByRole('heading', { name: 'All Orders', exact: true }),
    ).toBeHidden();
  });
});

test.describe('AllOrders - edge cases', () => {
  mockAdminApi();

  test('missing shipping info falls back to N/A', async ({ page }) => {
    await page.route('**/api/orders**', (route) => {
      const url = new globalThis.URL(route.request().url());
      if (url.searchParams.get('orderStatus')) {
        return route.fulfill({
          json: { success: true, totalOrders: 0, orders: [] },
        });
      }
      return route.fulfill({
        json: {
          success: true,
          orders: [
            makeOrder({
              _id: 'onull',
              orderNo: 'ORD-9999',
              shippingInfo: null,
              items: [],
            }),
          ],
          totalOrders: 1,
          totalPages: 1,
          currentPage: 1,
        },
      });
    });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(row(page, 'ORD-9999').getByText('N/A').first()).toBeVisible();
  });

  test('long customer name is rendered', async ({ page }) => {
    const longName = 'A'.repeat(200);
    await page.route('**/api/orders**', (route) => {
      const url = new globalThis.URL(route.request().url());
      if (url.searchParams.get('orderStatus')) {
        return route.fulfill({
          json: { success: true, totalOrders: 0, orders: [] },
        });
      }
      return route.fulfill({
        json: {
          success: true,
          orders: [
            makeOrder({
              _id: 'olong',
              orderNo: 'ORD-9998',
              shippingInfo: {
                fullName: longName,
                mobileNo: '1',
                address: 'x',
                email: '',
              },
              items: [],
            }),
          ],
          totalOrders: 1,
          totalPages: 1,
          currentPage: 1,
        },
      });
    });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(row(page, 'ORD-9998').getByText(longName)).toBeVisible();
  });

  test('special characters in customer name are rendered', async ({ page }) => {
    await page.route('**/api/orders**', (route) => {
      const url = new globalThis.URL(route.request().url());
      if (url.searchParams.get('orderStatus')) {
        return route.fulfill({
          json: { success: true, totalOrders: 0, orders: [] },
        });
      }
      return route.fulfill({
        json: {
          success: true,
          orders: [
            makeOrder({
              _id: 'osp',
              orderNo: 'ORD-9997',
              shippingInfo: {
                fullName: 'A&B <Ltd> #@!',
                mobileNo: '1',
                address: 'x',
                email: '',
              },
              items: [],
            }),
          ],
          totalOrders: 1,
          totalPages: 1,
          currentPage: 1,
        },
      });
    });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(
      row(page, 'ORD-9997').getByText('A&B <Ltd> #@!'),
    ).toBeVisible();
  });
});
