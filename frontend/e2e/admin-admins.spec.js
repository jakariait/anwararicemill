import { expect, test } from '@playwright/test';

const URL = '/admin/adminlist';
const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjdXN0b21lcl9mZWVkYmFjayIsImNvbnRhY3RfcmVxdWVzdCIsInN1YnNjcmliZWRfdXNlcnMiLCJibG9ncyIsInNsaWRlcnMtYmFubmVycyIsImFib3V0X3Rlcm1zLXBvbGljaWVzIiwiZmFxcyIsImFkbWluLXVzZXJzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJhZG1pbi11c2VycyJdfQ.fake';

const makeAdmin = (over = {}) => ({
  _id: over._id || 'a1',
  name: over.name ?? 'Super Admin',
  email: over.email ?? 'super@example.com',
  mobileNo: over.mobileNo ?? '01700000000',
  createdAt: over.createdAt || '2026-01-01T00:00:00.000Z',
  ...over,
});

const DEFAULT = [
  makeAdmin({ _id: 'a1', name: 'Super Admin', email: 'super@example.com' }),
  makeAdmin({
    _id: 'a2',
    name: 'Ops Admin',
    email: 'ops@example.com',
    mobileNo: '',
  }),
];

const row = (page, name) =>
  page.locator('table tbody tr').filter({ hasText: name });

async function setup(
  page,
  {
    admins = DEFAULT,
    permissions = ['admin-users'],
    fetchStatus = 200,
    failDelete = false,
    delay = 0,
    waitReady = true,
    gotoWait = 'networkidle',
  } = {},
) {
  let current = admins.map((a) => ({ ...a }));
  await page.addInitScript((t) => localStorage.setItem('token', t), MOCK_JWT);
  await page.route(/\/api\//, (r) =>
    r.fulfill({ json: { message: 'mocked' } }),
  );
  await page.route('**/api/admin/*', (route) => {
    if (route.request().method() === 'DELETE') {
      if (failDelete)
        return route.fulfill({
          status: 500,
          json: { message: 'admin delete boom' },
        });
      const id = new globalThis.URL(route.request().url()).pathname
        .split('/')
        .pop();
      current = current.filter((a) => a._id !== id);
      return route.fulfill({ json: { success: true } });
    }
    return route.fulfill({ json: { message: 'mocked' } });
  });
  await page.route('**/api/admin/getall', async (route) => {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    if (fetchStatus !== 200)
      return route.fulfill({
        status: fetchStatus,
        json: { message: 'admins down' },
      });
    return route.fulfill({ json: { admins: current } });
  });
  await page.route('**/api/admin/me', (r) =>
    r.fulfill({
      json: { admin: { _id: 'a1', name: 'QA', token: MOCK_JWT, permissions } },
    }),
  );
  await page.goto(URL, { waitUntil: gotoWait });
  if (waitReady) {
    await expect(
      page.getByRole('heading', {
        name: 'View and Create Admins',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
  }
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('token'));
});

test.describe('AdminList - initial rendering', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('renders header with total count', async ({ page }) => {
    await expect(page.getByText('2 total admins')).toBeVisible();
  });

  test('renders admin rows with name and email', async ({ page }) => {
    await expect(
      row(page, 'Super Admin').getByText('super@example.com'),
    ).toBeVisible();
    await expect(row(page, 'Ops Admin')).toBeVisible();
  });

  test('renders a Create Admin link', async ({ page }) => {
    await expect(
      page.getByRole('link', { name: /Create Admin/ }),
    ).toHaveAttribute('href', '/admin/createadmin');
  });

  test('renders an Edit link per row', async ({ page }) => {
    await expect(
      row(page, 'Super Admin').getByRole('link', { name: /Edit/ }),
    ).toHaveAttribute('href', '/admin/edit/a1');
  });
});

test.describe('AdminList - delete', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens the confirmation dialog', async ({ page }) => {
    await row(page, 'Super Admin')
      .getByRole('button', { name: /Delete/ })
      .click();
    await expect(
      page.getByRole('dialog').getByText('Confirm Delete'),
    ).toBeVisible();
  });

  test('cancel keeps the admin', async ({ page }) => {
    await row(page, 'Super Admin')
      .getByRole('button', { name: /Delete/ })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect(row(page, 'Super Admin')).toBeVisible();
  });

  test('confirm deletes and shows a toast', async ({ page }) => {
    const del = page.waitForRequest(
      (r) => r.method() === 'DELETE' && /\/api\/admin\/a1$/.test(r.url()),
    );
    await row(page, 'Super Admin')
      .getByRole('button', { name: /Delete/ })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await del;
    await expect(
      page.getByText('Admin deleted successfully').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(row(page, 'Super Admin')).toHaveCount(0);
  });

  test('delete failure shows an error toast and keeps the admin', async ({
    page,
  }) => {
    await setup(page, { failDelete: true });
    await row(page, 'Super Admin')
      .getByRole('button', { name: /Delete/ })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await expect(page.getByText('Failed to delete admin').first()).toBeVisible({
      timeout: 10000,
    });
    await expect(row(page, 'Super Admin')).toBeVisible();
  });
});

test.describe('AdminList - states and authorization', () => {
  test('shows a spinner while loading', async ({ page }) => {
    await setup(page, {
      delay: 900,
      waitReady: false,
      gotoWait: 'domcontentloaded',
    });
    await expect(page.locator('.animate-spin').first()).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: 'View and Create Admins',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('shows an error toast when fetch fails', async ({ page }) => {
    await setup(page, { fetchStatus: 500, waitReady: false });
    await expect(page.getByText('Failed to fetch admins').first()).toBeVisible({
      timeout: 10000,
    });
  });

  test('without token redirects to login', async ({ page }) => {
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
  });

  test('expired token redirects to login', async ({ page }) => {
    await page.addInitScript(
      (t) => localStorage.setItem('token', t),
      EXPIRED_JWT,
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
  });

  test('without permission shows the permission message', async ({ page }) => {
    await setup(page, { permissions: ['faqs'], waitReady: false });
    await expect(
      page.getByText('You do not have permission to access this section.'),
    ).toBeVisible({ timeout: 10000 });
  });
});
