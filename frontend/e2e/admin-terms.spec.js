import { test, expect } from '@playwright/test';

const URL = '/admin/terms-policies';
const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjdXN0b21lcl9mZWVkYmFjayIsImNvbnRhY3RfcmVxdWVzdCIsInN1YnNjcmliZWRfdXNlcnMiLCJibG9ncyIsInNsaWRlcnMtYmFubmVycyIsImFib3V0X3Rlcm1zLXBvbGljaWVzIiwiZmFxcyIsImFkbWluLXVzZXJzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJhYm91dF90ZXJtcy1wb2xpY2llcyJdfQ.fake';

const SECTIONS = [
  { title: 'Terms of Services', endpoint: 'terms' },
  { title: 'Privacy Policy', endpoint: 'privacy' },
  { title: 'Refund Policy', endpoint: 'refund' },
  { title: 'Shipping Policy', endpoint: 'shipping' },
];

const section = (page, title) =>
  page.locator('div.space-y-6').filter({ hasText: `Edit ${title}` });

async function setup(
  page,
  {
    permissions = ['about_terms-policies'],
    content = '<p>Original content</p>',
    waitReady = true,
  } = {},
) {
  await page.addInitScript((t) => localStorage.setItem('token', t), MOCK_JWT);
  await page.route(/\/api\//, (r) =>
    r.fulfill({ json: { message: 'mocked' } }),
  );
  await page.route('**/api/admin/me', (r) =>
    r.fulfill({
      json: { admin: { _id: 'a1', name: 'QA', token: MOCK_JWT, permissions } },
    }),
  );
  await page.route('**/api/pagecontent/*', (route) => {
    if (route.request().method() === 'PATCH') {
      return route.fulfill({ json: { success: true } });
    }
    return route.fulfill({ json: { content } });
  });
  await page.goto(URL, { waitUntil: 'networkidle' });
  if (waitReady) {
    await expect(
      page.getByRole('heading', {
        name: 'Edit Terms of Services',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
  }
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('token'));
});

test.describe('TermsPage - initial rendering', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('renders all four section headers', async ({ page }) => {
    for (const { title } of SECTIONS) {
      await expect(
        page.getByRole('heading', { name: `Edit ${title}`, exact: true }),
      ).toBeVisible();
    }
  });

  test('renders a Save button for each section', async ({ page }) => {
    for (const { title } of SECTIONS) {
      await expect(
        section(page, title).getByRole('button', { name: 'Save', exact: true }),
      ).toBeVisible();
    }
  });
});

test.describe('TermsPage - save', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('saving the terms section sends a PATCH and shows a toast', async ({
    page,
  }) => {
    const patch = page.waitForRequest(
      (r) =>
        r.method() === 'PATCH' && /\/api\/pagecontent\/terms$/.test(r.url()),
    );
    await section(page, 'Terms of Services')
      .getByRole('button', { name: 'Save', exact: true })
      .click();
    await patch;
    await expect(
      page.getByText('Terms of Services updated successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('saving the privacy section targets the privacy endpoint', async ({
    page,
  }) => {
    const patch = page.waitForRequest(
      (r) =>
        r.method() === 'PATCH' && /\/api\/pagecontent\/privacy$/.test(r.url()),
    );
    await section(page, 'Privacy Policy')
      .getByRole('button', { name: 'Save', exact: true })
      .click();
    await patch;
    await expect(
      page.getByText('Privacy Policy updated successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('save failure shows an error toast', async ({ page }) => {
    await page.route('**/api/pagecontent/*', (route) => {
      if (route.request().method() === 'PATCH') {
        return route.fulfill({ status: 500, json: { message: 'nope' } });
      }
      return route.fulfill({ json: { content: '<p>x</p>' } });
    });
    await section(page, 'Refund Policy')
      .getByRole('button', { name: 'Save', exact: true })
      .click();
    await expect(page.getByText('Update failed.').first()).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('TermsPage - authorization', () => {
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
