import { test, expect } from '@playwright/test';

const URL = '/admin/contact-request';
const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjdXN0b21lcl9mZWVkYmFjayIsImNvbnRhY3RfcmVxdWVzdCIsInN1YnNjcmliZWRfdXNlcnMiLCJibG9ncyIsInNsaWRlcnMtYmFubmVycyIsImFib3V0X3Rlcm1zLXBvbGljaWVzIiwiZmFxcyIsImFkbWluLXVzZXJzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjb250YWN0X3JlcXVlc3QiXX0.fake';

const makeContact = (over = {}) => ({
  _id: over._id || 'c1',
  fullName: over.fullName ?? 'Nadia',
  phoneNumber: over.phoneNumber ?? '01711111111',
  emailAddress: over.emailAddress ?? 'nadia@example.com',
  message: over.message ?? 'Hello there',
  served: over.served === undefined ? false : over.served,
  createdAt: over.createdAt || '2026-01-01T00:00:00.000Z',
  ...over,
});

const DEFAULT = [
  makeContact({ _id: 'c1', fullName: 'Nadia' }),
  makeContact({
    _id: 'c2',
    fullName: 'Sam',
    phoneNumber: '01722222222',
    emailAddress: 'sam@example.com',
    served: true,
    createdAt: '2026-02-01T00:00:00.000Z',
  }),
];

const row = (page, name) =>
  page.locator('table tbody tr').filter({ hasText: name });

async function setup(
  page,
  {
    contacts = DEFAULT,
    permissions = ['contact_request'],
    failDelete = false,
    delay = 0,
    waitReady = true,
    gotoWait = 'networkidle',
  } = {},
) {
  let current = contacts.map((c) => ({ ...c }));
  await page.addInitScript((t) => localStorage.setItem('token', t), MOCK_JWT);
  await page.route(/\/api\//, (r) =>
    r.fulfill({ json: { message: 'mocked' } }),
  );
  await page.route('**/api/admin/me', (r) =>
    r.fulfill({
      json: { admin: { _id: 'a1', name: 'QA', token: MOCK_JWT, permissions } },
    }),
  );
  await page.route('**/api/contacts**', async (route) => {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    const req = route.request();
    const method = req.method();
    const path = new globalThis.URL(req.url()).pathname;
    if (method === 'GET' && /\/contacts$/.test(path)) {
      return route.fulfill({ json: current });
    }
    if (method === 'PUT') {
      const id = path.split('/').pop();
      const body = req.postDataJSON() || {};
      current = current.map((c) =>
        c._id === id ? { ...c, served: body.served } : c,
      );
      return route.fulfill({ json: { success: true } });
    }
    if (method === 'DELETE') {
      if (failDelete)
        return route.fulfill({ status: 500, json: { message: 'delete boom' } });
      const id = path.split('/').pop();
      current = current.filter((c) => c._id !== id);
      return route.fulfill({ json: { success: true } });
    }
    return route.fulfill({ json: { message: 'mocked' } });
  });
  await page.goto(URL, { waitUntil: gotoWait });
  if (waitReady) {
    await expect(
      page.getByRole('heading', { name: 'Contact Requests', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  }
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('token'));
});

test.describe('ContactTable - initial rendering', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('renders header with total count', async ({ page }) => {
    await expect(page.getByText('2 total messages')).toBeVisible();
  });

  test('renders contact rows', async ({ page }) => {
    await expect(row(page, 'Nadia')).toBeVisible();
    await expect(row(page, 'Sam')).toBeVisible();
    await expect(
      row(page, 'Nadia').getByText('nadia@example.com'),
    ).toBeVisible();
    await expect(row(page, 'Nadia').getByText('Hello there')).toBeVisible();
  });

  test('renders Pending and Served status buttons', async ({ page }) => {
    await expect(
      row(page, 'Nadia').getByRole('button', { name: 'Pending' }),
    ).toBeVisible();
    await expect(
      row(page, 'Sam').getByRole('button', { name: 'Served' }),
    ).toBeVisible();
  });
});

test.describe('ContactTable - toggle served', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('marking served sends a PUT and shows a toast', async ({ page }) => {
    const put = page.waitForRequest(
      (r) => r.method() === 'PUT' && /\/api\/contacts\/c1$/.test(r.url()),
    );
    await row(page, 'Nadia').getByRole('button', { name: 'Pending' }).click();
    await put;
    await expect(
      page.getByText('Contact marked as served').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      row(page, 'Nadia').getByRole('button', { name: 'Served' }),
    ).toBeVisible();
  });

  test('marking pending shows the pending toast', async ({ page }) => {
    await row(page, 'Sam').getByRole('button', { name: 'Served' }).click();
    await expect(
      page.getByText('Contact marked as pending').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      row(page, 'Sam').getByRole('button', { name: 'Pending' }),
    ).toBeVisible();
  });
});

test.describe('ContactTable - delete', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens the confirmation dialog', async ({ page }) => {
    await row(page, 'Nadia').locator('button').last().click();
    await expect(
      page.getByRole('dialog').getByText('Confirm Delete'),
    ).toBeVisible();
  });

  test('cancel keeps the contact', async ({ page }) => {
    await row(page, 'Nadia').locator('button').last().click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect(row(page, 'Nadia')).toBeVisible();
  });

  test('confirm deletes and shows a toast', async ({ page }) => {
    const del = page.waitForRequest(
      (r) => r.method() === 'DELETE' && /\/api\/contacts\/c1$/.test(r.url()),
    );
    await row(page, 'Nadia').locator('button').last().click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await del;
    await expect(
      page.getByText('Contact deleted successfully').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(row(page, 'Nadia')).toHaveCount(0);
  });

  test('delete failure shows an error toast and keeps the contact', async ({
    page,
  }) => {
    await setup(page, { failDelete: true });
    await row(page, 'Nadia').locator('button').last().click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await expect(
      page.getByText('Failed to delete contact').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(row(page, 'Nadia')).toBeVisible();
  });
});

test.describe('ContactTable - states', () => {
  test('shows a spinner while loading', async ({ page }) => {
    await setup(page, {
      delay: 900,
      waitReady: false,
      gotoWait: 'domcontentloaded',
    });
    await expect(page.locator('.animate-spin').first()).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Contact Requests', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('shows empty state when there are no contacts', async ({ page }) => {
    await setup(page, { contacts: [] });
    await expect(page.getByText('No contacts available.')).toBeVisible();
  });

  test('paginates with rows-per-page when more than 30', async ({ page }) => {
    const many = Array.from({ length: 35 }, (_, i) =>
      makeContact({ _id: `c${i}`, fullName: `Person${i}` }),
    );
    await setup(page, { contacts: many });
    await expect(page.getByText('Page 1 of 2')).toBeVisible();
    await expect(page.getByText('Rows per page:')).toBeVisible();
  });
});

test.describe('ContactTable - authorization', () => {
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
