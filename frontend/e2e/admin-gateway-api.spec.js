import { expect, test } from '@playwright/test';

const URL = '/admin/gateway-api';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJia2FzaF9hcGkiLCJzdGVhZGZhc3RfYXBpIiwicGF0aGFvX2FwaSJdfQ.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJia2FzaF9hcGkiXX0.fake';

const ALL_PERMISSIONS = ['bkash_api', 'steadfast_api', 'pathao_api'];

const DEFAULT_BKASH = {
  baseUrl: 'https://tokenized.sandbox.bka.sh/v1.2.0-beta',
  appKey: 'bkash-app-key',
  appSecret: 'bkash-app-secret',
  username: '01700000000',
  password: 'bkash-pass',
  isActive: true,
};

const DEFAULT_STEADFAST = {
  baseUrl: 'https://portal.packzy.com/api/v1',
  apiKey: 'steadfast-api-key',
  secretKey: 'steadfast-secret',
  isActive: false,
};

const DEFAULT_PATHAO = {
  baseUrl: 'https://courier-api-sandbox.pathao.com',
  clientId: 'pathao-client-id',
  clientSecret: 'pathao-client-secret',
  username: 'pathao-user',
  password: 'pathao-pass',
  storeId: 'pathao-store-id',
  isActive: false,
};

const bkashCard = (page) =>
  page.locator('div.shadow-md').filter({ hasText: 'Update bKash Config' });

const steadfastCard = (page) =>
  page.locator('div.shadow-md').filter({ hasText: 'Update Steadfast Config' });

const pathaoCard = (page) =>
  page.locator('div.shadow-md').filter({ hasText: 'Update Pathao Config' });

async function setup(
  page,
  {
    permissions = ALL_PERMISSIONS,
    bkash = DEFAULT_BKASH,
    steadfast = DEFAULT_STEADFAST,
    pathao = DEFAULT_PATHAO,
    statuses = {},
    delay = 0,
    waitReady = true,
    gotoWait = 'networkidle',
  } = {},
) {
  const state = {
    bkash: { ...bkash },
    steadfast: { ...steadfast },
    pathao: { ...pathao },
  };

  await page.addInitScript((token) => {
    localStorage.setItem('token', token);
  }, MOCK_JWT);

  await page.route(/\/api\//, (route) =>
    route.fulfill({ json: { message: 'mocked' } }),
  );

  await page.route('**/api/admin/me', (route) =>
    route.fulfill({
      json: {
        admin: {
          _id: 'admin1',
          name: 'QA Admin',
          token: MOCK_JWT,
          permissions,
        },
      },
    }),
  );

  const register = (name) =>
    page.route(`**/api/${name}-config`, async (route) => {
      if (delay) await new Promise((r) => setTimeout(r, delay));
      const method = route.request().method();
      if (method === 'PATCH') {
        const body = route.request().postDataJSON() || {};
        state[name] = { ...state[name], ...body };
        return route.fulfill({
          json: {
            success: true,
            message: `${name} config updated`,
            data: state[name],
          },
        });
      }
      if (statuses[name]) {
        return route.fulfill({
          status: statuses[name],
          json: { success: false, message: `${name} down` },
        });
      }
      return route.fulfill({
        json: { success: true, message: 'ok', data: state[name] },
      });
    });

  register('bkash');
  register('steadfast');
  register('pathao');

  await page.goto(URL, { waitUntil: gotoWait });
  if (waitReady) {
    await expect(
      bkashCard(page).getByRole('heading', {
        name: 'Update bKash Config',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
  }

  return state;
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => {
    localStorage.removeItem('token');
  });
});

test.describe('GatewayApiPage - initial rendering', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('renders all three tab buttons', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'bKash', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Steadfast', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Pathao', exact: true }),
    ).toBeVisible();
  });

  test('bKash tab is active by default', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'bKash', exact: true }),
    ).toHaveClass(/border-primary/);
    await expect(
      page.getByRole('button', { name: 'Steadfast', exact: true }),
    ).not.toHaveClass(/border-primary/);
  });

  test('renders the bKash form by default', async ({ page }) => {
    await expect(
      bkashCard(page).getByRole('heading', {
        name: 'Update bKash Config',
        exact: true,
      }),
    ).toBeVisible();
    await expect(steadfastCard(page)).toHaveCount(0);
    await expect(pathaoCard(page)).toHaveCount(0);
  });

  test('renders bKash field values from the API', async ({ page }) => {
    await expect(bkashCard(page).locator('#baseUrl')).toHaveValue(
      DEFAULT_BKASH.baseUrl,
    );
    await expect(bkashCard(page).locator('#appKey')).toHaveValue(
      DEFAULT_BKASH.appKey,
    );
    await expect(bkashCard(page).locator('#appSecret')).toHaveValue(
      DEFAULT_BKASH.appSecret,
    );
    await expect(bkashCard(page).locator('#username')).toHaveValue(
      DEFAULT_BKASH.username,
    );
    await expect(bkashCard(page).locator('#password')).toHaveValue(
      DEFAULT_BKASH.password,
    );
  });

  test('renders the bKash active switch from the API', async ({ page }) => {
    await expect(bkashCard(page).getByRole('switch')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(
      bkashCard(page).getByText('Active', { exact: true }),
    ).toBeVisible();
  });

  test('renders a Save Changes button', async ({ page }) => {
    await expect(
      bkashCard(page).getByRole('button', { name: 'Save Changes' }),
    ).toBeEnabled();
  });

  test('password field is masked', async ({ page }) => {
    await expect(bkashCard(page).locator('#password')).toHaveAttribute(
      'type',
      'password',
    );
  });
});

test.describe('GatewayApiPage - tab switching', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('switching to Steadfast renders its form', async ({ page }) => {
    await page.getByRole('button', { name: 'Steadfast', exact: true }).click();
    await expect(
      steadfastCard(page).getByRole('heading', {
        name: 'Update Steadfast Config',
        exact: true,
      }),
    ).toBeVisible();
    await expect(bkashCard(page)).toHaveCount(0);
  });

  test('Steadfast base URL is read-only', async ({ page }) => {
    await page.getByRole('button', { name: 'Steadfast', exact: true }).click();
    await expect(steadfastCard(page).locator('#baseUrl')).toHaveAttribute(
      'readonly',
    );
  });

  test('Steadfast renders api key and secret key', async ({ page }) => {
    await page.getByRole('button', { name: 'Steadfast', exact: true }).click();
    await expect(steadfastCard(page).locator('#apiKey')).toHaveValue(
      DEFAULT_STEADFAST.apiKey,
    );
    await expect(steadfastCard(page).locator('#secretKey')).toHaveValue(
      DEFAULT_STEADFAST.secretKey,
    );
  });

  test('switching to Pathao renders its form', async ({ page }) => {
    await page.getByRole('button', { name: 'Pathao', exact: true }).click();
    await expect(
      pathaoCard(page).getByRole('heading', {
        name: 'Update Pathao Config',
        exact: true,
      }),
    ).toBeVisible();
    await expect(bkashCard(page)).toHaveCount(0);
  });

  test('Pathao renders all of its fields', async ({ page }) => {
    await page.getByRole('button', { name: 'Pathao', exact: true }).click();
    await expect(pathaoCard(page).locator('#clientId')).toHaveValue(
      DEFAULT_PATHAO.clientId,
    );
    await expect(pathaoCard(page).locator('#clientSecret')).toHaveValue(
      DEFAULT_PATHAO.clientSecret,
    );
    await expect(pathaoCard(page).locator('#storeId')).toHaveValue(
      DEFAULT_PATHAO.storeId,
    );
  });

  test('switching back to bKash restores its form', async ({ page }) => {
    await page.getByRole('button', { name: 'Pathao', exact: true }).click();
    await expect(pathaoCard(page)).toBeVisible();
    await page.getByRole('button', { name: 'bKash', exact: true }).click();
    await expect(bkashCard(page)).toBeVisible();
    await expect(pathaoCard(page)).toHaveCount(0);
  });

  test('switching tabs marks the active tab', async ({ page }) => {
    await page.getByRole('button', { name: 'Pathao', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Pathao', exact: true }),
    ).toHaveClass(/border-primary/);
    await expect(
      page.getByRole('button', { name: 'bKash', exact: true }),
    ).not.toHaveClass(/border-primary/);
  });

  test('switching to a tab triggers its config fetch', async ({ page }) => {
    const started = page.waitForRequest(
      (r) => /\/api\/steadfast-config$/.test(r.url()) && r.method() === 'GET',
    );
    await page.getByRole('button', { name: 'Steadfast', exact: true }).click();
    await started;
  });
});

test.describe('GatewayApiPage - bKash save', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('saving sends a PATCH with the form payload', async ({ page }) => {
    const patch = page.waitForRequest(
      (r) => r.method() === 'PATCH' && /\/api\/bkash-config$/.test(r.url()),
    );
    await bkashCard(page).locator('#appKey').fill('new-key');
    await bkashCard(page).getByRole('switch').click();
    await bkashCard(page).getByRole('button', { name: 'Save Changes' }).click();
    const req = await patch;
    const body = req.postDataJSON();
    expect(body.appKey).toBe('new-key');
    expect(body.isActive).toBe(false);
    expect(body.baseUrl).toBe(DEFAULT_BKASH.baseUrl);
  });

  test('successful save shows a success toast', async ({ page }) => {
    await bkashCard(page).getByRole('button', { name: 'Save Changes' }).click();
    await expect(
      page.getByText('bKash config updated successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('save failure shows the generic error toast', async ({ page }) => {
    await page.route('**/api/bkash-config', (route) => {
      if (route.request().method() === 'PATCH') {
        return route.fulfill({ status: 500, json: { success: false } });
      }
      return route.fulfill({ json: { success: true, data: DEFAULT_BKASH } });
    });
    await bkashCard(page).getByRole('button', { name: 'Save Changes' }).click();
    await expect(
      page.getByText('Failed to update config. Please try again.').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('save button shows Saving state and is disabled during the request', async ({
    page,
  }) => {
    await page.route('**/api/bkash-config', async (route) => {
      if (route.request().method() === 'PATCH') {
        await new Promise((r) => setTimeout(r, 800));
        return route.fulfill({ json: { success: true, data: DEFAULT_BKASH } });
      }
      return route.fulfill({ json: { success: true, data: DEFAULT_BKASH } });
    });
    await bkashCard(page).getByRole('button', { name: 'Save Changes' }).click();
    await expect(
      bkashCard(page).getByRole('button', { name: /Saving/ }),
    ).toBeDisabled();
    await expect(
      bkashCard(page).getByRole('button', { name: 'Save Changes' }),
    ).toBeEnabled({ timeout: 10000 });
  });

  test('submitting with a missing required field does not send a request', async ({
    page,
  }) => {
    let patched = false;
    page.on('request', (r) => {
      if (r.method() === 'PATCH' && /\/api\/bkash-config$/.test(r.url())) {
        patched = true;
      }
    });
    await bkashCard(page).locator('#baseUrl').fill('');
    await bkashCard(page).getByRole('button', { name: 'Save Changes' }).click();
    await expect(
      page.getByText('bKash config updated successfully!'),
    ).toHaveCount(0);
    expect(patched).toBe(false);
  });
});

test.describe('GatewayApiPage - Steadfast save', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
    await page.getByRole('button', { name: 'Steadfast', exact: true }).click();
    await expect(steadfastCard(page)).toBeVisible();
  });

  test('saving sends a PATCH with the Steadfast payload', async ({ page }) => {
    const patch = page.waitForRequest(
      (r) => r.method() === 'PATCH' && /\/api\/steadfast-config$/.test(r.url()),
    );
    await steadfastCard(page).locator('#apiKey').fill('new-api-key');
    await steadfastCard(page)
      .getByRole('button', { name: 'Save Changes' })
      .click();
    const body = (await patch).postDataJSON();
    expect(body.apiKey).toBe('new-api-key');
    expect(body.secretKey).toBe(DEFAULT_STEADFAST.secretKey);
    expect(body.isActive).toBe(false);
  });

  test('successful save shows a Steadfast success toast', async ({ page }) => {
    await steadfastCard(page)
      .getByRole('button', { name: 'Save Changes' })
      .click();
    await expect(
      page.getByText('Steadfast config updated successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('save failure shows the generic error toast', async ({ page }) => {
    await page.route('**/api/steadfast-config', (route) => {
      if (route.request().method() === 'PATCH') {
        return route.fulfill({ status: 500, json: { success: false } });
      }
      return route.fulfill({
        json: { success: true, data: DEFAULT_STEADFAST },
      });
    });
    await steadfastCard(page)
      .getByRole('button', { name: 'Save Changes' })
      .click();
    await expect(
      page.getByText('Failed to update config. Please try again.').first(),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('GatewayApiPage - Pathao save', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
    await page.getByRole('button', { name: 'Pathao', exact: true }).click();
    await expect(pathaoCard(page)).toBeVisible();
  });

  test('saving sends a PATCH with the Pathao payload', async ({ page }) => {
    const patch = page.waitForRequest(
      (r) => r.method() === 'PATCH' && /\/api\/pathao-config$/.test(r.url()),
    );
    await pathaoCard(page).locator('#clientId').fill('new-client-id');
    await pathaoCard(page)
      .getByRole('button', { name: 'Save Changes' })
      .click();
    const body = (await patch).postDataJSON();
    expect(body.clientId).toBe('new-client-id');
    expect(body.storeId).toBe(DEFAULT_PATHAO.storeId);
    expect(body.isActive).toBe(false);
  });

  test('successful save shows a Pathao success toast', async ({ page }) => {
    await pathaoCard(page)
      .getByRole('button', { name: 'Save Changes' })
      .click();
    await expect(
      page.getByText('Pathao config updated successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('save failure shows the generic error toast', async ({ page }) => {
    await page.route('**/api/pathao-config', (route) => {
      if (route.request().method() === 'PATCH') {
        return route.fulfill({ status: 500, json: { success: false } });
      }
      return route.fulfill({ json: { success: true, data: DEFAULT_PATHAO } });
    });
    await pathaoCard(page)
      .getByRole('button', { name: 'Save Changes' })
      .click();
    await expect(
      page.getByText('Failed to update config. Please try again.').first(),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('GatewayApiPage - loading and fetch errors', () => {
  test('shows a loading spinner while the bKash config fetches', async ({
    page,
  }) => {
    await setup(page, {
      delay: 900,
      waitReady: false,
      gotoWait: 'domcontentloaded',
    });
    await expect(page.locator('.animate-spin').first()).toBeVisible();
    await expect(
      bkashCard(page).getByRole('heading', {
        name: 'Update bKash Config',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('renders empty defaults when the bKash fetch fails', async ({
    page,
  }) => {
    await setup(page, { statuses: { bkash: 500 } });
    await expect(
      bkashCard(page).getByRole('heading', {
        name: 'Update bKash Config',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
    await expect(bkashCard(page).locator('#baseUrl')).toHaveValue('');
    await expect(bkashCard(page).getByRole('switch')).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  test('renders empty defaults when the Steadfast fetch fails', async ({
    page,
  }) => {
    await setup(page, { statuses: { steadfast: 500 } });
    await page.getByRole('button', { name: 'Steadfast', exact: true }).click();
    await expect(steadfastCard(page)).toBeVisible({ timeout: 10000 });
    await expect(steadfastCard(page).locator('#apiKey')).toHaveValue('');
  });
});

test.describe('GatewayApiPage - authorization', () => {
  test('without token redirects to admin login', async ({ page }) => {
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
  });

  test('with expired token redirects to admin login', async ({ page }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      EXPIRED_JWT,
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/.*\/admin\/login/);
  });

  test('tab buttons render even without any api permission', async ({
    page,
  }) => {
    await setup(page, { permissions: ['category'], waitReady: false });
    await expect(
      page.getByRole('button', { name: 'bKash', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Steadfast', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Pathao', exact: true }),
    ).toBeVisible();
  });

  test('content is gated per-tab permission', async ({ page }) => {
    await setup(page, { permissions: ['bkash_api'], waitReady: false });
    await expect(
      page.getByText('You do not have permission to access this section.'),
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'Steadfast', exact: true }).click();
    await expect(
      page.getByText('You do not have permission to access this section.'),
    ).toBeVisible({ timeout: 10000 });
    await expect(steadfastCard(page)).toHaveCount(0);
  });

  test('default tab shows permission message when bKash permission is missing', async ({
    page,
  }) => {
    await setup(page, { permissions: ['steadfast_api'], waitReady: false });
    await expect(
      page.getByText('You do not have permission to access this section.'),
    ).toBeVisible({ timeout: 10000 });
    await expect(bkashCard(page)).toHaveCount(0);
  });
});

test.describe('GatewayApiPage - edge cases', () => {
  test('special characters in field values are preserved', async ({ page }) => {
    await setup(page, {
      bkash: { ...DEFAULT_BKASH, appKey: 'a&b<c>#@!' },
    });
    await expect(bkashCard(page).locator('#appKey')).toHaveValue('a&b<c>#@!');
  });

  test('long field values are rendered', async ({ page }) => {
    const longValue = 'x'.repeat(300);
    await setup(page, { bkash: { ...DEFAULT_BKASH, appSecret: longValue } });
    await expect(bkashCard(page).locator('#appSecret')).toHaveValue(longValue);
  });

  test('inactive bKash config renders the switch off', async ({ page }) => {
    await setup(page, { bkash: { ...DEFAULT_BKASH, isActive: false } });
    await expect(bkashCard(page).getByRole('switch')).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  test('rapid tab switches keep a single form mounted', async ({ page }) => {
    await setup(page);
    await page.getByRole('button', { name: 'Steadfast', exact: true }).click();
    await page.getByRole('button', { name: 'Pathao', exact: true }).click();
    await page.getByRole('button', { name: 'bKash', exact: true }).click();
    await expect(page.locator('div.shadow-md')).toHaveCount(1);
    await expect(bkashCard(page)).toBeVisible();
  });
});
