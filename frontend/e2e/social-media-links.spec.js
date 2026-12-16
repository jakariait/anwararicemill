import { expect, test } from '@playwright/test';

const URL = '/admin/social-link-updater';

const MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ3ZWJzaXRlX3RoZW1lX2NvbG9yIl19.fake-signature';

const linksFixture = {
  facebook: 'https://facebook.com/acme',
  twitter: '',
  instagram: 'https://instagram.com/acme',
};

function linkInput(page, key) {
  return page.locator(`input[name="${key}"]`);
}

function mockSocialApi({
  links = linksFixture,
  putFails = false,
  fetchFails = false,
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
            permissions: ['website_theme_color'],
          },
        },
      }),
    );

    await page.route('**/api/socialmedia', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (route.request().method() === 'GET') {
        if (fetchFails) {
          return route.fulfill({ status: 500, json: { message: 'boom' } });
        }
        return route.fulfill({ json: { data: links, message: 'ok' } });
      }
      if (putFails) {
        return route.fulfill({ status: 500, json: { message: 'fail' } });
      }
      const body = JSON.parse(route.request().postData() || '{}');
      return route.fulfill({
        json: {
          data: { ...links, ...body },
          message: 'Social media links updated!',
        },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(linkInput(page, 'facebook')).toBeVisible({ timeout: 10000 });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

mockSocialApi();

test.describe('Social media links - initial rendering', () => {
  mockSocialApi();

  test('renders page header', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Social Media Links' }).first(),
    ).toBeVisible();
    await expect(page.locator('text=Platform Links')).toBeVisible();
  });

  test('renders platform link inputs', async ({ page }) => {
    await expect(linkInput(page, 'facebook')).toBeVisible();
    await expect(linkInput(page, 'twitter')).toBeVisible();
    await expect(linkInput(page, 'instagram')).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Update Social Links/i }),
    ).toBeVisible();
  });
});

test.describe('Social media links - load and edit', () => {
  mockSocialApi();

  test('loads and pre-fills links', async ({ page }) => {
    await expect(linkInput(page, 'facebook')).toHaveValue(
      'https://facebook.com/acme',
    );
    await expect(linkInput(page, 'instagram')).toHaveValue(
      'https://instagram.com/acme',
    );
    await expect(linkInput(page, 'twitter')).toHaveValue('');
  });

  test('editing a link updates its value', async ({ page }) => {
    await linkInput(page, 'twitter').fill('https://twitter.com/acme');
    await expect(linkInput(page, 'twitter')).toHaveValue(
      'https://twitter.com/acme',
    );
  });
});

test.describe('Social media links - submit success', () => {
  mockSocialApi();

  test('successful submit shows success toast', async ({ page }) => {
    await linkInput(page, 'twitter').fill('https://twitter.com/acme');
    await page.getByRole('button', { name: /Update Social Links/i }).click();
    await expect(page.locator('text=Social media links updated!')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Social media links - fetch error', () => {
  mockSocialApi({ fetchFails: true });

  test('failed fetch shows error toast', async ({ page }) => {
    await expect(page.locator('text=Failed to fetch data').first()).toBeVisible(
      {
        timeout: 10000,
      },
    );
  });
});

test.describe('Social media links - submit server error', () => {
  mockSocialApi({ putFails: true });

  test('submit server error shows error toast', async ({ page }) => {
    await linkInput(page, 'twitter').fill('https://twitter.com/acme');
    await page.getByRole('button', { name: /Update Social Links/i }).click();
    await expect(page.locator('text=Failed to update data')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Social media links - submit saving state', () => {
  mockSocialApi({ delayMs: 500 });

  test('submit button disabled while saving', async ({ page }) => {
    await linkInput(page, 'twitter').fill('https://twitter.com/acme');
    await page.getByRole('button', { name: /Update Social Links/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeDisabled();
    await expect(
      page.getByRole('button', { name: /Update Social Links/i }),
    ).toBeEnabled({
      timeout: 10000,
    });
  });
});

test.describe('Social media links - authentication', () => {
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
