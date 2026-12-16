import { expect, test } from '@playwright/test';

const URL = '/admin/customer-feedback';
const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjdXN0b21lcl9mZWVkYmFjayIsImNvbnRhY3RfcmVxdWVzdCIsInN1YnNjcmliZWRfdXNlcnMiLCJibG9ncyIsInNsaWRlcnMtYmFubmVycyIsImFib3V0X3Rlcm1zLXBvbGljaWVzIiwiZmFxcyIsImFkbWluLXVzZXJzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjdXN0b21lcl9mZWVkYmFjayJdfQ.fake';

const makeFeedback = (over = {}) => ({
  _id: over._id || 'f1',
  name: over.name ?? 'Rahim',
  message: over.message ?? 'Great service',
  rating: over.rating ?? 5,
  location: over.location ?? 'Dhaka',
  isActive: over.isActive === undefined ? true : over.isActive,
  image: over.image === undefined ? null : over.image,
  ...over,
});

const DEFAULT = [
  makeFeedback({ _id: 'f1', name: 'Rahim', location: 'Dhaka' }),
  makeFeedback({
    _id: 'f2',
    name: 'Karim',
    message: 'Good',
    rating: 3,
    location: 'Khulna',
    isActive: false,
  }),
];

const row = (page, name) =>
  page.locator('table tbody tr').filter({ hasText: name });

async function setup(
  page,
  {
    feedbacks = DEFAULT,
    permissions = ['customer_feedback'],
    status = 200,
    delay = 0,
    waitReady = true,
    gotoWait = 'networkidle',
  } = {},
) {
  let current = feedbacks.map((f) => ({ ...f }));
  await page.addInitScript((t) => localStorage.setItem('token', t), MOCK_JWT);
  await page.route(/\/api\//, (r) =>
    r.fulfill({ json: { message: 'mocked' } }),
  );
  await page.route('**/api/admin/me', (r) =>
    r.fulfill({
      json: { admin: { _id: 'a1', name: 'QA', token: MOCK_JWT, permissions } },
    }),
  );
  await page.route('**/api/customer-feedback**', async (route) => {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    const req = route.request();
    const method = req.method();
    const path = new globalThis.URL(req.url()).pathname;
    if (method === 'GET') {
      if (status !== 200)
        return route.fulfill({ status, json: { message: 'boom' } });
      return route.fulfill({ json: { success: true, data: current } });
    }
    if (method === 'POST') {
      current.push(
        makeFeedback({ _id: `f${current.length + 1}`, name: 'New' }),
      );
      return route.fulfill({ json: { success: true, message: 'added' } });
    }
    if (method === 'PUT') {
      return route.fulfill({ json: { success: true, message: 'updated' } });
    }
    if (method === 'DELETE') {
      const id = path.split('/').pop();
      current = current.filter((f) => f._id !== id);
      return route.fulfill({ json: { success: true, message: 'deleted' } });
    }
    return route.fulfill({ json: { message: 'mocked' } });
  });
  await page.goto(URL, { waitUntil: gotoWait });
  if (waitReady) {
    await expect(
      page.getByRole('heading', { name: 'Customer Feedback', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  }
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('token'));
});

test.describe('CustomerFeedback - initial rendering', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('renders header with total count', async ({ page }) => {
    await expect(page.getByText('2 total feedback')).toBeVisible();
  });

  test('renders rows with name and message', async ({ page }) => {
    await expect(row(page, 'Rahim')).toBeVisible();
    await expect(row(page, 'Karim')).toBeVisible();
    await expect(row(page, 'Rahim').getByText('Great service')).toBeVisible();
  });

  test('renders Active and Hidden status badges', async ({ page }) => {
    await expect(
      row(page, 'Rahim').getByText('Active', { exact: true }),
    ).toBeVisible();
    await expect(
      row(page, 'Karim').getByText('Hidden', { exact: true }),
    ).toBeVisible();
  });

  test('renders location or dash fallback', async ({ page }) => {
    await expect(row(page, 'Rahim').getByText('Dhaka')).toBeVisible();
  });

  test('renders Add Feedback button', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /Add Feedback/ }),
    ).toBeVisible();
  });
});

test.describe('CustomerFeedback - search', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('filters by name', async ({ page }) => {
    await page
      .getByPlaceholder('Search by name, location or message...')
      .fill('Karim');
    await expect(row(page, 'Karim')).toBeVisible();
    await expect(row(page, 'Rahim')).toHaveCount(0);
  });

  test('no matches shows empty message', async ({ page }) => {
    await page
      .getByPlaceholder('Search by name, location or message...')
      .fill('zzz');
    await expect(page.getByText('No customer feedback found.')).toBeVisible();
  });
});

test.describe('CustomerFeedback - create', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens the add dialog', async ({ page }) => {
    await page.getByRole('button', { name: /Add Feedback/ }).click();
    await expect(
      page.getByRole('dialog').getByText('Add New Customer Feedback'),
    ).toBeVisible();
  });

  test('validates required name and message', async ({ page }) => {
    await page.getByRole('button', { name: /Add Feedback/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog.getByText('Customer name is required')).toBeVisible();
    await expect(dialog.getByText('Message is required')).toBeVisible();
  });

  test('saving a valid feedback posts and shows a toast', async ({ page }) => {
    const post = page.waitForRequest(
      (r) => r.method() === 'POST' && /\/api\/customer-feedback$/.test(r.url()),
    );
    await page.getByRole('button', { name: /Add Feedback/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('#feedback-name').fill('New Person');
    await dialog.locator('#feedback-message').fill('Nice');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await post;
    await expect(
      page.getByText('Customer feedback added successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('3 total feedback')).toBeVisible();
  });
});

test.describe('CustomerFeedback - edit', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens edit dialog prefilled', async ({ page }) => {
    await row(page, 'Rahim').locator('button').first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Edit Customer Feedback')).toBeVisible();
    await expect(dialog.locator('#feedback-name')).toHaveValue('Rahim');
  });

  test('updating sends a PUT and shows a toast', async ({ page }) => {
    const put = page.waitForRequest(
      (r) =>
        r.method() === 'PUT' && /\/api\/customer-feedback\/f1$/.test(r.url()),
    );
    await row(page, 'Rahim').locator('button').first().click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('#feedback-name').fill('Rahim Updated');
    await dialog.getByRole('button', { name: 'Update', exact: true }).click();
    await put;
    await expect(
      page.getByText('Customer feedback updated successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('CustomerFeedback - delete', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens confirmation with the name', async ({ page }) => {
    await row(page, 'Rahim').locator('button').nth(1).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Confirm Delete')).toBeVisible();
    await expect(dialog.getByText('Rahim')).toBeVisible();
  });

  test('cancel keeps the feedback', async ({ page }) => {
    await row(page, 'Rahim').locator('button').nth(1).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect(row(page, 'Rahim')).toBeVisible();
  });

  test('confirm deletes and shows a toast', async ({ page }) => {
    const del = page.waitForRequest(
      (r) =>
        r.method() === 'DELETE' &&
        /\/api\/customer-feedback\/f1$/.test(r.url()),
    );
    await row(page, 'Rahim').locator('button').nth(1).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await del;
    await expect(
      page.getByText('Customer feedback deleted successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(row(page, 'Rahim')).toHaveCount(0);
  });
});

test.describe('CustomerFeedback - states', () => {
  test('shows a spinner while loading', async ({ page }) => {
    await setup(page, {
      delay: 900,
      waitReady: false,
      gotoWait: 'domcontentloaded',
    });
    await expect(page.locator('.animate-spin').first()).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Customer Feedback', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('shows an error toast when fetch fails', async ({ page }) => {
    await setup(page, { status: 500, waitReady: false });
    await expect(
      page.getByText('Error fetching customer feedback.').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('paginates when more than 20 rows', async ({ page }) => {
    const many = Array.from({ length: 25 }, (_, i) =>
      makeFeedback({ _id: `f${i}`, name: `Person${i}` }),
    );
    await setup(page, { feedbacks: many });
    await expect(page.getByText('Page 1 of 2')).toBeVisible();
  });
});

test.describe('CustomerFeedback - authorization', () => {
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
