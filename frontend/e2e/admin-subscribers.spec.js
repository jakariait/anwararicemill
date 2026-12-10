import { test, expect } from '@playwright/test';

const URL = '/admin/subscribed-users';
const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjdXN0b21lcl9mZWVkYmFjayIsImNvbnRhY3RfcmVxdWVzdCIsInN1YnNjcmliZWRfdXNlcnMiLCJibG9ncyIsInNsaWRlcnMtYmFubmVycyIsImFib3V0X3Rlcm1zLXBvbGljaWVzIiwiZmFxcyIsImFkbWluLXVzZXJzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJzdWJzY3JpYmVkX3VzZXJzIl19.fake';

const DEFAULT = [
  { _id: 's1', email: 'a@example.com', createdAt: '2026-01-01T00:00:00.000Z' },
  { _id: 's2', email: 'b@example.com', createdAt: '2026-02-01T00:00:00.000Z' },
];

const row = (page, email) =>
  page.locator('table tbody tr').filter({ hasText: email });

async function setup(
  page,
  {
    subscribers = DEFAULT,
    permissions = ['subscribed_users'],
    fetchStatus = 200,
    failDelete = false,
    delay = 0,
    waitReady = true,
    gotoWait = 'networkidle',
  } = {},
) {
  let current = subscribers.map((s) => ({ ...s }));
  await page.addInitScript((t) => localStorage.setItem('token', t), MOCK_JWT);
  await page.route(/\/api\//, (r) =>
    r.fulfill({ json: { message: 'mocked' } }),
  );
  await page.route('**/api/admin/me', (r) =>
    r.fulfill({
      json: { admin: { _id: 'a1', name: 'QA', token: MOCK_JWT, permissions } },
    }),
  );
  await page.route('**/api/subscribers', async (route) => {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    if (fetchStatus !== 200) {
      return route.fulfill({
        status: fetchStatus,
        json: { message: 'sub down' },
      });
    }
    return route.fulfill({ json: current });
  });
  await page.route('**/api/delete-subscriber', (route) => {
    if (failDelete) {
      return route.fulfill({
        status: 500,
        json: { message: 'delete boom' },
      });
    }
    const body = route.request().postData() || {};
    let email;
    try {
      email = JSON.parse(body).Email;
    } catch {
      email = '';
    }
    current = current.filter((s) => s.email !== email);
    return route.fulfill({ json: { success: true } });
  });
  await page.goto(URL, { waitUntil: gotoWait });
  if (waitReady) {
    await expect(
      page.getByRole('heading', { name: 'Subscribed Users List', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  }
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('token'));
});

test.describe('SubscribersList - initial rendering', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('renders header with total count', async ({ page }) => {
    await expect(page.getByText('2 total subscribers')).toBeVisible();
  });

  test('renders subscriber emails', async ({ page }) => {
    await expect(row(page, 'a@example.com')).toBeVisible();
    await expect(row(page, 'b@example.com')).toBeVisible();
  });

  test('renders a download CSV control', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /Download CSV/ }),
    ).toBeVisible();
  });
});

test.describe('SubscribersList - search', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('filters by email', async ({ page }) => {
    await page.getByPlaceholder('Search by email...').fill('a@example');
    await expect(row(page, 'a@example.com')).toBeVisible();
    await expect(row(page, 'b@example.com')).toHaveCount(0);
  });

  test('no matches shows the empty message', async ({ page }) => {
    await page.getByPlaceholder('Search by email...').fill('zzz');
    await expect(page.getByText('No subscribers found.')).toBeVisible();
  });
});

test.describe('SubscribersList - download', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('downloads a CSV file', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download CSV/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('subscribers.csv');
  });
});

test.describe('SubscribersList - delete', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens the confirmation dialog', async ({ page }) => {
    await row(page, 'a@example.com').locator('button').click();
    await expect(
      page.getByRole('dialog').getByText('Confirm Delete'),
    ).toBeVisible();
  });

  test('cancel keeps the subscriber', async ({ page }) => {
    await row(page, 'a@example.com').locator('button').click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect(row(page, 'a@example.com')).toBeVisible();
  });

  test('confirm deletes and shows a toast', async ({ page }) => {
    const del = page.waitForRequest(
      (r) =>
        r.method() === 'DELETE' && /\/api\/delete-subscriber$/.test(r.url()),
    );
    await row(page, 'a@example.com').locator('button').click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await del;
    await expect(
      page.getByText('Subscriber deleted successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(row(page, 'a@example.com')).toHaveCount(0);
  });

  test('delete failure shows an error toast and keeps the subscriber', async ({
    page,
  }) => {
    await setup(page, { failDelete: true });
    await row(page, 'a@example.com').locator('button').click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await expect(
      page.getByText('Failed to delete subscriber!').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(row(page, 'a@example.com')).toBeVisible();
  });
});

test.describe('SubscribersList - states', () => {
  test('shows skeleton rows while loading', async ({ page }) => {
    await setup(page, {
      delay: 900,
      waitReady: false,
      gotoWait: 'domcontentloaded',
    });
    await expect(page.locator('.animate-pulse').first()).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Subscribed Users List', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('shows an error message when fetch fails', async ({ page }) => {
    await setup(page, { fetchStatus: 500, waitReady: false });
    await expect(page.getByText('sub down')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('SubscribersList - authorization', () => {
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
