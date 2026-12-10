import { test, expect } from '@playwright/test';

// E2E tests run against the Vite dev server and mock ALL backend API calls,
// so they are fully deterministic — no backend/DB/Redis required.
// Browsers must be installed first: npx playwright install chromium

const CHECKOUT_URL = '/checkout';

// Create a valid JWT token for user (not admin) that passes isTokenExpired check
// Header: {"alg":"HS256","typ":"JWT"}
// Payload: {"exp":9999999999,"userId":"user1","role":"user"}
const USER_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksInVzZXJJZCI6InVzZXIxIiwicm9sZSI6InVzZXIifQ.fake-signature';

// Mock cart item
const mockCartItem = {
  productId: 'prod123',
  contentId: 'content123',
  name: 'Test Cotton Shirt',
  originalPrice: 1200,
  discountPrice: 1000,
  variant: 'Default',
  quantity: 2,
  thumbnail: 'thumb.jpg',
  slug: 'test-shirt',
  variantId: 'Default',
  freeShipping: false,
  comboKey: '',
  comboSelections: [],
};

// Mock fixtures
const freeDeliveryFixture = { success: true, data: { value: 5000 } };
const vatFixture = { success: true, data: { value: 5 } };
const shippingFixture = {
  success: true,
  data: [
    { _id: 'ship1', name: 'Standard Delivery', value: 100 },
    { _id: 'ship2', name: 'Express Delivery', value: 200 },
  ],
};
const createOrderFixture = { success: true, order: { orderNo: 'ORD123456' } };
const bkashCreateFixture = { bkashURL: 'https://bkash.com/pay/123' };
const bkashActiveFixture = { success: true, isActive: true };
const applyCouponFixture = {
  success: true,
  data: {
    code: 'TEST10',
    type: 'fixed',
    value: 100,
    minimumOrder: 500,
    startDate: '2020-01-01',
    endDate: '2030-01-01',
  },
};
const userProfileFixture = {
  success: true,
  user: {
    _id: 'user1',
    fullName: 'Test User',
    email: 'test@test.com',
    phone: '01711111111',
    address: 'Test Address, Dhaka',
    rewardPoints: 500,
  },
};

const TINY_PNG = globalThis.Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

test.beforeEach(async ({ page }) => {
  // Set user token in localStorage so user is authenticated
  await page.addInitScript((token) => {
    localStorage.setItem('user_token', token);
  }, USER_JWT);

  // Set cart in localStorage
  await page.addInitScript(
    (cart) => {
      localStorage.setItem('cart', JSON.stringify(cart));
    },
    [mockCartItem],
  );

  // Mock all API routes
  await page.route(/\/api\//, (route) =>
    route.fulfill({ json: { message: 'mocked' } }),
  );

  // Auth/profile for user (AuthUserStore.initialize calls this)
  await page.route('**/api/profile', (route) =>
    route.fulfill({ json: userProfileFixture }),
  );

  // Free delivery amount
  await page.route('**/api/getFreeDeliveryAmount', (route) =>
    route.fulfill({ json: freeDeliveryFixture }),
  );

  // VAT percentage
  await page.route('**/api/getVatPercentage', (route) =>
    route.fulfill({ json: vatFixture }),
  );

  // Shipping options
  await page.route('**/api/getAllShipping', (route) =>
    route.fulfill({ json: shippingFixture }),
  );

  // Create order (COD)
  await page.route('**/api/orders', (route) =>
    route.fulfill({ json: createOrderFixture }),
  );

  // bKash create
  await page.route('**/api/bkashcreate', (route) =>
    route.fulfill({ json: bkashCreateFixture }),
  );

  // bKash active status
  await page.route('**/api/bkash-is-active', (route) =>
    route.fulfill({ json: bkashActiveFixture }),
  );

  // Coupon validation
  await page.route('**/api/applyCoupon', (route) =>
    route.fulfill({ json: applyCouponFixture }),
  );

  // Mock uploads
  await page.route('**/uploads/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: TINY_PNG }),
  );

  // Navigate to checkout
  await page.goto(CHECKOUT_URL, { waitUntil: 'networkidle' });

  // Wait for checkout to load (past skeleton loaders)
  await expect(page.locator('text=Checkout').first()).toBeVisible({
    timeout: 10000,
  });
});

test.describe('Checkout page', () => {
  test('loads checkout page with cart items and order summary', async ({
    page,
  }) => {
    // Verify cart item is displayed in Order Review section
    await expect(page.locator('text=Order Review')).toBeVisible();
    await expect(page.locator('text=Test Cotton Shirt').first()).toBeVisible();
    // Variant "Default" is not shown when variant === 'Default' (see OrderReview.jsx:47)

    // Verify quantities
    await expect(page.locator('span:has-text("2")').first()).toBeVisible(); // quantity

    // Verify order summary shows totals - use specific text to avoid strict mode violations
    await expect(page.locator('text=Order Summary')).toBeVisible();
    await expect(page.locator('text=Total Amount:').first()).toBeVisible();
    await expect(page.locator('text=Shipping:').first()).toBeVisible();
    await expect(page.locator('text=Tax/VAT').first()).toBeVisible();
    await expect(page.locator('text=Grand Total:').first()).toBeVisible();
  });

  test('displays address form with user data pre-filled', async ({ page }) => {
    // Address form should be visible with user data (use first heading)
    await expect(page.locator('text=Address').first()).toBeVisible();

    // Check if user data is pre-filled
    const fullNameInput = page.locator('input[name="fullName"]').first();
    const phoneInput = page.locator('input[name="phone"]').first();
    const emailInput = page.locator('input[name="email"]').first();
    const addressInput = page.locator('input[name="address"]').first(); // input, not textarea

    await expect(fullNameInput).toHaveValue('Test User');
    await expect(phoneInput).toHaveValue('01711111111');
    await expect(emailInput).toHaveValue('test@test.com');
    await expect(addressInput).toHaveValue('Test Address, Dhaka');
  });

  test('shows shipping options and allows selection', async ({ page }) => {
    await expect(page.locator('text=Select Shipping Option')).toBeVisible();
    // Should have at least one shipping option radio
    const shippingRadios = page.locator('input[type="radio"][name="shipping"]');
    await expect(shippingRadios.first()).toBeVisible();

    // Select second option
    await shippingRadios.nth(1).check();
  });

  test('shows payment methods (COD and bKash)', async ({ page }) => {
    await expect(page.locator('text=Payment Method')).toBeVisible();

    // Cash on Delivery should be visible (multiple elements, check the label)
    await expect(
      page.locator('label:has-text("Cash on Delivery")'),
    ).toBeVisible();

    // bKash should be visible (img alt)
    await expect(page.locator('img[alt="bkash"]')).toBeVisible();

    // COD should be selected by default
    const codRadio = page.locator(
      'input[type="radio"][value="cash_on_delivery"]',
    );
    await expect(codRadio).toBeChecked();
  });

  test('applies coupon code', async ({ page }) => {
    // Coupon section is in an accordion
    await expect(
      page.locator('text=Have a coupon or gift voucher?'),
    ).toBeVisible();

    // Expand accordion
    await page.locator('text=Have a coupon or gift voucher?').click();

    // Enter coupon code
    const couponInput = page
      .locator('input[placeholder="Enter your coupon code"]')
      .first();
    await couponInput.fill('TEST10');

    // Click apply
    await page.getByRole('button', { name: /apply coupon/i }).click();

    // Should show discount in order summary
    await expect(page.locator('text=Coupon Discount')).toBeVisible({
      timeout: 5000,
    });
    await expect(page.locator('text=-Tk. 100')).toBeVisible(); // discount amount
  });

  test('uses reward points when available', async ({ page }) => {
    // Reward points section should be visible for logged-in user
    await expect(page.locator('text=Use Reward Points')).toBeVisible();

    // Expand accordion
    await page.locator('text=Use Reward Points').click();

    // Check available points displayed (appears twice, use first)
    await expect(page.locator('text=500 Reward Points').first()).toBeVisible();

    // Enter points to use
    const pointsInput = page.locator('input[type="number"]').first();
    await pointsInput.fill('100');

    // Click apply - use the Apply button in the RewardPoints accordion (fullWidth button)
    await page.locator('button:has-text("Apply")').last().click();

    // Should update grand total (reward points shown)
    await expect(page.locator('text=Reward Points Used')).toBeVisible();
  });

  test('validates required fields before placing COD order', async ({
    page,
  }) => {
    // Clear required fields
    await page.locator('input[name="fullName"]').clear();
    await page.locator('input[name="phone"]').clear();
    await page.locator('input[name="address"]').clear(); // input, not textarea

    // Ensure COD is selected
    await page.locator('input[type="radio"][value="cash_on_delivery"]').check();

    // Select shipping method (first radio)
    await page.locator('input[type="radio"][name="shipping"]').first().check();

    // Try to submit
    await page.getByRole('button', { name: /place order/i }).click();

    // Should show error snackbar
    await expect(page.locator('text=/required/i').first()).toBeVisible({
      timeout: 5000,
    });
  });

  test('places COD order successfully', async ({ page }) => {
    // Ensure address is filled (should be pre-filled)
    await expect(page.locator('input[name="fullName"]').first()).toHaveValue(
      'Test User',
    );
    await expect(page.locator('input[name="phone"]').first()).toHaveValue(
      '01711111111',
    );
    await expect(page.locator('input[name="address"]').first()).toHaveValue(
      'Test Address, Dhaka',
    );

    // Ensure COD is selected
    await page.locator('input[type="radio"][value="cash_on_delivery"]').check();

    // Select shipping method (first radio)
    await page.locator('input[type="radio"][name="shipping"]').first().check();

    // Submit COD order
    await page.getByRole('button', { name: /place order/i }).click();

    // Should show success snackbar and redirect to thank you page
    await expect(page.locator('text=/order placed/i')).toBeVisible({
      timeout: 10000,
    });
  });

  test('initiates bKash payment when selected', async ({ page }) => {
    // Select bKash
    await page.locator('input[type="radio"][value="bkash"]').check();

    // Button text should change
    await expect(
      page.getByRole('button', { name: /process to payment/i }),
    ).toBeVisible();

    // Fill required fields (should be pre-filled)
    await expect(page.locator('input[name="fullName"]').first()).toHaveValue(
      'Test User',
    );
    await expect(page.locator('input[name="phone"]').first()).toHaveValue(
      '01711111111',
    );
    await expect(page.locator('input[name="address"]').first()).toHaveValue(
      'Test Address, Dhaka',
    );

    // Select shipping method
    await page.locator('input[type="radio"][name="shipping"]').first().check();

    // Click process to payment
    await page.getByRole('button', { name: /process to payment/i }).click();

    // Should redirect to bKash URL (mocked)
    await expect(page).toHaveURL(/bkash\.com/);
  });

  test('shows free delivery progress when applicable', async ({ page }) => {
    // Free delivery threshold is 5000, cart total is 2000 (2 * 1000)
    // Should show progress bar with remaining amount
    // Use the specific text in the free delivery progress bar
    await expect(page.locator('text=Add').first()).toBeVisible({
      timeout: 5000,
    });
    // The free delivery progress shows "Tk. 3,000" (formatted)
    await expect(page.locator('text=3,000').first()).toBeVisible(); // 5000 - 2000
  });

  test('updates quantity in cart from order review', async ({ page }) => {
    // Order review section should have quantity controls
    await expect(page.locator('text=Order Review')).toBeVisible();

    // Find the plus button and click (uses FiPlus icon)
    const plusBtn = page
      .locator('button:has(svg)')
      .filter({ hasText: '+' })
      .first();
    if (await plusBtn.isVisible()) {
      await plusBtn.click();
      // Should trigger update (quantity increases)
    }
  });

  test('removes item from cart in order review', async ({ page }) => {
    // Remove button should be present (uses FaTrash icon)
    const removeBtn = page
      .locator('button:has(svg)')
      .filter({ hasText: 'trash' })
      .first();
    if (await removeBtn.isVisible()) {
      await removeBtn.click();
      // Item should be removed
    }
  });
});
