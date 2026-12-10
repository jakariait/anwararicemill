import { test, expect } from '@playwright/test';

const URL = '/admin/scroll-text';

const MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJzY3JvbGxfdGV4dCJdfQ.fake-signature';

function messageInput(page, n) {
  return page.getByPlaceholder(`Message ${n}`);
}
function removeBtn(page, n) {
  return messageInput(page, n).locator('..').locator('button');
}

function mockMarqueeApi({
  messages = ['Hello', 'World'],
  isActive = true,
  patchFails = false,
  delayMs = 0,
} = {}) {
  test.beforeEach(async ({ page }) => {
    let currentMessages = [...messages];
    let currentIsActive = isActive;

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
            permissions: ['scroll_text'],
          },
        },
      }),
    );

    await page.route('**/api/marquee', async (route) => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      if (route.request().method() === 'GET') {
        return route.fulfill({
          json: { messages: currentMessages, isActive: currentIsActive },
        });
      }
      if (patchFails) {
        return route.fulfill({ status: 500, json: { message: 'fail' } });
      }
      const body = JSON.parse(route.request().postData() || '{}');
      if (Array.isArray(body.messages)) currentMessages = body.messages;
      if (typeof body.isActive === 'boolean') currentIsActive = body.isActive;
      return route.fulfill({
        json: { messages: currentMessages, isActive: currentIsActive },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=Marquee Messages')).toBeVisible({
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

mockMarqueeApi();

test.describe('Marquee admin - initial rendering', () => {
  mockMarqueeApi();

  test('renders page header', async ({ page }) => {
    await expect(page.locator('text=Marquee Messages')).toBeVisible();
    await expect(
      page.locator('text=Manage scrolling announcement messages.'),
    ).toBeVisible();
  });

  test('renders message inputs with loaded values', async ({ page }) => {
    await expect(messageInput(page, 1)).toHaveValue('Hello');
    await expect(messageInput(page, 2)).toHaveValue('World');
    await expect(
      page.getByRole('button', { name: /Add Message/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Save Changes/i }),
    ).toBeVisible();
  });

  test('active checkbox is checked by default', async ({ page }) => {
    await expect(page.locator('#isActive')).toBeChecked();
    await expect(page.getByText('Active', { exact: true })).toBeVisible();
  });
});

test.describe('Marquee admin - add and remove', () => {
  mockMarqueeApi();

  test('add message shows a new input', async ({ page }) => {
    await page.getByRole('button', { name: /Add Message/i }).click();
    await expect(messageInput(page, 3)).toBeVisible();
  });

  test('remove message hides its input', async ({ page }) => {
    await removeBtn(page, 2).click();
    await expect(messageInput(page, 2)).toBeHidden();
    await expect(messageInput(page, 1)).toHaveValue('Hello');
  });

  test('remove button disabled when only one message remains', async ({
    page,
  }) => {
    await removeBtn(page, 2).click();
    await expect(removeBtn(page, 1)).toBeDisabled();
  });
});

test.describe('Marquee admin - submit', () => {
  mockMarqueeApi();

  test('submit success shows toast', async ({ page }) => {
    await messageInput(page, 1).fill('Hello Updated');
    await page.getByRole('button', { name: /Save Changes/i }).click();
    await expect(
      page.locator('text=Marquee updated successfully!'),
    ).toBeVisible({
      timeout: 10000,
    });
  });

  test('submit saving state while saving', async ({ page }) => {
    await messageInput(page, 1).fill('Hello Updated');
    await page.getByRole('button', { name: /Save Changes/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeVisible();
    await expect(
      page.locator('text=Marquee updated successfully!'),
    ).toBeVisible({
      timeout: 10000,
    });
  });

  test('toggle active and submit', async ({ page }) => {
    await page.locator('#isActive').click();
    await expect(page.locator('#isActive')).not.toBeChecked();
    await page.getByRole('button', { name: /Save Changes/i }).click();
    await expect(
      page.locator('text=Marquee updated successfully!'),
    ).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Marquee admin - submit saving state', () => {
  mockMarqueeApi({ delayMs: 400 });

  test('submit shows saving state while saving', async ({ page }) => {
    await messageInput(page, 1).fill('Hello Updated');
    await page.getByRole('button', { name: /Save Changes/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeVisible();
    await expect(
      page.locator('text=Marquee updated successfully!'),
    ).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Marquee admin - submit failure', () => {
  mockMarqueeApi({ patchFails: true });

  test('submit failure shows error toast', async ({ page }) => {
    await messageInput(page, 1).fill('Hello Updated');
    await page.getByRole('button', { name: /Save Changes/i }).click();
    await expect(page.locator('text=Failed to update marquee.')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Marquee admin - empty state', () => {
  test('always renders at least one message input', async ({ page }) => {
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
            permissions: ['scroll_text'],
          },
        },
      }),
    );
    await page.route('**/api/marquee', (route) =>
      route.fulfill({ json: { messages: undefined, isActive: true } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(messageInput(page, 1)).toBeVisible();
  });
});

test.describe('Marquee admin - authentication', () => {
  test('without token redirects to admin login', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
    await context.close();
  });

  test('with expired token redirects to admin login', async ({ browser }) => {
    const expired =
      'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJzY3JvbGxfdGV4dCJdfQ.fake';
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
