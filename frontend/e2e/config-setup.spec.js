import { test, expect } from '@playwright/test';

const URL = '/admin/configsetup';

const MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjb25maWdfc2V0dXAiXX0.fake-signature';

function amountInput(page, n) {
  return page.locator('input#amount').nth(n);
}

function mockConfigApi({
  freeDeliveryValue = 500,
  vatValue = 10,
  gtmId = 'GTM-ABC',
  gtmActive = true,
  patchFails = false,
  gtmPatchFails = false,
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
            permissions: ['setup_config'],
          },
        },
      }),
    );

    await page.route('**/api/getFreeDeliveryAmount', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      return route.fulfill({ json: { data: { value: freeDeliveryValue } } });
    });

    await page.route('**/api/getVatPercentage', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      return route.fulfill({ json: { data: { value: vatValue } } });
    });

    await page.route('**/api/getGTM', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      return route.fulfill({
        json: { googleTagManagerId: gtmId, isActive: gtmActive },
      });
    });

    await page.route('**/api/updateFreeDeliveryAmount', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (patchFails) {
        return route.fulfill({ status: 500, json: { message: 'fail' } });
      }
      return route.fulfill({ json: { message: 'ok' } });
    });

    await page.route('**/api/updateVatPercentage', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (patchFails) {
        return route.fulfill({ status: 500, json: { message: 'fail' } });
      }
      return route.fulfill({ json: { message: 'ok' } });
    });

    await page.route('**/api/updateGTM', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (gtmPatchFails) {
        return route.fulfill({ status: 500, json: { message: 'fail' } });
      }
      return route.fulfill({ json: { message: 'ok' } });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=Update Setup Config')).toBeVisible({
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

mockConfigApi();

test.describe('Config setup - initial rendering', () => {
  mockConfigApi();

  test('renders page header', async ({ page }) => {
    await expect(page.locator('text=Update Setup Config')).toBeVisible();
    await expect(
      page.locator('text=Free Delivery Amount Settings'),
    ).toBeVisible();
    await expect(
      page.locator('text=Tax/VAT Percentage Settings'),
    ).toBeVisible();
    await expect(page.locator('text=GTM Configuration')).toBeVisible();
  });

  test('shows current free delivery amount and vat percentage', async ({
    page,
  }) => {
    await expect(page.locator('text=Tk. 500')).toBeVisible();
    await expect(page.locator('text=10%')).toBeVisible();
  });

  test('shows GTM id and active switch', async ({ page }) => {
    await expect(page.locator('input#gtmId')).toHaveValue('GTM-ABC');
    await expect(page.locator('#isActive')).toBeChecked();
    await expect(
      page.getByRole('button', { name: /Update Amount/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Update Percentage/i }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /^Update$/i })).toBeVisible();
  });
});

test.describe('Config setup - free delivery', () => {
  mockConfigApi();

  test('update free delivery amount shows toast and updates current value', async ({
    page,
  }) => {
    await amountInput(page, 0).fill('1000');
    await page.getByRole('button', { name: /Update Amount/i }).click();
    await expect(
      page.locator('text=Free delivery amount updated successfully'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Tk. 1000')).toBeVisible({ timeout: 10000 });
    await expect(amountInput(page, 0)).toHaveValue('');
  });

  test('free delivery validation rejects empty amount', async ({ page }) => {
    await page.getByRole('button', { name: /Update Amount/i }).click();
    await expect(page.locator('text=Please enter a valid amount')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Config setup - free delivery server error', () => {
  mockConfigApi({ patchFails: true });

  test('free delivery server error shows error toast', async ({ page }) => {
    await amountInput(page, 0).fill('1000');
    await page.getByRole('button', { name: /Update Amount/i }).click();
    await expect(
      page.locator('text=Something went wrong while updating'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Config setup - free delivery saving state', () => {
  mockConfigApi({ delayMs: 400 });

  test('free delivery shows updating state while saving', async ({ page }) => {
    await amountInput(page, 0).fill('1000');
    await page.getByRole('button', { name: /Update Amount/i }).click();
    await expect(page.getByRole('button', { name: /Updating/i })).toBeVisible();
    await expect(
      page.locator('text=Free delivery amount updated successfully'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Config setup - vat', () => {
  mockConfigApi();

  test('update vat percentage shows toast and updates current value', async ({
    page,
  }) => {
    await amountInput(page, 1).fill('15');
    await page.getByRole('button', { name: /Update Percentage/i }).click();
    await expect(
      page.locator('text=Tax/VAT percentage updated successfully'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=15%')).toBeVisible({ timeout: 10000 });
    await expect(amountInput(page, 1)).toHaveValue('');
  });

  test('vat validation rejects empty percentage', async ({ page }) => {
    await page.getByRole('button', { name: /Update Percentage/i }).click();
    await expect(
      page.locator('text=Please enter a valid percentage'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Config setup - vat server error', () => {
  mockConfigApi({ patchFails: true });

  test('vat server error shows error toast', async ({ page }) => {
    await amountInput(page, 1).fill('15');
    await page.getByRole('button', { name: /Update Percentage/i }).click();
    await expect(
      page.locator('text=Something went wrong while updating'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Config setup - vat saving state', () => {
  mockConfigApi({ delayMs: 400 });

  test('vat shows updating state while saving', async ({ page }) => {
    await amountInput(page, 1).fill('15');
    await page.getByRole('button', { name: /Update Percentage/i }).click();
    await expect(page.getByRole('button', { name: /Updating/i })).toBeVisible();
    await expect(
      page.locator('text=Tax/VAT percentage updated successfully'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Config setup - gtm', () => {
  mockConfigApi();

  test('update gtm config shows toast', async ({ page }) => {
    await page.locator('input#gtmId').fill('GTM-NEW');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(
      page.locator('text=GTM config updated successfully.'),
    ).toBeVisible({
      timeout: 10000,
    });
  });

  test('toggle gtm active and submit', async ({ page }) => {
    await page.locator('#isActive').click();
    await expect(page.locator('#isActive')).not.toBeChecked();
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(
      page.locator('text=GTM config updated successfully.'),
    ).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Config setup - gtm saving state', () => {
  mockConfigApi({ delayMs: 400 });

  test('gtm shows updating state while saving', async ({ page }) => {
    await page.locator('input#gtmId').fill('GTM-NEW');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(page.getByRole('button', { name: /Updating/i })).toBeVisible();
    await expect(
      page.locator('text=GTM config updated successfully.'),
    ).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Config setup - authentication', () => {
  test('without token redirects to admin login', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });

  test('with expired token redirects to admin login', async ({ browser }) => {
    const expired =
      'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjb25maWdfc2V0dXAiXX0.fake';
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
