import { expect, test } from '@playwright/test';

const URL = '/admin/faqs';
const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjdXN0b21lcl9mZWVkYmFjayIsImNvbnRhY3RfcmVxdWVzdCIsInN1YnNjcmliZWRfdXNlcnMiLCJibG9ncyIsInNsaWRlcnMtYmFubmVycyIsImFib3V0X3Rlcm1zLXBvbGljaWVzIiwiZmFxcyIsImFkbWluLXVzZXJzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJmYXFzIl19.fake';

const makeFaq = (over = {}) => ({
  _id: over._id || 'q1',
  question: over.question ?? 'What is this?',
  answer: over.answer ?? 'This is an answer',
  status: over.status ?? 'published',
  ...over,
});

const DEFAULT = [
  makeFaq({ _id: 'q1', question: 'What is this?', status: 'published' }),
  makeFaq({
    _id: 'q2',
    question: 'How to buy?',
    answer: 'Add to cart',
    status: 'draft',
  }),
];

const card = (page, question) =>
  page.locator('div.border-l-4').filter({ hasText: question });

async function setup(
  page,
  {
    faqs = DEFAULT,
    permissions = ['faqs'],
    fetchStatus = 200,
    delay = 0,
    waitReady = true,
    gotoWait = 'networkidle',
  } = {},
) {
  let current = faqs.map((f) => ({ ...f }));
  await page.addInitScript((t) => localStorage.setItem('token', t), MOCK_JWT);
  await page.route(/\/api\//, (r) =>
    r.fulfill({ json: { message: 'mocked' } }),
  );
  await page.route('**/api/admin/me', (r) =>
    r.fulfill({
      json: { admin: { _id: 'a1', name: 'QA', token: MOCK_JWT, permissions } },
    }),
  );
  await page.route('**/api/faq**', async (route) => {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    const req = route.request();
    const method = req.method();
    const path = new globalThis.URL(req.url()).pathname;
    if (method === 'GET' && /\/faq$/.test(path)) {
      if (fetchStatus !== 200)
        return route.fulfill({
          status: fetchStatus,
          json: { message: 'faq down' },
        });
      return route.fulfill({ json: { data: current } });
    }
    if (method === 'POST') {
      const body = req.postDataJSON() || {};
      current.push(
        makeFaq({
          _id: `q${current.length + 1}`,
          question: body.question || 'New',
        }),
      );
      return route.fulfill({ json: { success: true } });
    }
    if (method === 'PATCH') {
      return route.fulfill({ json: { success: true } });
    }
    if (method === 'DELETE') {
      const id = path.split('/').pop();
      current = current.filter((f) => f._id !== id);
      return route.fulfill({ json: { success: true } });
    }
    return route.fulfill({ json: { message: 'mocked' } });
  });
  await page.goto(URL, { waitUntil: gotoWait });
  if (waitReady) {
    await expect(
      page.getByRole('heading', { name: 'Manage FAQs', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  }
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('token'));
});

test.describe('AdminFAQ - initial rendering', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('renders header and All FAQs title', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Manage FAQs', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'All FAQs' })).toBeVisible();
  });

  test('renders FAQ cards with question and answer', async ({ page }) => {
    await expect(
      card(page, 'What is this?').getByText('This is an answer'),
    ).toBeVisible();
    await expect(card(page, 'How to buy?')).toBeVisible();
  });

  test('renders status badges', async ({ page }) => {
    await expect(
      card(page, 'What is this?').getByText('published', { exact: true }),
    ).toBeVisible();
    await expect(
      card(page, 'How to buy?').getByText('draft', { exact: true }),
    ).toBeVisible();
  });

  test('renders Add FAQ button', async ({ page }) => {
    await expect(page.getByRole('button', { name: /Add FAQ/ })).toBeVisible();
  });
});

test.describe('AdminFAQ - create', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens the add dialog', async ({ page }) => {
    await page.getByRole('button', { name: /Add FAQ/ }).click();
    await expect(
      page.getByRole('dialog').getByText('Add New FAQ'),
    ).toBeVisible();
  });

  test('adding a FAQ posts and shows a toast', async ({ page }) => {
    const post = page.waitForRequest(
      (r) => r.method() === 'POST' && /\/api\/faq$/.test(r.url()),
    );
    await page.getByRole('button', { name: /Add FAQ/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('#question').fill('Brand new question');
    await dialog.locator('#answer').fill('Brand new answer');
    await dialog.getByRole('button', { name: 'Add', exact: true }).click();
    await post;
    await expect(page.getByText('FAQ added successfully').first()).toBeVisible({
      timeout: 10000,
    });
    await expect(card(page, 'Brand new question')).toBeVisible();
  });
});

test.describe('AdminFAQ - edit', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens the edit dialog prefilled', async ({ page }) => {
    await card(page, 'What is this?').locator('button').first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Update FAQ')).toBeVisible();
    await expect(dialog.locator('#question')).toHaveValue('What is this?');
  });

  test('updating sends a PATCH and shows a toast', async ({ page }) => {
    const patch = page.waitForRequest(
      (r) => r.method() === 'PATCH' && /\/api\/faq\/q1$/.test(r.url()),
    );
    await card(page, 'What is this?').locator('button').first().click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('#question').fill('Updated question');
    await dialog.getByRole('button', { name: 'Update', exact: true }).click();
    await patch;
    await expect(
      page.getByText('FAQ updated successfully').first(),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('AdminFAQ - delete', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens confirmation showing the question', async ({ page }) => {
    await card(page, 'What is this?').locator('button').nth(1).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Confirm Deletion')).toBeVisible();
    await expect(dialog.getByText(/Question: What is this\?/)).toBeVisible();
  });

  test('cancel keeps the FAQ', async ({ page }) => {
    await card(page, 'What is this?').locator('button').nth(1).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect(card(page, 'What is this?')).toBeVisible();
  });

  test('confirm deletes and shows a toast', async ({ page }) => {
    const del = page.waitForRequest(
      (r) => r.method() === 'DELETE' && /\/api\/faq\/q1$/.test(r.url()),
    );
    await card(page, 'What is this?').locator('button').nth(1).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await del;
    await expect(
      page.getByText('FAQ deleted successfully').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(card(page, 'What is this?')).toHaveCount(0);
  });
});

test.describe('AdminFAQ - states and authorization', () => {
  test('shows a spinner while loading', async ({ page }) => {
    await setup(page, {
      delay: 900,
      waitReady: false,
      gotoWait: 'domcontentloaded',
    });
    await expect(page.locator('.animate-spin').first()).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Manage FAQs', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('shows an error toast when fetch fails', async ({ page }) => {
    await setup(page, { fetchStatus: 500, waitReady: false });
    await expect(page.getByText('Failed to load FAQs').first()).toBeVisible({
      timeout: 10000,
    });
  });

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
    await setup(page, { permissions: ['blogs'], waitReady: false });
    await expect(
      page.getByText('You do not have permission to access this section.'),
    ).toBeVisible({ timeout: 10000 });
  });
});
