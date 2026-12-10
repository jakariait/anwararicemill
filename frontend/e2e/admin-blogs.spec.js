import { test, expect } from '@playwright/test';

const URL = '/admin/blogs';
const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjdXN0b21lcl9mZWVkYmFjayIsImNvbnRhY3RfcmVxdWVzdCIsInN1YnNjcmliZWRfdXNlcnMiLCJibG9ncyIsInNsaWRlcnMtYmFubmVycyIsImFib3V0X3Rlcm1zLXBvbGljaWVzIiwiZmFxcyIsImFkbWluLXVzZXJzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJibG9ncyJdfQ.fake';

const makeBlog = (over = {}) => ({
  _id: over._id || 'b1',
  name: over.name ?? 'First Blog',
  author: over.author ?? 'Author One',
  ...over,
});

const DEFAULT = [
  makeBlog({ _id: 'b1', name: 'First Blog', author: 'Author One' }),
  makeBlog({ _id: 'b2', name: 'Second Blog', author: 'Author Two' }),
];

const row = (page, name) =>
  page.locator('table tbody tr').filter({ hasText: name });

async function setup(
  page,
  {
    blogs = DEFAULT,
    totalPages = 1,
    permissions = ['blogs'],
    fetchStatus = 200,
    delay = 0,
    waitReady = true,
    gotoWait = 'networkidle',
  } = {},
) {
  let current = blogs.map((b) => ({ ...b }));
  await page.addInitScript((t) => localStorage.setItem('token', t), MOCK_JWT);
  await page.route(/\/api\//, (r) =>
    r.fulfill({ json: { message: 'mocked' } }),
  );
  await page.route('**/api/admin/me', (r) =>
    r.fulfill({
      json: { admin: { _id: 'a1', name: 'QA', token: MOCK_JWT, permissions } },
    }),
  );
  await page.route('**/api/blog**', async (route) => {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    const req = route.request();
    const method = req.method();
    if (
      method === 'GET' &&
      /\/blog$/.test(new globalThis.URL(req.url()).pathname)
    ) {
      if (fetchStatus !== 200)
        return route.fulfill({
          status: fetchStatus,
          json: { message: 'blog down' },
        });
      return route.fulfill({
        json: { data: current, currentPage: 1, totalPages },
      });
    }
    if (method === 'DELETE') {
      const id = new globalThis.URL(req.url()).pathname.split('/').pop();
      current = current.filter((b) => b._id !== id);
      return route.fulfill({ json: { success: true } });
    }
    return route.fulfill({ json: { message: 'mocked' } });
  });
  await page.goto(URL, { waitUntil: gotoWait });
  if (waitReady) {
    await expect(
      page.getByRole('heading', { name: 'Blog List', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  }
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('token'));
});

test.describe('BlogList - initial rendering', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('renders header with count and All Blogs title', async ({ page }) => {
    await expect(page.getByText('2 blogs')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'All Blogs' }),
    ).toBeVisible();
  });

  test('renders blog rows with title and author', async ({ page }) => {
    await expect(row(page, 'First Blog')).toBeVisible();
    await expect(row(page, 'First Blog').getByText('Author One')).toBeVisible();
  });

  test('renders a Create Blog link', async ({ page }) => {
    await expect(
      page.getByRole('link', { name: /Create Blog/ }),
    ).toHaveAttribute('href', '/admin/create-blog');
  });
});

test.describe('BlogList - edit', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('edit navigates to the edit page', async ({ page }) => {
    await row(page, 'First Blog').locator('button').first().click();
    await expect(page).toHaveURL(/\/admin\/blogs\/b1/);
  });
});

test.describe('BlogList - delete', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens the confirmation dialog', async ({ page }) => {
    await row(page, 'First Blog').locator('button').nth(1).click();
    await expect(
      page.getByRole('dialog').getByText('Confirm Delete'),
    ).toBeVisible();
  });

  test('cancel keeps the blog', async ({ page }) => {
    await row(page, 'First Blog').locator('button').nth(1).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect(row(page, 'First Blog')).toBeVisible();
  });

  test('confirm deletes and shows a toast', async ({ page }) => {
    const del = page.waitForRequest(
      (r) => r.method() === 'DELETE' && /\/api\/blog\/b1$/.test(r.url()),
    );
    await row(page, 'First Blog').locator('button').nth(1).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await del;
    await expect(
      page.getByText('Blog deleted successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(row(page, 'First Blog')).toHaveCount(0);
  });
});

test.describe('BlogList - states', () => {
  test('shows a spinner while loading', async ({ page }) => {
    await setup(page, {
      delay: 900,
      waitReady: false,
      gotoWait: 'domcontentloaded',
    });
    await expect(page.locator('.animate-spin').first()).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Blog List', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('shows an empty message when there are no blogs', async ({ page }) => {
    await setup(page, { blogs: [] });
    await expect(page.getByText('No blogs found.')).toBeVisible();
  });

  test('shows an error toast when fetch fails', async ({ page }) => {
    await setup(page, { fetchStatus: 500, waitReady: false });
    await expect(page.getByText('Failed to fetch blogs.').first()).toBeVisible({
      timeout: 10000,
    });
  });

  test('paginates when there are multiple pages', async ({ page }) => {
    await setup(page, { totalPages: 2 });
    await expect(page.getByText('Page 1 of 2')).toBeVisible();
  });
});

test.describe('BlogList - authorization', () => {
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
