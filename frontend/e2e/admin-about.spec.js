import { expect, test } from '@playwright/test';

const URL = '/admin/about-us';
const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjdXN0b21lcl9mZWVkYmFjayIsImNvbnRhY3RfcmVxdWVzdCIsInN1YnNjcmliZWRfdXNlcnMiLCJibG9ncyIsInNsaWRlcnMtYmFubmVycyIsImFib3V0X3Rlcm1zLXBvbGljaWVzIiwiZmFxcyIsImFkbWluLXVzZXJzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJhYm91dF90ZXJtcy1wb2xpY2llcyJdfQ.fake';

async function setup(
  page,
  { permissions = ['about_terms-policies'], waitReady = true } = {},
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
  await page.route('**/api/pagecontent/about', (route) => {
    if (route.request().method() === 'PATCH') {
      return route.fulfill({ json: { success: true } });
    }
    return route.fulfill({ json: { content: '<p>About content</p>' } });
  });
  await page.goto(URL, { waitUntil: 'networkidle' });
  if (waitReady) {
    await expect(
      page.getByRole('heading', { name: 'Edit About Us', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  }
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('token'));
});

test.describe('AboutUsPage - initial rendering', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('renders the Edit About Us header', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Edit About Us', exact: true }),
    ).toBeVisible();
  });

  test('renders a Save button', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'Save', exact: true }),
    ).toBeVisible();
  });
});

test.describe('AboutUsPage - save', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('saving sends a PATCH and shows a toast', async ({ page }) => {
    const patch = page.waitForRequest(
      (r) =>
        r.method() === 'PATCH' && /\/api\/pagecontent\/about$/.test(r.url()),
    );
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await patch;
    await expect(
      page.getByText('About Us updated successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('save failure shows an error toast', async ({ page }) => {
    await page.route('**/api/pagecontent/about', (route) => {
      if (route.request().method() === 'PATCH') {
        return route.fulfill({ status: 500, json: { message: 'nope' } });
      }
      return route.fulfill({ json: { content: '<p>x</p>' } });
    });
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Update failed.').first()).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('AboutUsPage - authorization', () => {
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
