import { test, expect } from '@playwright/test';

const URL = '/admin/deliverycharge';

const MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJkZWxpdmVyeV9jaGFyZ2VzIl19.fake-signature';

const shippingFixture = [
  { _id: 'm1', name: 'Inside Dhaka', value: 60 },
  { _id: 'm2', name: 'Outside Dhaka', value: 120 },
];

function methodRow(page, name) {
  return page.getByText(name, { exact: true }).locator('..').locator('..');
}
function editBtn(page, name) {
  return methodRow(page, name).locator('button').first();
}
function deleteBtn(page, name) {
  return methodRow(page, name).locator('button').last();
}

function mockAdminApi({
  methods = shippingFixture,
  createFails = false,
  updateFails = false,
  deleteFails = false,
  delayMs = 0,
} = {}) {
  test.beforeEach(async ({ page }) => {
    let currentMethods = [...methods];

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
            permissions: ['delivery_charges'],
          },
        },
      }),
    );

    await page.route('**/api/getAllShipping', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      return route.fulfill({ json: { data: currentMethods } });
    });

    await page.route('**/api/createShipping', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (createFails) {
        return route.fulfill({
          status: 500,
          json: { success: false, message: 'create boom' },
        });
      }
      const body = JSON.parse(route.request().postData() || '{}');
      currentMethods.push({ _id: 'm-new', ...body });
      return route.fulfill({ json: { message: 'ok' } });
    });

    await page.route('**/api/updateShipping/**', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (updateFails) {
        return route.fulfill({
          status: 500,
          json: { success: false, message: 'update boom' },
        });
      }
      const id = route.request().url().split('/updateShipping/').pop();
      const body = JSON.parse(route.request().postData() || '{}');
      currentMethods = currentMethods.map((m) =>
        m._id === id ? { ...m, ...body } : m,
      );
      return route.fulfill({ json: { message: 'ok' } });
    });

    await page.route('**/api/deleteShipping/**', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (deleteFails) {
        return route.fulfill({
          status: 404,
          json: { success: false, message: 'not found' },
        });
      }
      const id = route.request().url().split('/deleteShipping/').pop();
      currentMethods = currentMethods.filter((m) => m._id !== id);
      return route.fulfill({ json: { message: 'ok' } });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=Delivery Charge List')).toBeVisible({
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

test.describe('Delivery charge - initial rendering', () => {
  mockAdminApi();

  test('renders page header', async ({ page }) => {
    await expect(page.locator('text=Delivery Charge List')).toBeVisible();
    await expect(page.locator('text=Add New Delivery Charge')).toBeVisible();
  });

  test('renders shipping methods table with name and charge', async ({
    page,
  }) => {
    await expect(page.getByText('Inside Dhaka', { exact: true })).toBeVisible();
    await expect(page.getByText('Tk. 60')).toBeVisible();
    await expect(
      page.getByText('Outside Dhaka', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Tk. 120')).toBeVisible();
  });

  test('shows create form inputs and save button', async ({ page }) => {
    await expect(page.locator('input#name')).toBeVisible();
    await expect(page.locator('input#value')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Save$/i })).toBeVisible();
  });
});

test.describe('Delivery charge - create', () => {
  mockAdminApi();

  test('create shipping method adds to list and shows toast', async ({
    page,
  }) => {
    await page.locator('input#name').fill('Chittagong');
    await page.locator('input#value').fill('200');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Delivery charge added successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Chittagong', { exact: true })).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByText('Tk. 200')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('input#name')).toHaveValue('');
    await expect(page.locator('input#value')).toHaveValue('');
  });

  test('create validation rejects empty fields', async ({ page }) => {
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Please fill in all fields')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Delivery charge - create server error', () => {
  mockAdminApi({ createFails: true });

  test('create server error shows error toast', async ({ page }) => {
    await page.locator('input#name').fill('FailMethod');
    await page.locator('input#value').fill('50');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Something went wrong')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Delivery charge - create saving state', () => {
  mockAdminApi({ delayMs: 400 });

  test('create shows saving state while submitting', async ({ page }) => {
    await page.locator('input#name').fill('New Method');
    await page.locator('input#value').fill('90');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeVisible();
    await expect(
      page.locator('text=Delivery charge added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Delivery charge - edit', () => {
  mockAdminApi();

  test('open edit dialog prefilled with method values', async ({ page }) => {
    await editBtn(page, 'Inside Dhaka').click();
    await expect(page.locator('text=Edit Delivery Method')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('input#edit-name')).toHaveValue('Inside Dhaka');
    await expect(page.locator('input#edit-value')).toHaveValue('60');
  });

  test('update shipping method shows toast and updates table', async ({
    page,
  }) => {
    await editBtn(page, 'Inside Dhaka').click();
    await page.locator('input#edit-name').fill('Inside Dhaka Express');
    await page.locator('input#edit-value').fill('80');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Delivery method updated!')).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.getByText('Inside Dhaka Express', { exact: true }),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Tk. 80')).toBeVisible({ timeout: 10000 });
  });

  test('edit cancel discards changes', async ({ page }) => {
    await editBtn(page, 'Inside Dhaka').click();
    await page.locator('input#edit-name').fill('Tampered Name');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Edit Delivery Method')).toBeHidden();
    await expect(page.getByText('Inside Dhaka', { exact: true })).toBeVisible();
  });
});

test.describe('Delivery charge - update server error', () => {
  mockAdminApi({ updateFails: true });

  test('update server error shows error toast', async ({ page }) => {
    await editBtn(page, 'Inside Dhaka').click();
    await page.locator('input#edit-name').fill('FailMethod');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Failed to update')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Delivery charge - edit saving state', () => {
  mockAdminApi({ delayMs: 400 });

  test('edit shows saving state while submitting', async ({ page }) => {
    await editBtn(page, 'Inside Dhaka').click();
    await page.locator('input#edit-name').fill('Inside Dhaka Express');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeVisible();
    await expect(page.locator('text=Delivery method updated!')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Delivery charge - delete', () => {
  mockAdminApi();

  test('open delete confirmation dialog', async ({ page }) => {
    await deleteBtn(page, 'Outside Dhaka').click();
    await expect(page.locator('text=Delete Confirmation')).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.locator('text=Are you sure you want to delete'),
    ).toBeVisible();
    await expect(
      page.locator('strong').filter({ hasText: 'Outside Dhaka' }),
    ).toBeVisible();
  });

  test('confirm delete removes method and shows toast', async ({ page }) => {
    await deleteBtn(page, 'Outside Dhaka').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Delivery method deleted!')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByText('Outside Dhaka', { exact: true })).toBeHidden();
  });

  test('delete persists after page reload', async ({ page }) => {
    await deleteBtn(page, 'Outside Dhaka').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Delivery method deleted!')).toBeVisible({
      timeout: 10000,
    });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText('Outside Dhaka', { exact: true })).toBeHidden();
    await expect(page.getByText('Inside Dhaka', { exact: true })).toBeVisible();
  });

  test('cancel delete keeps method', async ({ page }) => {
    await deleteBtn(page, 'Outside Dhaka').click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Delete Confirmation')).toBeHidden();
    await expect(
      page.getByText('Outside Dhaka', { exact: true }),
    ).toBeVisible();
  });
});

test.describe('Delivery charge - delete server error', () => {
  mockAdminApi({ deleteFails: true });

  test('delete server error shows failure toast and keeps method', async ({
    page,
  }) => {
    await deleteBtn(page, 'Outside Dhaka').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.locator('text=Failed to delete')).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.locator('table td').filter({ hasText: 'Outside Dhaka' }),
    ).toBeVisible();
  });
});

test.describe('Delivery charge - empty and loading states', () => {
  test('shows empty state when no methods', async ({ page }) => {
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
            permissions: ['delivery_charges'],
          },
        },
      }),
    );
    await page.route('**/api/getAllShipping', (route) =>
      route.fulfill({ json: { data: [] } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=No delivery methods found.')).toBeVisible({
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
            permissions: ['delivery_charges'],
          },
        },
      }),
    );
    await loadingPage.route('**/api/getAllShipping', async (route) => {
      await new Promise((r) => setTimeout(r, 900));
      await route.fulfill({ json: { data: shippingFixture } });
    });
    await loadingPage.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(loadingPage.locator('.animate-spin')).toBeVisible();
    await expect(
      loadingPage.getByText('Inside Dhaka', { exact: true }),
    ).toBeVisible({ timeout: 10000 });
    await context.close();
  });
});

test.describe('Delivery charge - authentication', () => {
  test('without token redirects to admin login', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });

  test('with expired token redirects to admin login', async ({ browser }) => {
    const expired =
      'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJkZWxpdmVyeV9jaGFyZ2VzIl19.fake';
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
