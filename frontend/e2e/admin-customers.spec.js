import { test, expect } from '@playwright/test';

const URL = '/admin/customers';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ2aWV3X2N1c3RvbWVycyIsImRlbGV0ZV9jdXN0b21lcnMiXX0.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ2aWV3X2N1c3RvbWVycyJdfQ.fake';

const ALL_PERMISSIONS = ['view_customers', 'delete_customers'];

const makeOrderCustomer = (over = {}) => ({
  phone: over.phone || '01700000001',
  fullName: over.fullName ?? 'Alice',
  email: over.email ?? 'alice@example.com',
  address: over.address ?? 'Dhaka',
  orderCount: over.orderCount ?? 3,
  totalSpent: over.totalSpent ?? 1500,
  pending: over.pending ?? 1,
  approved: over.approved ?? 1,
  intransit: over.intransit ?? 0,
  delivered: over.delivered ?? 1,
  returned: over.returned ?? 0,
  cancelled: over.cancelled ?? 0,
  lastOrderDate: over.lastOrderDate || '2026-01-05T10:00:00.000Z',
  products:
    over.products === undefined
      ? [{ productId: 'p1', name: 'Widget', quantity: 2, image: 'w.jpg' }]
      : over.products,
  ...over,
});

const DEFAULT_ORDER_CUSTOMERS = [
  makeOrderCustomer({ phone: '01700000001', fullName: 'Alice' }),
  makeOrderCustomer({
    phone: '01700000002',
    fullName: 'Bob',
    email: 'bob@example.com',
    address: 'Khulna',
    orderCount: 1,
    totalSpent: 500,
    pending: 0,
    approved: 0,
    delivered: 1,
    lastOrderDate: '2026-02-06T11:00:00.000Z',
    products: [{ productId: 'p2', name: 'Gadget', quantity: 1, image: null }],
  }),
];

const makeUser = (over = {}) => ({
  _id: over._id || 'u1',
  fullName: over.fullName ?? 'Carol',
  email: over.email ?? 'carol@example.com',
  phone: over.phone ?? '01900000000',
  address: over.address ?? 'Rajshahi',
  rewardPoints: over.rewardPoints ?? 10,
  createdAt: over.createdAt || '2026-01-01T00:00:00.000Z',
  userImage: over.userImage === undefined ? null : over.userImage,
  accountDeletion:
    over.accountDeletion === undefined
      ? { requested: false }
      : over.accountDeletion,
  ...over,
});

const DEFAULT_USERS = [
  makeUser({ _id: 'u1', fullName: 'Carol', email: 'carol@example.com' }),
  makeUser({
    _id: 'u2',
    fullName: 'Dave',
    email: 'dave@example.com',
    phone: '01800000000',
    address: 'Barishal',
    rewardPoints: 5,
    createdAt: '2026-03-01T00:00:00.000Z',
    userImage: 'd.jpg',
    accountDeletion: {
      requested: true,
      requestedAt: '2026-04-01T00:00:00.000Z',
    },
  }),
];

const DEFAULT_ORDERS_BY_PHONE = {
  '01700000001': [
    {
      _id: 'o1',
      orderNo: '000123',
      orderStatus: 'delivered',
      paymentStatus: 'paid',
      totalAmount: 1000,
      dueAmount: 0,
      createdAt: '2026-01-05T10:00:00.000Z',
      paymentMethod: 'cash_on_delivery',
      deliveryMethod: 'home_delivery',
      items: [
        {
          _id: 'it1',
          productId: {
            _id: 'p1',
            name: 'Widget',
            productCode: 'W1',
            images: ['w.jpg'],
          },
          quantity: 2,
          price: 500,
        },
      ],
    },
  ],
};

const fromOrderTable = (page) =>
  page.locator('table').filter({ hasText: 'Total Spent' });

const customerTable = (page) =>
  page.locator('table').filter({ hasText: 'SL No.' });

const fromOrderRow = (page, name) =>
  fromOrderTable(page).locator('tbody tr').filter({ hasText: name });

const customerRow = (page, name) =>
  customerTable(page).locator('tbody tr').filter({ hasText: name });

async function setup(
  page,
  {
    orderCustomers = DEFAULT_ORDER_CUSTOMERS,
    totalCustomers = orderCustomers.length,
    totalPages = Math.max(1, Math.ceil(totalCustomers / 10)),
    users = DEFAULT_USERS,
    ordersByPhone = DEFAULT_ORDERS_BY_PHONE,
    permissions = ALL_PERMISSIONS,
    statuses = {},
    delay = 0,
    waitReady = true,
    gotoWait = 'networkidle',
  } = {},
) {
  let currentUsers = users.map((u) => ({ ...u }));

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
          permissions,
        },
      },
    }),
  );

  await page.route('**/api/orders/customers**', async (route) => {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    if (statuses.ordersCustomers) {
      return route.fulfill({
        status: statuses.ordersCustomers,
        json: { success: false, message: 'orders customers down' },
      });
    }
    const url = new globalThis.URL(route.request().url());
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const limit = parseInt(url.searchParams.get('limit') || '10', 10) || 10;
    const pageNum = parseInt(url.searchParams.get('page') || '1', 10) || 1;
    let list = orderCustomers;
    if (search) {
      list = list.filter((c) =>
        [c.fullName, c.phone, c.email, c.address]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(search)),
      );
    }
    const total = totalCustomers;
    const pages = totalPages;
    const slice = list.slice((pageNum - 1) * limit, pageNum * limit);
    return route.fulfill({
      json: {
        success: true,
        customers: slice,
        totalCustomers: total,
        totalPages: pages,
      },
    });
  });

  await page.route('**/api/orders/customer/*', (route) => {
    const phone = decodeURIComponent(
      new globalThis.URL(route.request().url()).pathname.split('/').pop(),
    );
    return route.fulfill({
      json: { success: true, orders: ordersByPhone[phone] || [] },
    });
  });

  await page.route('**/api/getAllUsers', async (route) => {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    if (statuses.users) {
      return route.fulfill({
        status: statuses.users,
        json: { success: false, message: 'users down' },
      });
    }
    return route.fulfill({ json: { users: currentUsers } });
  });

  await page.route('**/api/deleteUser/*', (route) => {
    if (statuses.delete) {
      return route.fulfill({
        status: statuses.delete,
        json: { success: false, message: 'delete boom' },
      });
    }
    const id = new globalThis.URL(route.request().url()).pathname
      .split('/')
      .pop();
    currentUsers = currentUsers.filter((u) => u._id !== id);
    return route.fulfill({ json: { success: true, message: 'deleted' } });
  });

  await page.goto(URL, { waitUntil: gotoWait });
  if (waitReady) {
    await expect(
      page.getByRole('heading', { name: 'Customers from Orders', exact: true }),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByRole('heading', { name: 'Customer List', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  }
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => {
    localStorage.removeItem('token');
  });
});

test.describe('Customers - initial rendering', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('renders both section headers', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Customers from Orders', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Customer List', exact: true }),
    ).toBeVisible();
  });

  test('renders order-customer rows with names', async ({ page }) => {
    await expect(fromOrderRow(page, 'Alice')).toBeVisible();
    await expect(fromOrderRow(page, 'Bob')).toBeVisible();
  });

  test('renders order-customer total spent', async ({ page }) => {
    await expect(
      fromOrderRow(page, 'Alice').getByText('Tk. 1,500.00'),
    ).toBeVisible();
    await expect(
      fromOrderRow(page, 'Bob').getByText('Tk. 500.00'),
    ).toBeVisible();
  });

  test('renders New and Repeat badges', async ({ page }) => {
    await expect(
      fromOrderRow(page, 'Alice').getByText('Repeat', { exact: true }),
    ).toBeVisible();
    await expect(
      fromOrderRow(page, 'Bob').getByText('New', { exact: true }),
    ).toBeVisible();
  });

  test('renders the customer count summary', async ({ page }) => {
    const summary = page
      .locator('div.flex.flex-wrap.items-center.gap-2.text-sm')
      .first();
    await expect(summary).toContainText('2');
    await expect(summary).toBeVisible();
  });

  test('renders the repeat-on-page badge', async ({ page }) => {
    await expect(page.getByText('1 repeat on this page')).toBeVisible();
  });

  test('renders search input and Search button', async ({ page }) => {
    await expect(
      page.getByPlaceholder('Search by name, phone, email or address…'),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Search', exact: true }),
    ).toBeDisabled();
  });

  test('renders Export CSV and rows selector', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /Export CSV/ }),
    ).toBeEnabled();
    await expect(page.getByLabel('Customers per page')).toBeVisible();
  });

  test('renders registered user rows', async ({ page }) => {
    await expect(customerRow(page, 'Carol')).toBeVisible();
    await expect(customerRow(page, 'Dave')).toBeVisible();
  });

  test('renders account deletion status badges', async ({ page }) => {
    await expect(
      customerRow(page, 'Carol').getByText('Active', { exact: true }),
    ).toBeVisible();
    await expect(
      customerRow(page, 'Dave').getByText(/Requested/),
    ).toBeVisible();
  });

  test('renders the Customer List search and sort controls', async ({
    page,
  }) => {
    await expect(
      page.getByPlaceholder('Search by name or email'),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Download As CSV/ }),
    ).toBeVisible();
  });
});

test.describe('Customers from Orders - search', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('search button applies the filter', async ({ page }) => {
    await page
      .getByPlaceholder('Search by name, phone, email or address…')
      .fill('Bob');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(fromOrderRow(page, 'Bob')).toBeVisible();
    await expect(fromOrderRow(page, 'Alice')).toHaveCount(0);
  });

  test('Enter key applies the search', async ({ page }) => {
    await page
      .getByPlaceholder('Search by name, phone, email or address…')
      .fill('Alice');
    await page
      .getByPlaceholder('Search by name, phone, email or address…')
      .press('Enter');
    await expect(fromOrderRow(page, 'Alice')).toBeVisible();
    await expect(fromOrderRow(page, 'Bob')).toHaveCount(0);
  });

  test('search sends the search query param', async ({ page }) => {
    const started = page.waitForRequest(
      (r) =>
        /\/api\/orders\/customers\?/.test(r.url()) &&
        new globalThis.URL(r.url()).searchParams.get('search') === 'Bob',
    );
    await page
      .getByPlaceholder('Search by name, phone, email or address…')
      .fill('Bob');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await started;
  });

  test('clear button resets the search', async ({ page }) => {
    await page
      .getByPlaceholder('Search by name, phone, email or address…')
      .fill('Bob');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(fromOrderRow(page, 'Alice')).toHaveCount(0);
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(fromOrderRow(page, 'Alice')).toBeVisible();
    await expect(fromOrderRow(page, 'Bob')).toBeVisible();
  });

  test('no matches shows an empty state with a clear action', async ({
    page,
  }) => {
    await page
      .getByPlaceholder('Search by name, phone, email or address…')
      .fill('zzz');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(
      page.getByText('No customers found', { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText('Try a different search term or clear the search.'),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Clear search' }).last(),
    ).toBeVisible();
  });
});

test.describe('Customers from Orders - rows per page and pagination', () => {
  const many = Array.from({ length: 15 }, (_, i) =>
    makeOrderCustomer({
      phone: `017${String(i).padStart(8, '0')}`,
      fullName: `Cust${i}`,
      orderCount: 1,
    }),
  );

  test.beforeEach(async ({ page }) => {
    await setup(page, {
      orderCustomers: many,
      totalCustomers: 15,
      totalPages: 2,
    });
  });

  test('changing rows per page requests the new limit', async ({ page }) => {
    const started = page.waitForRequest(
      (r) =>
        /\/api\/orders\/customers\?/.test(r.url()) &&
        new globalThis.URL(r.url()).searchParams.get('limit') === '5',
    );
    await page.getByLabel('Customers per page').click();
    await page.getByRole('option', { name: '5', exact: true }).click();
    await started;
  });

  test('next page loads the following page', async ({ page }) => {
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page.getByText(/Page 2 of 2/)).toBeVisible();
  });

  test('previous page is disabled on the first page', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'Previous page' }),
    ).toBeDisabled();
  });

  test('shows the showing-range text', async ({ page }) => {
    await expect(
      page.getByText(/Showing 1 to 10 of 15 customers/),
    ).toBeVisible();
  });
});

test.describe('Customers from Orders - export and dialog', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('exporting downloads a CSV file', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export CSV/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('customers_from_orders.csv');
  });

  test('View opens the customer orders dialog', async ({ page }) => {
    await fromOrderRow(page, 'Alice')
      .getByRole('button', { name: 'View', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('#000123')).toBeVisible();
    await expect(dialog.getByText('Widget').first()).toBeVisible();
  });

  test('dialog shows an empty message when the customer has no orders', async ({
    page,
  }) => {
    await setup(page, { ordersByPhone: {} });
    await fromOrderRow(page, 'Alice')
      .getByRole('button', { name: 'View', exact: true })
      .click();
    await expect(
      page.getByRole('dialog').getByText('No orders found.'),
    ).toBeVisible();
  });

  test('View order navigates to the order detail page', async ({ page }) => {
    await fromOrderRow(page, 'Alice')
      .getByRole('button', { name: 'View', exact: true })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'View order' })
      .click();
    await expect(page).toHaveURL(/\/admin\/orders\/o1/);
  });
});

test.describe('Customer List - search and sort', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('search filters by name', async ({ page }) => {
    await page.getByPlaceholder('Search by name or email').fill('carol');
    await expect(customerRow(page, 'Carol')).toBeVisible();
    await expect(customerRow(page, 'Dave')).toHaveCount(0);
  });

  test('search filters by email', async ({ page }) => {
    await page
      .getByPlaceholder('Search by name or email')
      .fill('dave@example.com');
    await expect(customerRow(page, 'Dave')).toBeVisible();
    await expect(customerRow(page, 'Carol')).toHaveCount(0);
  });

  test('no matches shows the empty message', async ({ page }) => {
    await page.getByPlaceholder('Search by name or email').fill('zzz');
    await expect(page.getByText('No customers found.')).toBeVisible();
  });

  test('sort oldest first reorders rows', async ({ page }) => {
    await page.getByRole('combobox').nth(2).click();
    await page.getByRole('option', { name: 'Oldest First' }).click();
    const firstRow = customerTable(page).locator('tbody tr').first();
    await expect(firstRow).toContainText('Carol');
  });
});

test.describe('Customer List - export and pagination', () => {
  test('download as CSV downloads a file', async ({ page }) => {
    await setup(page);
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download As CSV/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('customers.csv');
  });

  test('paginates when there are more than one page', async ({ page }) => {
    const manyUsers = Array.from({ length: 12 }, (_, i) =>
      makeUser({ _id: `u${i}`, fullName: `User${i}`, email: `user${i}@e.com` }),
    );
    await setup(page, { users: manyUsers });
    await expect(page.getByText('Page 1 of 2')).toBeVisible();
    await page
      .locator('div.bg-muted\\/30')
      .last()
      .getByRole('button')
      .last()
      .click();
    await expect(page.getByText('Page 2 of 2')).toBeVisible();
  });
});

test.describe('Customer List - delete', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('opens the delete confirmation dialog', async ({ page }) => {
    await customerRow(page, 'Carol').getByRole('button').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Confirm Delete')).toBeVisible();
    await expect(
      dialog.getByText(/Are you sure you want to delete this customer/),
    ).toBeVisible();
  });

  test('cancel keeps the customer', async ({ page }) => {
    await customerRow(page, 'Carol').getByRole('button').click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect(customerRow(page, 'Carol')).toBeVisible();
  });

  test('confirm delete removes the customer and shows a toast', async ({
    page,
  }) => {
    const del = page.waitForRequest(
      (r) => r.method() === 'DELETE' && /\/api\/deleteUser\/u1$/.test(r.url()),
    );
    await customerRow(page, 'Carol').getByRole('button').click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await del;
    await expect(
      page.getByText('Customer deleted successfully').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(customerRow(page, 'Carol')).toHaveCount(0);
  });

  test('delete failure shows an error toast and keeps the customer', async ({
    page,
  }) => {
    await page.route('**/api/deleteUser/*', (route) =>
      route.fulfill({
        status: 500,
        json: { success: false, message: 'delete boom' },
      }),
    );
    await customerRow(page, 'Carol').getByRole('button').click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await expect(page.getByText('delete boom').first()).toBeVisible({
      timeout: 10000,
    });
    await expect(customerRow(page, 'Carol')).toBeVisible();
  });
});

test.describe('Customers - loading and fetch errors', () => {
  test('shows skeleton rows while loading', async ({ page }) => {
    await setup(page, {
      delay: 900,
      waitReady: false,
      gotoWait: 'domcontentloaded',
    });
    await expect(page.locator('.animate-pulse').first()).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Customers from Orders', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('order-customers fetch failure shows an error toast', async ({
    page,
  }) => {
    await setup(page, { statuses: { ordersCustomers: 500 }, waitReady: false });
    await expect(page.getByText('orders customers down').first()).toBeVisible({
      timeout: 10000,
    });
  });

  test('users fetch failure shows an error toast', async ({ page }) => {
    await setup(page, { statuses: { users: 500 }, waitReady: false });
    await expect(page.getByText('users down').first()).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Customers - authorization', () => {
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

  test('without view_customers permission shows the permission message', async ({
    page,
  }) => {
    await setup(page, { permissions: ['delete_customers'], waitReady: false });
    await expect(
      page.getByText('You do not have permission to access this section.'),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByRole('heading', { name: 'Customers from Orders', exact: true }),
    ).toHaveCount(0);
  });
});

test.describe('Customers - edge cases', () => {
  test('missing order-customer fields fall back to N/A', async ({ page }) => {
    await setup(page, {
      orderCustomers: [
        makeOrderCustomer({
          fullName: '',
          email: '',
          phone: '',
          address: '',
          products: [],
        }),
      ],
      totalCustomers: 1,
      totalPages: 1,
    });
    const row = fromOrderTable(page).locator('tbody tr').first();
    await expect(row.getByText('N/A').first()).toBeVisible();
  });

  test('missing user fields fall back to N/A', async ({ page }) => {
    await setup(page, {
      users: [makeUser({ fullName: '', email: '', phone: '', address: '' })],
    });
    const row = customerTable(page).locator('tbody tr').first();
    await expect(row.getByText('N/A').first()).toBeVisible();
  });

  test('long customer name is rendered', async ({ page }) => {
    const longName = 'A'.repeat(200);
    await setup(page, {
      orderCustomers: [makeOrderCustomer({ fullName: longName })],
      totalCustomers: 1,
      totalPages: 1,
    });
    await expect(fromOrderRow(page, longName)).toBeVisible();
  });

  test('special characters in names are rendered', async ({ page }) => {
    await setup(page, {
      orderCustomers: [makeOrderCustomer({ fullName: 'A&B <Ltd> #@!' })],
      totalCustomers: 1,
      totalPages: 1,
    });
    await expect(fromOrderRow(page, 'A&B <Ltd> #@!')).toBeVisible();
  });

  test('zero total spent renders 0.00', async ({ page }) => {
    await setup(page, {
      orderCustomers: [makeOrderCustomer({ totalSpent: 0, orderCount: 1 })],
      totalCustomers: 1,
      totalPages: 1,
    });
    await expect(
      fromOrderTable(page).locator('tbody tr').first().getByText('Tk. 0.00'),
    ).toBeVisible();
  });
});
