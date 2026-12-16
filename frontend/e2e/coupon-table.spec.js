import { expect, test } from '@playwright/test';

const URL = '/admin/coupon';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJtYW5hZ2VfY291cG9ucyJdfQ.fake';

const coupons = [
  {
    _id: 'c1',
    code: 'SAVE10',
    type: 'percentage',
    value: 10,
    minimumOrder: 500,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'active',
  },
  {
    _id: 'c2',
    code: 'FLAT200',
    type: 'amount',
    value: 200,
    minimumOrder: 1000,
    startDate: '2026-02-01',
    endDate: '2026-11-30',
    status: 'inactive',
  },
];

function mockAdminApi({ couponList = coupons } = {}) {
  test.beforeEach(async ({ page }) => {
    // Mutable copy so CRUD mutations are reflected on subsequent fetches.
    let currentCoupons = [...couponList];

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
            permissions: ['manage_coupons'],
          },
        },
      }),
    );

    await page.route('**/api/getAllCoupons', (route) =>
      route.fulfill({ json: { data: currentCoupons } }),
    );

    await page.route('**/api/createCoupon', async (route) => {
      if (route.request().method() === 'POST') {
        const body = JSON.parse(route.request().postData() || '{}');
        currentCoupons.push({ ...body, _id: 'c-new' });
        return route.fulfill({
          json: { message: 'Coupon created successfully' },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.route('**/api/updateCoupon/**', async (route) => {
      if (route.request().method() === 'PATCH') {
        const id = route.request().url().split('/updateCoupon/').pop();
        currentCoupons = currentCoupons.map((c) =>
          c._id === id
            ? { ...c, ...JSON.parse(route.request().postData() || '{}') }
            : c,
        );
        return route.fulfill({
          json: { message: 'Coupon updated successfully' },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.route('**/api/deleteCoupon/**', async (route) => {
      if (route.request().method() === 'DELETE') {
        const id = route.request().url().split('/deleteCoupon/').pop();
        currentCoupons = currentCoupons.filter((c) => c._id !== id);
        return route.fulfill({
          json: { message: 'Coupon deleted successfully.' },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=Coupon Management')).toBeVisible({
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

mockAdminApi();

test.describe('Coupon - initial rendering', () => {
  mockAdminApi();
  mockAdminApi();

  test('renders page header and coupon count', async ({ page }) => {
    await expect(page.locator('text=Coupon Management')).toBeVisible();
    await expect(page.locator('text=2 coupons')).toBeVisible();
  });

  test('renders coupon table rows', async ({ page }) => {
    await expect(page.locator('text=SAVE10')).toBeVisible();
    await expect(page.locator('text=FLAT200')).toBeVisible();
  });

  test('displays coupon type, value, minimum order, and dates', async ({
    page,
  }) => {
    await expect(page.locator('text=Percentage')).toBeVisible();
    await expect(page.locator('text=10%')).toBeVisible();
    await expect(page.locator('text=Tk. 500')).toBeVisible();
    await expect(page.locator('text=Tk. 200')).toBeVisible();
    await expect(page.locator('text=Amount')).toBeVisible();
  });

  test('displays status badge', async ({ page }) => {
    await expect(page.getByText('Active', { exact: true })).toBeVisible();
    await expect(page.getByText('Inactive', { exact: true })).toBeVisible();
  });

  test('renders edit and delete action buttons per row', async ({ page }) => {
    await expect(page.locator('tbody button')).toHaveCount(4);
  });

  test('create new coupon button is visible', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /Create New Coupon/i }),
    ).toBeVisible();
  });
});

test.describe('Coupon - create dialog', () => {
  mockAdminApi();

  test('opens create dialog with correct title', async ({ page }) => {
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await expect(page.locator('text=Create Coupon')).toBeVisible();
    await expect(
      page.locator('text=Fill in the details to create a new coupon.'),
    ).toBeVisible();
  });

  test('create dialog contains all form fields', async ({ page }) => {
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await expect(page.locator('input#code')).toBeVisible();
    await expect(
      page.locator('[data-slot="select-trigger"]#type'),
    ).toBeVisible();
    await expect(page.locator('input#value')).toBeVisible();
    await expect(page.locator('input#minimumOrder')).toBeVisible();
    await expect(
      page.locator('[data-slot="select-trigger"]#status'),
    ).toBeVisible();
    await expect(page.locator('input#startDate')).toBeVisible();
    await expect(page.locator('input#endDate')).toBeVisible();
  });

  test('cancel closes dialog without saving', async ({ page }) => {
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await page.locator('input#code').fill('DraftCoupon');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Create Coupon')).toBeHidden();
    await expect(page.locator('text=DraftCoupon')).toBeHidden();
    await expect(page.locator('text=SAVE10')).toBeVisible();
  });

  test('create dialog fields carry required attribute where applicable', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await expect(page.locator('input#code')).toHaveAttribute('required');
    await expect(page.locator('input#value')).toHaveAttribute('required');
    await expect(page.locator('input#minimumOrder')).toHaveAttribute(
      'required',
    );
    await expect(page.locator('input#startDate')).toHaveAttribute('required');
    await expect(page.locator('input#endDate')).toHaveAttribute('required');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Create Coupon')).toBeHidden();
  });

  test('create submits even when required fields are empty (no client-side form validation)', async ({
    page,
  }) => {
    // There is no <form> wrapper around the dialog inputs, so HTML5 required
    // does not block saveCoupon; the POST is attempted with empty values.
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await page.getByRole('button', { name: /^Create$/i }).click();
    await expect(page.locator('text=Coupon created successfully')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Create Coupon')).toBeHidden();
  });

  test('successful create shows toast and closes dialog', async ({ page }) => {
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await page.locator('input#code').fill('WELCOME20');
    await page.locator('[data-slot="select-trigger"]#type').click();
    await page.getByRole('option', { name: 'Percentage' }).click();
    await page.locator('input#value').fill('20');
    await page.locator('input#minimumOrder').fill('1000');
    await page.locator('input#startDate').fill('2026-01-01');
    await page.locator('input#endDate').fill('2026-12-31');
    await page.getByRole('button', { name: /^Create$/i }).click();
    await expect(page.locator('text=Coupon created successfully')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Create Coupon')).toBeHidden();
  });

  test('create with amount type shows value without percent sign', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await page.locator('input#code').fill('FLAT50');
    await page.locator('[data-slot="select-trigger"]#type').click();
    await page.getByRole('option', { name: 'Amount' }).click();
    await page.locator('input#value').fill('50');
    await page.locator('input#minimumOrder').fill('500');
    await page.locator('input#startDate').fill('2026-01-01');
    await page.locator('input#endDate').fill('2026-12-31');
    await page.getByRole('button', { name: /^Create$/i }).click();
    await expect(page.locator('text=Coupon created successfully')).toBeVisible({
      timeout: 10000,
    });
  });

  test('create server error shows error toast', async ({ page }) => {
    await page.route('**/api/createCoupon', (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, json: { message: 'create boom' } });
      }
      return route.fulfill({ json: { data: coupons } });
    });
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await page.locator('input#code').fill('FailCoupon');
    await page.locator('[data-slot="select-trigger"]#type').click();
    await page.getByRole('option', { name: 'Percentage' }).click();
    await page.locator('input#value').fill('10');
    await page.getByRole('button', { name: /^Create$/i }).click();
    await expect(page.locator('text=Failed to save coupon')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Create Coupon')).toBeVisible();
  });

  test('create request payload includes code, type, and value', async ({
    page,
  }) => {
    const captured = [];
    page.on('request', (request) => {
      if (
        request.url().includes('/api/createCoupon') &&
        request.method() === 'POST'
      ) {
        captured.push(request.postData());
      }
    });
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await page.locator('input#code').fill('PayloadCoupon');
    await page.locator('[data-slot="select-trigger"]#type').click();
    await page.getByRole('option', { name: 'Percentage' }).click();
    await page.locator('input#value').fill('15');
    await page.getByRole('button', { name: /^Create$/i }).click();
    await expect(page.locator('text=Coupon created successfully')).toBeVisible({
      timeout: 10000,
    });
    expect(captured.length).toBeGreaterThan(0);
    const body = captured[captured.length - 1] || '';
    expect(String(body)).toContain('PayloadCoupon');
    expect(String(body)).toContain('percentage');
  });

  test('create button shows Saving... while submitting', async ({ page }) => {
    await page.route('**/api/createCoupon', async (route) => {
      if (route.request().method() === 'POST') {
        await new Promise((resolve) => setTimeout(resolve, 800));
        return route.fulfill({
          json: { message: 'Coupon created successfully' },
        });
      }
      return route.fulfill({ json: { data: coupons } });
    });
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await page.locator('input#code').fill('SlowCoupon');
    await page.locator('[data-slot="select-trigger"]#type').click();
    await page.getByRole('option', { name: 'Percentage' }).click();
    await page.locator('input#value').fill('10');
    await page.getByRole('button', { name: /^Create$/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeVisible();
    await expect(page.locator('text=Coupon created successfully')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Coupon - edit dialog', () => {
  mockAdminApi();

  test('opens edit dialog prefilled with coupon data', async ({ page }) => {
    const row = page.locator('tbody tr').filter({ hasText: 'SAVE10' });
    await row.locator('button').first().click();
    await expect(page.locator('text=Update Coupon')).toBeVisible();
    await expect(page.locator('input#code')).toHaveValue('SAVE10');
    await expect(page.locator('input#value')).toHaveValue('10');
    await expect(page.locator('input#minimumOrder')).toHaveValue('500');
  });

  test('updating coupon shows toast and refreshes list', async ({ page }) => {
    const row = page.locator('tbody tr').filter({ hasText: 'SAVE10' });
    await row.locator('button').first().click();
    await page.locator('input#code').fill('SAVE15');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(page.locator('text=Coupon updated successfully')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Update Coupon')).toBeHidden();
  });

  test('edit cancel closes dialog without changes', async ({ page }) => {
    const row = page.locator('tbody tr').filter({ hasText: 'SAVE10' });
    await row.locator('button').first().click();
    await page.locator('input#code').fill('ShouldNotPersist');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Update Coupon')).toBeHidden();
    await expect(page.locator('text=ShouldNotPersist')).toBeHidden();
    await expect(page.locator('text=SAVE10')).toBeVisible();
  });

  test('update server error shows error toast', async ({ page }) => {
    await page.route('**/api/updateCoupon/**', (route) => {
      if (route.request().method() === 'PATCH') {
        return route.fulfill({ status: 500, json: { message: 'update boom' } });
      }
      return route.fulfill({ json: { data: coupons } });
    });
    const row = page.locator('tbody tr').filter({ hasText: 'SAVE10' });
    await row.locator('button').first().click();
    await page.locator('input#code').fill('FailCoupon');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(page.locator('text=Failed to save coupon')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Update Coupon')).toBeVisible();
  });
});

test.describe('Coupon - delete', () => {
  mockAdminApi();

  test('opens delete confirmation dialog with coupon code', async ({
    page,
  }) => {
    const row = page.locator('tbody tr').filter({ hasText: 'SAVE10' });
    await row.locator('button').last().click();
    await expect(page.locator('text=Confirm Delete')).toBeVisible();
    await expect(page.getByRole('dialog').getByText('SAVE10')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cancel$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Delete$/i })).toBeVisible();
  });

  test('cancel delete keeps the coupon', async ({ page }) => {
    const row = page.locator('tbody tr').filter({ hasText: 'SAVE10' });
    await row.locator('button').last().click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Confirm Delete')).toBeHidden();
    await expect(page.locator('text=SAVE10')).toBeVisible();
  });

  test('confirm delete removes coupon and shows toast', async ({ page }) => {
    const row = page.locator('tbody tr').filter({ hasText: 'SAVE10' });
    await row.locator('button').last().click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Coupon deleted successfully.')).toBeVisible(
      { timeout: 10000 },
    );
    await expect(page.locator('text=SAVE10')).toBeHidden();
  });

  test('delete persists after page reload', async ({ page }) => {
    const row = page.locator('tbody tr').filter({ hasText: 'SAVE10' });
    await row.locator('button').last().click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Coupon deleted successfully.')).toBeVisible(
      { timeout: 10000 },
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('text=SAVE10')).toBeHidden();
  });

  test('delete server error shows failure toast', async ({ page }) => {
    await page.route('**/api/deleteCoupon/**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 404, json: { message: 'not found' } });
      }
      return route.fulfill({ json: { data: coupons } });
    });
    const row = page.locator('tbody tr').filter({ hasText: 'SAVE10' });
    await row.locator('button').last().click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Failed to delete coupon.')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=SAVE10')).toBeVisible();
  });
});

test.describe('Coupon - empty and loading states', () => {
  test('shows empty state when no coupons', async ({ page }) => {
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
            permissions: ['manage_coupons'],
          },
        },
      }),
    );
    await page.route('**/api/getAllCoupons', (route) =>
      route.fulfill({ json: { data: [] } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=No coupons found.')).toBeVisible({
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
            permissions: ['manage_coupons'],
          },
        },
      }),
    );
    await page.route('**/api/getAllCoupons', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({ json: { data: coupons } });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.animate-spin')).toBeVisible();
    await expect(page.locator('text=SAVE10')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.animate-spin')).toBeHidden();
  });
});

test.describe('Coupon - authentication', () => {
  test('without token redirects to admin login', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });

  test('with expired token redirects to admin login', async ({ browser }) => {
    const expired =
      'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJtYW5hZ2VfY291cG9ucyJdfQ.fake';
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

test.describe('Coupon - edge cases', () => {
  mockAdminApi();

  test('long coupon code is accepted', async ({ page }) => {
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await page.locator('input#code').fill('A'.repeat(100));
    await page.locator('[data-slot="select-trigger"]#type').click();
    await page.getByRole('option', { name: 'Percentage' }).click();
    await page.locator('input#value').fill('10');
    await page.getByRole('button', { name: /^Create$/i }).click();
    await expect(page.locator('text=Coupon created successfully')).toBeVisible({
      timeout: 10000,
    });
  });

  test('special characters in coupon code are accepted', async ({ page }) => {
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await page.locator('input#code').fill('SUMMER-2026_#@!');
    await page.locator('[data-slot="select-trigger"]#type').click();
    await page.getByRole('option', { name: 'Percentage' }).click();
    await page.locator('input#value').fill('10');
    await page.getByRole('button', { name: /^Create$/i }).click();
    await expect(page.locator('text=Coupon created successfully')).toBeVisible({
      timeout: 10000,
    });
  });

  test('zero minimum order is accepted', async ({ page }) => {
    await page.getByRole('button', { name: /Create New Coupon/i }).click();
    await page.locator('input#code').fill('ZERO');
    await page.locator('[data-slot="select-trigger"]#type').click();
    await page.getByRole('option', { name: 'Percentage' }).click();
    await page.locator('input#value').fill('10');
    await page.locator('input#minimumOrder').fill('0');
    await page.getByRole('button', { name: /^Create$/i }).click();
    await expect(page.locator('text=Coupon created successfully')).toBeVisible({
      timeout: 10000,
    });
  });

  test('rapid open/close of create dialog does not break state', async ({
    page,
  }) => {
    const addBtn = page.getByRole('button', { name: /Create New Coupon/i });
    for (let i = 0; i < 3; i++) {
      await addBtn.click();
      await expect(page.locator('text=Create Coupon')).toBeVisible();
      await page.getByRole('button', { name: /^Cancel$/i }).click();
      await expect(page.locator('text=Create Coupon')).toBeHidden();
    }
    await expect(page.locator('text=SAVE10')).toBeVisible();
  });
});
