import { expect, test } from '@playwright/test';

// E2E tests run against the Vite dev server and mock ALL backend API calls,
// so they are fully deterministic — no backend/DB/Redis required.
// Browsers must be installed first: npx playwright install chromium

const GENERAL_INFO_URL = '/admin/general-info';

// Create a valid JWT token that passes isTokenExpired check
// Header: {"alg":"HS256","typ":"JWT"}
// Payload: {"exp":9999999999,"adminId":"admin1","permissions":["general_info"]}
const MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJnZW5lcmFsX2luZm8iXX0.fake-signature';

const generalInfoFixture = {
  CompanyName: 'Acme Corporation',
  PhoneNumber: ['01711111111', '01822222222'],
  CompanyEmail: ['info@acme.com'],
  ShortDescription: 'We build quality products.',
  CompanyAddress: '12 Market Street, Dhaka',
  GoogleMapLink: 'https://maps.google.com/embed?xyz',
  WhatsAppNumber: '+8801711111111',
  WhatsAppNumberIsActive: true,
  productReview: true,
  productQuestion: false,
  PrimaryLogo: 'primary-logo.png',
  SecondaryLogo: null,
  Favicon: null,
};

// Small 1x1 PNG used for logo file-upload tests.
const TINY_PNG = globalThis.Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

// Tracks how many times the general info list endpoint is hit so we can assert
// the post-submit re-fetch happens. Reset in beforeEach.
let getGeneralInfoCalls = 0;

function mockGeneralInfoApi({
  generalInfo = generalInfoFixture,
  updateStatus = 200,
  updateMessage = 'General info updated',
  delayMs = 0,
} = {}) {
  test.beforeEach(async ({ page }) => {
    getGeneralInfoCalls = 0;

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
            permissions: ['general_info'],
          },
        },
      }),
    );

    await page.route('**/api/getGeneralInfo', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      getGeneralInfoCalls += 1;
      return route.fulfill({ json: generalInfo });
    });

    await page.route('**/api/updateGeneralInfo', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      return route.fulfill({
        status: updateStatus,
        json: { message: updateMessage },
      });
    });

    // Mock the uploads host so stored logo previews render
    await page.route('**/uploads/**', (route) =>
      route.fulfill({ contentType: 'image/png', body: TINY_PNG }),
    );

    await page.goto(GENERAL_INFO_URL, { waitUntil: 'networkidle' });

    // Wait for the form to hydrate from the fetched GeneralInfoList
    await expect(page.locator('input[name="CompanyName"]')).toHaveValue(
      generalInfo.CompanyName,
      { timeout: 10000 },
    );
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

mockGeneralInfoApi();

test.describe('General Info admin form - initial rendering', () => {
  mockGeneralInfoApi();

  test('renders page header', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'General Information' }).first(),
    ).toBeVisible();
    await expect(
      page
        .locator('[data-slot="card-title"]')
        .filter({ hasText: 'Brand Images' }),
    ).toBeVisible();
    await expect(
      page
        .locator('[data-slot="card-title"]')
        .filter({ hasText: 'Company Details' }),
    ).toBeVisible();
    await expect(
      page.locator('[data-slot="card-title"]').filter({ hasText: 'WhatsApp' }),
    ).toBeVisible();
    await expect(
      page
        .locator('[data-slot="card-title"]')
        .filter({ hasText: 'Product Features' }),
    ).toBeVisible();
  });

  test('shows stored logo preview and no-image placeholders', async ({
    page,
  }) => {
    await expect(page.locator('img[alt="Primary Logo"]')).toBeVisible();
    await expect(
      page.locator('text=No image', { exact: true }).first(),
    ).toBeVisible();
  });

  test('reflects stored toggle states', async ({ page }) => {
    await expect(page.locator('#WhatsAppNumberIsActive')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.locator('#productReview')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.locator('#productQuestion')).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });
});

test.describe('General Info admin form - load and prefill', () => {
  mockGeneralInfoApi();

  test('loads and pre-fills all fields from the fetched general info', async ({
    page,
  }) => {
    await expect(page.locator('input[name="ShortDescription"]')).toHaveValue(
      'We build quality products.',
    );
    await expect(page.locator('input[name="CompanyAddress"]')).toHaveValue(
      '12 Market Street, Dhaka',
    );
    await expect(page.locator('input[name="GoogleMapLink"]')).toHaveValue(
      'https://maps.google.com/embed?xyz',
    );
    await expect(page.locator('input[name="WhatsAppNumber"]')).toHaveValue(
      '+8801711111111',
    );

    // Array fields render one input per stored value
    await expect(page.getByPlaceholder('Enter phone numbers')).toHaveCount(2);
    await expect(
      page.getByPlaceholder('Enter phone numbers').first(),
    ).toHaveValue('01711111111');
    await expect(page.getByPlaceholder('Enter company emails')).toHaveCount(1);
    await expect(
      page.getByPlaceholder('Enter company emails').first(),
    ).toHaveValue('info@acme.com');
  });
});

test.describe('General Info admin form - toggles', () => {
  mockGeneralInfoApi();

  test('toggling a switch updates its state', async ({ page }) => {
    const productQuestion = page.locator('#productQuestion');
    await expect(productQuestion).toHaveAttribute('aria-checked', 'false');
    await productQuestion.click();
    await expect(productQuestion).toHaveAttribute('aria-checked', 'true');
  });
});

test.describe('General Info admin form - array fields', () => {
  mockGeneralInfoApi();

  test('array fields support add and remove without disturbing siblings', async ({
    page,
  }) => {
    const phoneInputs = page.getByPlaceholder('Enter phone numbers');
    await expect(phoneInputs).toHaveCount(2);

    // Only rows after the first render a destructive remove (trash) button.
    // Phone has 2 values (1 remove button); email has 1 value (0 remove buttons).
    const removeButtons = page.locator('button.bg-destructive');
    await expect(removeButtons).toHaveCount(1);

    // "Add More" appends a blank row (two sections have this button; use the first)
    await page
      .getByRole('button', { name: /Add More/i })
      .first()
      .click();
    await expect(phoneInputs).toHaveCount(3);
    await expect(phoneInputs.nth(2)).toHaveValue('');
    await expect(removeButtons).toHaveCount(2);

    // Existing values are preserved
    await expect(phoneInputs.first()).toHaveValue('01711111111');
    await expect(phoneInputs.nth(1)).toHaveValue('01822222222');

    // Removing the last row returns the phone section to its original two values
    await removeButtons.last().click();
    await expect(phoneInputs).toHaveCount(2);
    await expect(removeButtons).toHaveCount(1);
  });
});

test.describe('General Info admin form - upload logo', () => {
  mockGeneralInfoApi();

  test('uploading a logo shows a local preview', async ({ page }) => {
    // Favicon starts empty ("No image"); selecting a file renders a blob preview
    await page.setInputFiles('#Favicon', {
      name: 'favicon.png',
      mimeType: 'image/png',
      buffer: TINY_PNG,
    });
    await expect(page.locator('img[alt="Favicon"]')).toBeVisible();
  });
});

test.describe('General Info admin form - submit success', () => {
  mockGeneralInfoApi();

  test('successful submit shows a success toast and re-fetches the list', async ({
    page,
  }) => {
    const callsBeforeSubmit = getGeneralInfoCalls;

    await page.getByRole('button', { name: /Update General Info/i }).click();

    await expect(
      page.locator('text=General information updated successfully!'),
    ).toBeVisible({ timeout: 10000 });

    // Re-fetch is triggered so server-normalised image filenames replace local files
    await expect
      .poll(() => getGeneralInfoCalls)
      .toBeGreaterThan(callsBeforeSubmit);
  });
});

test.describe('General Info admin form - submit 403', () => {
  mockGeneralInfoApi({ updateStatus: 403, updateMessage: 'Forbidden' });

  test('403 response shows a permission warning toast', async ({ page }) => {
    await page.getByRole('button', { name: /Update General Info/i }).click();

    await expect(
      page.locator(
        'text=You do not have permission to perform this action. (403 Forbidden)',
      ),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('General Info admin form - submit server error', () => {
  mockGeneralInfoApi({
    updateStatus: 400,
    updateMessage: 'Company name is required',
  });

  test('server error message is surfaced in an error toast', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Update General Info/i }).click();

    await expect(page.locator('text=Company name is required')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('General Info admin form - submit saving state', () => {
  mockGeneralInfoApi({ delayMs: 500 });

  test('submit button is disabled while the update is in flight', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Update General Info/i }).click();

    const updatingButton = page.getByRole('button', { name: /Updating/i });
    await expect(updatingButton).toBeDisabled();

    // Once resolved, the button returns to its enabled idle state
    await expect(
      page.getByRole('button', { name: /Update General Info/i }),
    ).toBeEnabled({ timeout: 10000 });
  });
});

test.describe('General Info admin form - authentication', () => {
  test('without token redirects to admin login', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(GENERAL_INFO_URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });

  test('with expired token redirects to admin login', async ({ browser }) => {
    const expired =
      'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJnZW5lcmFsX2luZm8iXX0.fake';
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      expired,
    );
    await page.goto(GENERAL_INFO_URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });
});
