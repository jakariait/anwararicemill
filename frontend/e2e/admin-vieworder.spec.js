import { test, expect } from '@playwright/test';

const URL = '/admin/orders/o1';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJlZGl0X29yZGVycyJdfQ.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJlZGl0X29yZGVycyJdfQ.fake';

const order = {
  _id: 'o1',
  orderNo: 'ORD-1001',
  orderStatus: 'pending',
  orderSource: 'web',
  createdAt: '2026-01-05T10:00:00.000Z',
  updatedAt: '2026-01-06T10:00:00.000Z',
  shippingInfo: {
    fullName: 'Alice',
    mobileNo: '01700000000',
    address: 'Dhaka',
    email: 'alice@example.com',
  },
  billingInfo: {
    fullName: 'Alice',
    mobileNo: '01700000000',
    address: 'Dhaka',
    email: 'alice@example.com',
  },
  items: [
    {
      productId: { _id: 'p1', name: 'Widget', productCode: 'W1', variants: [] },
      quantity: 2,
      price: 500,
    },
  ],
  subtotalAmount: 1000,
  deliveryCharge: 60,
  vat: 0,
  totalAmount: 1060,
  advanceAmount: 0,
  dueAmount: 1060,
  specialDiscount: 0,
  adminNote: '',
  note: '',
  customerOrderCount: 1,
  sentToCourier: false,
  deviceInfo:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
  ipAddress: '127.0.0.1',
};

const adjacent = {
  previous: { _id: 'o0', orderNo: 'ORD-1000' },
  next: { _id: 'o2', orderNo: 'ORD-1002' },
};

function mockAdminApi({
  orderData = order,
  adjacentData = adjacent,
  permissions = ['edit_orders'],
} = {}) {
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
            permissions,
          },
        },
      }),
    );

    await page.route('**/api/orders/*/adjacent', (route) =>
      route.fulfill({ json: adjacentData }),
    );

    await page.route('**/api/orders/*', (route) => {
      const method = route.request().method();
      if (method === 'PUT') {
        return route.fulfill({ json: { success: true, order: orderData } });
      }
      return route.fulfill({ json: { success: true, order: orderData } });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'Order Details', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

test.describe('ViewOrderPage - initial rendering', () => {
  mockAdminApi();

  test('renders the order details heading', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Order Details', exact: true }),
    ).toBeVisible();
  });

  test('renders the order number badge', async ({ page }) => {
    await expect(
      page.getByText('#ORD-1001', { exact: true }).first(),
    ).toBeVisible();
  });

  test('renders customer information', async ({ page }) => {
    await expect(page.locator('text=Alice').first()).toBeVisible();
  });

  test('renders the order navigation group', async ({ page }) => {
    await expect(
      page.getByRole('group', { name: 'Order navigation' }),
    ).toBeVisible();
  });

  test('previous and next buttons are enabled with order labels', async ({
    page,
  }) => {
    await expect(
      page.getByRole('button', { name: 'Previous order #ORD-1000' }),
    ).toBeEnabled();
    await expect(
      page.getByRole('button', { name: 'Next order #ORD-1002' }),
    ).toBeEnabled();
  });

  test('renders the status update section with permission', async ({
    page,
  }) => {
    await expect(
      page.getByRole('button', { name: 'Save Changes' }),
    ).toBeVisible();
  });
});

test.describe('ViewOrderPage - adjacent navigation', () => {
  mockAdminApi();

  test('clicking Previous navigates to the previous order', async ({
    page,
  }) => {
    await page
      .getByRole('button', { name: 'Previous order #ORD-1000' })
      .click();
    await expect(page).toHaveURL(/\/admin\/orders\/o0/);
  });

  test('clicking Next navigates to the next order', async ({ page }) => {
    await page.getByRole('button', { name: 'Next order #ORD-1002' }).click();
    await expect(page).toHaveURL(/\/admin\/orders\/o2/);
  });

  test('previous button is disabled when there is no previous order', async ({
    page,
  }) => {
    await page.route('**/api/orders/*/adjacent', (route) =>
      route.fulfill({ json: { previous: null, next: adjacent.next } }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(
      page.getByRole('button', { name: 'No previous order' }),
    ).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Next order #ORD-1002' }),
    ).toBeEnabled();
  });

  test('next button is disabled when there is no next order', async ({
    page,
  }) => {
    await page.route('**/api/orders/*/adjacent', (route) =>
      route.fulfill({ json: { previous: adjacent.previous, next: null } }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(
      page.getByRole('button', { name: 'No next order' }),
    ).toBeDisabled();
  });

  test('adjacent fetch failure leaves both buttons disabled', async ({
    page,
  }) => {
    await page.route('**/api/orders/*/adjacent', (route) =>
      route.fulfill({ status: 500, json: { message: 'adjacent boom' } }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(
      page.getByRole('button', { name: 'No previous order' }),
    ).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'No next order' }),
    ).toBeDisabled();
  });
});

test.describe('ViewOrderPage - keyboard navigation', () => {
  mockAdminApi();

  test('Alt+ArrowRight navigates to the next order', async ({ page }) => {
    await page.keyboard.press('Alt+ArrowRight');
    await expect(page).toHaveURL(/\/admin\/orders\/o2/);
  });

  test('Alt+ArrowLeft navigates to the previous order', async ({ page }) => {
    await page.keyboard.press('Alt+ArrowLeft');
    await expect(page).toHaveURL(/\/admin\/orders\/o0/);
  });

  test('Alt+Arrow does nothing while typing in an input', async ({ page }) => {
    const note = page.getByPlaceholder('Admin note (visible to admins only)');
    await note.click();
    await note.press('Alt+ArrowRight');
    await expect(page).toHaveURL(/\/admin\/orders\/o1/);
  });
});

test.describe('ViewOrderPage - adjacent loading state', () => {
  test('shows a busy navigation group while adjacent orders load', async ({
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
            permissions: ['edit_orders'],
          },
        },
      }),
    );
    await page.route('**/api/orders/*/adjacent', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({ json: adjacent });
    });
    await page.route('**/api/orders/*', (route) =>
      route.fulfill({ json: { success: true, order } }),
    );
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    const group = page.getByRole('group', { name: 'Order navigation' });
    await expect(group).toHaveAttribute('aria-busy', 'true');
    await expect(
      page.getByRole('button', { name: 'No previous order' }),
    ).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Previous order #ORD-1000' }),
    ).toBeEnabled({ timeout: 10000 });
    await expect(group).toHaveAttribute('aria-busy', 'false');
  });
});

test.describe('ViewOrderPage - order loading and error states', () => {
  test('shows a loading skeleton while the order loads', async ({ page }) => {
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
            permissions: ['edit_orders'],
          },
        },
      }),
    );
    await page.route('**/api/orders/*/adjacent', (route) =>
      route.fulfill({ json: adjacent }),
    );
    await page.route('**/api/orders/*', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({ json: { success: true, order } });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.animate-pulse').first()).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Order Details', exact: true }),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.animate-pulse').first()).toBeHidden();
  });

  test('shows an error state when the order fails to load', async ({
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
            permissions: ['edit_orders'],
          },
        },
      }),
    );
    await page.route('**/api/orders/*/adjacent', (route) =>
      route.fulfill({ json: adjacent }),
    );
    await page.route('**/api/orders/*', (route) =>
      route.fulfill({ status: 500, json: { message: 'order boom' } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'Could not load this order' }),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=order boom')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  });
});

test.describe('ViewOrderPage - authorization', () => {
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

  test('without edit_orders permission hides the status update section', async ({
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
            permissions: ['view_orders'],
          },
        },
      }),
    );
    await page.route('**/api/orders/*/adjacent', (route) =>
      route.fulfill({ json: adjacent }),
    );
    await page.route('**/api/orders/*', (route) =>
      route.fulfill({ json: { success: true, order } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'Order Details', exact: true }),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByRole('button', { name: 'Save Changes' }),
    ).toBeHidden();
  });
});

test.describe('ViewOrderPage - edge cases', () => {
  mockAdminApi();

  test('order without billingInfo still renders using shippingInfo', async ({
    page,
  }) => {
    const noBilling = { ...order };
    delete noBilling.billingInfo;
    await page.route('**/api/orders/*', (route) =>
      route.fulfill({ json: { success: true, order: noBilling } }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'Order Details', exact: true }),
    ).toBeVisible();
    await expect(page.locator('text=Alice').first()).toBeVisible();
  });

  test('adjacent orders with null fields disable both buttons', async ({
    page,
  }) => {
    await page.route('**/api/orders/*/adjacent', (route) =>
      route.fulfill({ json: { previous: null, next: null } }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(
      page.getByRole('button', { name: 'No previous order' }),
    ).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'No next order' }),
    ).toBeDisabled();
  });

  test('long customer name is rendered', async ({ page }) => {
    const longName = 'A'.repeat(200);
    const longOrder = {
      ...order,
      shippingInfo: { ...order.shippingInfo, fullName: longName },
      billingInfo: { ...order.billingInfo, fullName: longName },
    };
    await page.route('**/api/orders/*', (route) =>
      route.fulfill({ json: { success: true, order: longOrder } }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText(longName).first()).toBeVisible();
  });

  test('special characters in customer name are rendered', async ({ page }) => {
    const special = 'A&B <Ltd> #@!';
    const specialOrder = {
      ...order,
      shippingInfo: { ...order.shippingInfo, fullName: special },
      billingInfo: { ...order.billingInfo, fullName: special },
    };
    await page.route('**/api/orders/*', (route) =>
      route.fulfill({ json: { success: true, order: specialOrder } }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText(special).first()).toBeVisible();
  });
});
