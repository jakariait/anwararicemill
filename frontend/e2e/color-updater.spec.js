import { test, expect } from '@playwright/test';

const URL = '/admin/color-updater/';

const MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ3ZWJzaXRlX3RoZW1lX2NvbG9yIl19.fake-signature';

const colorsFixture = {
  primaryColor: '#123456',
  secondaryColor: '#abcdef',
  accentColor: '#fedcba',
  tertiaryColor: '#654321',
};

function colorInput(page, name) {
  return page.locator(`input[name="${name}"]:not([type="color"])`);
}

function mockColorApi({
  colors = colorsFixture,
  putFails = false,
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

    await page.route('**/api/colors', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (route.request().method() === 'GET') {
        return route.fulfill({ json: { data: colors } });
      }
      if (putFails) {
        return route.fulfill({
          status: 400,
          json: { message: 'Invalid color' },
        });
      }
      return route.fulfill({
        json: { data: colors, message: 'Colors updated' },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(colorInput(page, 'primaryColor')).toBeVisible({
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

mockColorApi();

test.describe('Color updater - initial rendering', () => {
  mockColorApi();

  test('renders page header', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Website Theme Color' }).first(),
    ).toBeVisible();
    await expect(page.locator('text=Color Palette')).toBeVisible();
  });

  test('renders color inputs for all four colors', async ({ page }) => {
    await expect(colorInput(page, 'primaryColor')).toBeVisible();
    await expect(colorInput(page, 'secondaryColor')).toBeVisible();
    await expect(colorInput(page, 'accentColor')).toBeVisible();
    await expect(colorInput(page, 'tertiaryColor')).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Update Colors/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Reset Defaults/i }),
    ).toBeVisible();
  });
});

test.describe('Color updater - load and prefill', () => {
  mockColorApi();

  test('loads and pre-fills colors from fetched data', async ({ page }) => {
    await expect(colorInput(page, 'primaryColor')).toHaveValue('#123456');
    await expect(colorInput(page, 'secondaryColor')).toHaveValue('#abcdef');
    await expect(colorInput(page, 'accentColor')).toHaveValue('#fedcba');
    await expect(colorInput(page, 'tertiaryColor')).toHaveValue('#654321');
  });
});

test.describe('Color updater - change and reset', () => {
  mockColorApi();

  test('changing a color input updates its value', async ({ page }) => {
    await colorInput(page, 'primaryColor').fill('#ff0000');
    await expect(colorInput(page, 'primaryColor')).toHaveValue('#ff0000');
  });

  test('reset defaults restores default colors', async ({ page }) => {
    await colorInput(page, 'primaryColor').fill('#ff0000');
    await page.getByRole('button', { name: /Reset Defaults/i }).click();
    await expect(colorInput(page, 'primaryColor')).toHaveValue('#00395d');
    await expect(colorInput(page, 'secondaryColor')).toHaveValue('#000000');
    await expect(colorInput(page, 'accentColor')).toHaveValue('#ffffff');
    await expect(colorInput(page, 'tertiaryColor')).toHaveValue('#b6d7a8');
  });
});

test.describe('Color updater - update success', () => {
  mockColorApi();

  test('successful update shows success toast', async ({ page }) => {
    await colorInput(page, 'primaryColor').fill('#ff0000');
    await page.getByRole('button', { name: /Update Colors/i }).click();
    await expect(page.locator('text=Colors updated successfully!')).toBeVisible(
      {
        timeout: 10000,
      },
    );
  });
});

test.describe('Color updater - update server error', () => {
  mockColorApi({ putFails: true });

  test('server error shows error toast', async ({ page }) => {
    await colorInput(page, 'primaryColor').fill('#ff0000');
    await page.getByRole('button', { name: /Update Colors/i }).click();
    await expect(
      page.locator('text=Request failed with status code 400'),
    ).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Color updater - update saving state', () => {
  mockColorApi({ delayMs: 500 });

  test('submit button disabled while saving', async ({ page }) => {
    await colorInput(page, 'primaryColor').fill('#ff0000');
    await page.getByRole('button', { name: /Update Colors/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeDisabled();
    await expect(
      page.getByRole('button', { name: /Update Colors/i }),
    ).toBeEnabled({
      timeout: 10000,
    });
  });
});

test.describe('Color updater - authentication', () => {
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
