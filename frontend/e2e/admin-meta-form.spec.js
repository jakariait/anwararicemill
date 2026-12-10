import { test, expect } from '@playwright/test';

const URL = '/admin/homepage-seo';

const MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ3ZWJzaXRlX3RoZW1lX2NvbG9yIl19.fake-signature';

const metaFixture = {
  title: 'Acme Home',
  keywords: ['shop', 'deals'],
  description: 'Welcome to Acme',
};

function mockMetaApi({
  meta = metaFixture,
  patchFails = false,
  delayMs = 0,
} = {}) {
  test.beforeEach(async ({ page }) => {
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
            permissions: ['home_page_seo'],
          },
        },
      }),
    );

    await page.route('**/api/meta', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (route.request().method() === 'GET') {
        return route.fulfill({ json: { data: meta } });
      }
      if (patchFails) {
        return route.fulfill({ status: 500, json: { message: 'fail' } });
      }
      return route.fulfill({
        json: { data: meta, message: 'Meta information updated successfully!' },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('input[name="title"]')).toHaveValue('Acme Home', {
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

mockMetaApi();

test.describe('Admin meta form - initial rendering', () => {
  mockMetaApi();

  test('renders page header', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Search Engine Optimization' }).first(),
    ).toBeVisible();
    await expect(page.locator('text=Meta Tags', { exact: true })).toBeVisible();
  });

  test('shows title, description, and keyword inputs', async ({ page }) => {
    await expect(page.locator('input[name="title"]')).toBeVisible();
    await expect(page.locator('textarea[name="description"]')).toBeVisible();
    await expect(
      page.getByPlaceholder('Type a keyword and press Enter'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /^Add$/i })).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Update Meta Info/i }),
    ).toBeVisible();
  });
});

test.describe('Admin meta form - load and prefill', () => {
  mockMetaApi();

  test('loads and pre-fills fields', async ({ page }) => {
    await expect(page.locator('input[name="title"]')).toHaveValue('Acme Home');
    await expect(page.locator('textarea[name="description"]')).toHaveValue(
      'Welcome to Acme',
    );
    await expect(page.locator('text=shop', { exact: true })).toBeVisible();
    await expect(page.locator('text=deals', { exact: true })).toBeVisible();
  });
});

test.describe('Admin meta form - keywords', () => {
  mockMetaApi();

  test('add keyword via Enter', async ({ page }) => {
    const kw = page.getByPlaceholder('Type a keyword and press Enter');
    await kw.fill('newkw');
    await kw.press('Enter');
    await expect(page.locator('text=newkw', { exact: true })).toBeVisible();
  });

  test('remove keyword hides its chip', async ({ page }) => {
    await expect(page.locator('text=shop', { exact: true })).toBeVisible();
    await page.locator('span:has-text("shop") button').first().click();
    await expect(page.locator('text=shop', { exact: true })).not.toBeVisible();
  });
});

test.describe('Admin meta form - update success', () => {
  mockMetaApi();

  test('successful submit shows success toast', async ({ page }) => {
    await page.locator('input[name="title"]').fill('Acme Home Updated');
    await page.getByRole('button', { name: /Update Meta Info/i }).click();
    await expect(
      page.locator('text=Meta information updated successfully!'),
    ).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Admin meta form - update server error', () => {
  mockMetaApi({ patchFails: true });

  test('submit server error shows error toast', async ({ page }) => {
    await page.getByRole('button', { name: /Update Meta Info/i }).click();
    await expect(page.locator('text=Failed to update meta info.')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Admin meta form - update saving state', () => {
  mockMetaApi({ delayMs: 500 });

  test('submit button disabled while saving', async ({ page }) => {
    await page.getByRole('button', { name: /Update Meta Info/i }).click();
    await expect(
      page.getByRole('button', { name: /Updating/i }),
    ).toBeDisabled();
    await expect(
      page.getByRole('button', { name: /Update Meta Info/i }),
    ).toBeEnabled({
      timeout: 10000,
    });
  });
});

test.describe('Admin meta form - loading state', () => {
  test('shows loader while fetching meta', async ({ page }) => {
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
            permissions: ['home_page_seo'],
          },
        },
      }),
    );
    await page.route('**/api/meta', async (route) => {
      await new Promise((r) => setTimeout(r, 900));
      await route.fulfill({ json: { data: metaFixture } });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.animate-spin')).toBeVisible();
    await expect(page.locator('input[name="title"]')).toHaveValue('Acme Home', {
      timeout: 10000,
    });
  });
});

test.describe('Admin meta form - authentication', () => {
  test('without token redirects to admin login', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });

  test('with expired token redirects to admin login', async ({ browser }) => {
    const expired =
      'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ3ZWJzaXRlX3RoZW1lX2NvbG9yIl19.fake';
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
