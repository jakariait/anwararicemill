import { test, expect } from '@playwright/test';

const URL = '/admin/spam-order-protection';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJzcGFtLW9yZGVyLXByb3RlY3Rpb24iXX0.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJzcGFtLW9yZGVyLXByb3RlY3Rpb24iXX0.fake';

const DEFAULT_SETTINGS = {
  enabled: true,
  phoneEnabled: true,
  ipEnabled: true,
  cooldownDuration: 60,
  maxOrdersPerPhone: 1,
  maxOrdersPerIp: 1,
};

const DEFAULT_BLOCKLIST = { enabled: false, phones: [] };

const spamCard = (page) =>
  page.locator('div.shadow-md').filter({ hasText: 'Spam Order Protection' });

const blockCard = (page) =>
  page.locator('div.shadow-md').filter({ hasText: 'Mobile Number Blocklist' });

async function setup(
  page,
  {
    settings = DEFAULT_SETTINGS,
    blocklist = DEFAULT_BLOCKLIST,
    permissions = ['spam-order-protection'],
    settingsStatus = 200,
    blocklistStatus = 200,
    delay = 0,
    waitReady = true,
    gotoWait = 'networkidle',
  } = {},
) {
  let currentSettings = { ...settings };
  let currentBlocklist = {
    enabled: blocklist.enabled,
    phones: [...(blocklist.phones || [])],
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

  await page.route('**/api/order-spam-protection', async (route) => {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON() || {};
      currentSettings = { ...currentSettings, ...body };
      return route.fulfill({
        json: {
          success: true,
          message: 'Order spam protection settings updated successfully.',
          data: currentSettings,
        },
      });
    }
    if (settingsStatus !== 200) {
      return route.fulfill({
        status: settingsStatus,
        json: { success: false, message: 'settings down' },
      });
    }
    return route.fulfill({
      json: {
        success: true,
        message: 'ok',
        data: currentSettings,
      },
    });
  });

  await page.route('**/api/mobile-blocklist**', async (route) => {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    const req = route.request();
    const method = req.method();
    const path = new globalThis.URL(req.url()).pathname;

    if (method === 'GET' && /\/mobile-blocklist$/.test(path)) {
      if (blocklistStatus !== 200) {
        return route.fulfill({
          status: blocklistStatus,
          json: { success: false, message: 'blocklist down' },
        });
      }
      return route.fulfill({
        json: { success: true, message: 'ok', data: currentBlocklist },
      });
    }

    if (method === 'PATCH' && /\/toggle$/.test(path)) {
      const body = req.postDataJSON() || {};
      currentBlocklist.enabled = body.enabled;
      return route.fulfill({
        json: {
          success: true,
          message: `Mobile blocklist ${body.enabled ? 'enabled' : 'disabled'} successfully.`,
          data: { enabled: body.enabled },
        },
      });
    }

    if (method === 'POST' && /\/phones$/.test(path)) {
      const body = req.postDataJSON() || {};
      if (!currentBlocklist.phones.includes(body.phone)) {
        currentBlocklist.phones.push(body.phone);
      }
      return route.fulfill({
        status: 201,
        json: {
          success: true,
          message: 'Mobile number added to blocklist successfully.',
        },
      });
    }

    if (method === 'DELETE' && /\/phones\//.test(path)) {
      const phone = decodeURIComponent(path.split('/phones/')[1]);
      currentBlocklist.phones = currentBlocklist.phones.filter(
        (p) => p !== phone,
      );
      return route.fulfill({
        json: {
          success: true,
          message: 'Mobile number removed from blocklist successfully.',
        },
      });
    }

    return route.fulfill({ json: { message: 'mocked' } });
  });

  await page.goto(URL, { waitUntil: gotoWait });
  if (waitReady) {
    await expect(
      spamCard(page).getByRole('heading', {
        name: 'Spam Order Protection',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      blockCard(page).getByRole('heading', {
        name: 'Mobile Number Blocklist',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
  }

  return {
    getSettings: () => currentSettings,
    getBlocklist: () => currentBlocklist,
  };
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => {
    localStorage.removeItem('token');
  });
});

test.describe('SpamOrderProtectionPage - initial rendering', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('renders both section headings', async ({ page }) => {
    await expect(
      spamCard(page).getByRole('heading', {
        name: 'Spam Order Protection',
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      blockCard(page).getByRole('heading', {
        name: 'Mobile Number Blocklist',
        exact: true,
      }),
    ).toBeVisible();
  });

  test('renders spam master switch enabled from settings', async ({ page }) => {
    await expect(spamCard(page).getByRole('switch').nth(0)).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('renders phone and ip cooldown switches enabled', async ({ page }) => {
    await expect(spamCard(page).getByRole('switch').nth(1)).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(spamCard(page).getByRole('switch').nth(2)).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('renders numeric inputs with settings values', async ({ page }) => {
    await expect(spamCard(page).locator('#maxOrdersPerPhone')).toHaveValue('1');
    await expect(spamCard(page).locator('#maxOrdersPerIp')).toHaveValue('1');
    await expect(spamCard(page).locator('#cooldownDuration')).toHaveValue('60');
  });

  test('renders descriptive labels', async ({ page }) => {
    await expect(
      spamCard(page).getByText('Enable Spam Protection'),
    ).toBeVisible();
    await expect(
      spamCard(page).getByText('Mobile Number Cooldown'),
    ).toBeVisible();
    await expect(spamCard(page).getByText('IP Cooldown')).toBeVisible();
    await expect(spamCard(page).getByText('Cooldown duration')).toBeVisible();
  });

  test('renders Save Changes button', async ({ page }) => {
    await expect(
      spamCard(page).getByRole('button', { name: 'Save Changes' }),
    ).toBeEnabled();
  });

  test('renders blocklist master switch disabled by default', async ({
    page,
  }) => {
    await expect(blockCard(page).getByRole('switch')).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  test('renders the add-phone input and disabled Add button when empty', async ({
    page,
  }) => {
    await expect(
      blockCard(page).getByPlaceholder('e.g. 8801XXXXXXXXX'),
    ).toBeVisible();
    await expect(
      blockCard(page).getByRole('button', { name: 'Add', exact: true }),
    ).toBeDisabled();
  });

  test('shows empty blocklist message when there are no phones', async ({
    page,
  }) => {
    await expect(
      blockCard(page).getByText('No blocked mobile numbers.'),
    ).toBeVisible();
  });
});

test.describe('SpamOrderProtectionPage - loading and fetch errors', () => {
  test('shows loading spinners while settings fetch', async ({ page }) => {
    await setup(page, {
      delay: 900,
      waitReady: false,
      gotoWait: 'domcontentloaded',
    });
    await expect(page.locator('.animate-spin').first()).toBeVisible();
    await expect(
      spamCard(page).getByRole('heading', {
        name: 'Spam Order Protection',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('renders defaults when settings fetch fails', async ({ page }) => {
    await setup(page, { settingsStatus: 500 });
    await expect(spamCard(page).locator('#cooldownDuration')).toHaveValue('60');
    await expect(spamCard(page).getByRole('switch').nth(0)).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('renders empty blocklist when blocklist fetch fails', async ({
    page,
  }) => {
    await setup(page, { blocklistStatus: 500 });
    await expect(
      blockCard(page).getByText('No blocked mobile numbers.'),
    ).toBeVisible();
    await expect(blockCard(page).getByRole('switch')).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });
});

test.describe('SpamOrderProtectionPage - spam toggles', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('toggling the master switch updates its state', async ({ page }) => {
    const master = spamCard(page).getByRole('switch').nth(0);
    await master.click();
    await expect(master).toHaveAttribute('aria-checked', 'false');
  });

  test('disabling phone cooldown disables the max-orders input', async ({
    page,
  }) => {
    await spamCard(page).getByRole('switch').nth(1).click();
    await expect(spamCard(page).locator('#maxOrdersPerPhone')).toBeDisabled();
  });

  test('disabling ip cooldown disables the max-orders input', async ({
    page,
  }) => {
    await spamCard(page).getByRole('switch').nth(2).click();
    await expect(spamCard(page).locator('#maxOrdersPerIp')).toBeDisabled();
  });

  test('re-enabling phone cooldown re-enables the input', async ({ page }) => {
    await spamCard(page).getByRole('switch').nth(1).click();
    await expect(spamCard(page).locator('#maxOrdersPerPhone')).toBeDisabled();
    await spamCard(page).getByRole('switch').nth(1).click();
    await expect(spamCard(page).locator('#maxOrdersPerPhone')).toBeEnabled();
  });
});

test.describe('SpamOrderProtectionPage - save settings', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('saving sends a PATCH with numeric coercion', async ({ page }) => {
    const patch = page.waitForRequest(
      (r) =>
        r.method() === 'PATCH' && /\/api\/order-spam-protection$/.test(r.url()),
    );
    await spamCard(page).locator('#cooldownDuration').fill('30');
    await spamCard(page).locator('#maxOrdersPerPhone').fill('5');
    await spamCard(page).locator('#maxOrdersPerIp').fill('2');
    await spamCard(page).getByRole('switch').nth(0).click();
    await spamCard(page).getByRole('button', { name: 'Save Changes' }).click();
    const req = await patch;
    const body = req.postDataJSON();
    expect(body).toEqual({
      enabled: false,
      phoneEnabled: true,
      ipEnabled: true,
      cooldownDuration: 30,
      maxOrdersPerPhone: 5,
      maxOrdersPerIp: 2,
    });
    expect(typeof body.cooldownDuration).toBe('number');
  });

  test('successful save shows a success toast', async ({ page }) => {
    await spamCard(page).getByRole('button', { name: 'Save Changes' }).click();
    await expect(
      page
        .getByText('Order spam protection settings updated successfully!')
        .first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('save failure shows the server error message', async ({ page }) => {
    await page.route('**/api/order-spam-protection', (route) => {
      if (route.request().method() === 'PATCH') {
        return route.fulfill({
          status: 400,
          json: { success: false, message: 'Invalid cooldownDuration.' },
        });
      }
      return route.fulfill({
        json: { success: true, data: DEFAULT_SETTINGS },
      });
    });
    await spamCard(page).getByRole('button', { name: 'Save Changes' }).click();
    await expect(
      page.getByText('Invalid cooldownDuration.').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('save failure without server message shows the default toast', async ({
    page,
  }) => {
    await page.route('**/api/order-spam-protection', (route) => {
      if (route.request().method() === 'PATCH') {
        return route.fulfill({ status: 500, json: { success: false } });
      }
      return route.fulfill({ json: { success: true, data: DEFAULT_SETTINGS } });
    });
    await spamCard(page).getByRole('button', { name: 'Save Changes' }).click();
    await expect(
      page
        .getByText(
          'Failed to update spam protection settings. Please try again.',
        )
        .first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('save button shows Saving state and is disabled during the request', async ({
    page,
  }) => {
    await page.route('**/api/order-spam-protection', async (route) => {
      if (route.request().method() === 'PATCH') {
        await new Promise((r) => setTimeout(r, 800));
        return route.fulfill({
          json: { success: true, data: DEFAULT_SETTINGS },
        });
      }
      return route.fulfill({ json: { success: true, data: DEFAULT_SETTINGS } });
    });
    await spamCard(page).getByRole('button', { name: 'Save Changes' }).click();
    const saving = spamCard(page).getByRole('button', { name: /Saving/ });
    await expect(saving).toBeDisabled();
    await expect(
      spamCard(page).getByRole('button', { name: 'Save Changes' }),
    ).toBeEnabled({ timeout: 10000 });
  });
});

test.describe('SpamOrderProtectionPage - blocklist toggle', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('enabling the blocklist sends a PATCH and shows a toast', async ({
    page,
  }) => {
    const patch = page.waitForRequest(
      (r) =>
        r.method() === 'PATCH' && /\/mobile-blocklist\/toggle$/.test(r.url()),
    );
    await blockCard(page).getByRole('switch').click();
    const req = await patch;
    expect(req.postDataJSON()).toEqual({ enabled: true });
    await expect(
      page.getByText('Mobile number blocklist enabled successfully.').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(blockCard(page).getByRole('switch')).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('disabling the blocklist shows a disabled toast', async ({ page }) => {
    await page.route('**/api/mobile-blocklist**', (route) => {
      const method = route.request().method();
      const path = new globalThis.URL(route.request().url()).pathname;
      if (method === 'GET' && /\/mobile-blocklist$/.test(path)) {
        return route.fulfill({
          json: { success: true, data: { enabled: true, phones: [] } },
        });
      }
      if (method === 'PATCH' && /\/toggle$/.test(path)) {
        return route.fulfill({
          json: {
            success: true,
            message: 'Mobile blocklist disabled successfully.',
            data: { enabled: false },
          },
        });
      }
      return route.fulfill({ json: { message: 'mocked' } });
    });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(
      blockCard(page).getByRole('heading', {
        name: 'Mobile Number Blocklist',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
    await blockCard(page).getByRole('switch').click();
    await expect(
      page.getByText('Mobile number blocklist disabled successfully.').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('toggle failure shows an error toast and keeps the switch unchanged', async ({
    page,
  }) => {
    await page.route('**/api/mobile-blocklist**', (route) => {
      const method = route.request().method();
      if (method === 'PATCH') {
        return route.fulfill({
          status: 500,
          json: { success: false, message: 'toggle boom' },
        });
      }
      return route.fulfill({
        json: { success: true, data: { enabled: false, phones: [] } },
      });
    });
    await blockCard(page).getByRole('switch').click();
    await expect(page.getByText('toggle boom').first()).toBeVisible({
      timeout: 10000,
    });
    await expect(blockCard(page).getByRole('switch')).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  test('toggle failure without server message shows the default toast', async ({
    page,
  }) => {
    await page.route('**/api/mobile-blocklist**', (route) => {
      if (route.request().method() === 'PATCH') {
        return route.fulfill({ status: 500, json: { success: false } });
      }
      return route.fulfill({
        json: { success: true, data: { enabled: false, phones: [] } },
      });
    });
    await blockCard(page).getByRole('switch').click();
    await expect(
      page.getByText('Failed to update mobile blocklist status.').first(),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('SpamOrderProtectionPage - blocklist add phone', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('Add button becomes enabled when a phone is entered', async ({
    page,
  }) => {
    const input = blockCard(page).getByPlaceholder('e.g. 8801XXXXXXXXX');
    await input.fill('8801700000000');
    await expect(
      blockCard(page).getByRole('button', { name: 'Add', exact: true }),
    ).toBeEnabled();
  });

  test('adding a phone posts the trimmed value and shows a toast', async ({
    page,
  }) => {
    const post = page.waitForRequest(
      (r) =>
        r.method() === 'POST' && /\/mobile-blocklist\/phones$/.test(r.url()),
    );
    await blockCard(page)
      .getByPlaceholder('e.g. 8801XXXXXXXXX')
      .fill('  8801700000000  ');
    await blockCard(page)
      .getByRole('button', { name: 'Add', exact: true })
      .click();
    const req = await post;
    expect(req.postDataJSON().phone).toBe('8801700000000');
    await expect(
      page.getByText('Mobile number 8801700000000 added to blocklist.').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      blockCard(page).getByPlaceholder('e.g. 8801XXXXXXXXX'),
    ).toHaveValue('');
    await expect(
      blockCard(page).getByText('8801700000000', { exact: true }),
    ).toBeVisible();
  });

  test('add failure shows an error toast and does not add the phone', async ({
    page,
  }) => {
    await page.route('**/api/mobile-blocklist**', (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({
          status: 409,
          json: { success: false, message: 'Phone already blocked.' },
        });
      }
      return route.fulfill({
        json: { success: true, data: { enabled: false, phones: [] } },
      });
    });
    await blockCard(page)
      .getByPlaceholder('e.g. 8801XXXXXXXXX')
      .fill('8801700000000');
    await blockCard(page)
      .getByRole('button', { name: 'Add', exact: true })
      .click();
    await expect(page.getByText('Phone already blocked.').first()).toBeVisible({
      timeout: 10000,
    });
    await expect(
      blockCard(page).getByText('8801700000000', { exact: true }),
    ).toHaveCount(0);
  });

  test('add failure without server message shows the default toast', async ({
    page,
  }) => {
    await page.route('**/api/mobile-blocklist**', (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, json: { success: false } });
      }
      return route.fulfill({
        json: { success: true, data: { enabled: false, phones: [] } },
      });
    });
    await blockCard(page)
      .getByPlaceholder('e.g. 8801XXXXXXXXX')
      .fill('8801700000000');
    await blockCard(page)
      .getByRole('button', { name: 'Add', exact: true })
      .click();
    await expect(
      page.getByText('Failed to add mobile number to blocklist.').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('input and Add are disabled while adding', async ({ page }) => {
    await page.route('**/api/mobile-blocklist**', async (route) => {
      if (route.request().method() === 'POST') {
        await new Promise((r) => setTimeout(r, 800));
        return route.fulfill({ status: 201, json: { success: true } });
      }
      return route.fulfill({
        json: { success: true, data: { enabled: false, phones: [] } },
      });
    });
    await blockCard(page)
      .getByPlaceholder('e.g. 8801XXXXXXXXX')
      .fill('8801700000000');
    await blockCard(page)
      .getByRole('button', { name: 'Add', exact: true })
      .click();
    await expect(
      blockCard(page).getByPlaceholder('e.g. 8801XXXXXXXXX'),
    ).toBeDisabled();
    await expect(
      blockCard(page).getByRole('button', { name: 'Add', exact: true }),
    ).toBeDisabled();
  });
});

test.describe('SpamOrderProtectionPage - blocklist remove phone', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page, {
      blocklist: { enabled: true, phones: ['8801700000000', '8801800000000'] },
    });
  });

  test('renders each blocked phone with a remove button', async ({ page }) => {
    await expect(
      blockCard(page).getByText('8801700000000', { exact: true }),
    ).toBeVisible();
    await expect(
      blockCard(page).getByText('8801800000000', { exact: true }),
    ).toBeVisible();
    await expect(
      blockCard(page).getByRole('button', {
        name: 'Remove 8801700000000 from blocklist',
      }),
    ).toBeVisible();
  });

  test('removing a phone sends a DELETE and shows a toast', async ({
    page,
  }) => {
    const del = page.waitForRequest(
      (r) =>
        r.method() === 'DELETE' &&
        /\/mobile-blocklist\/phones\/8801700000000$/.test(r.url()),
    );
    await blockCard(page)
      .getByRole('button', { name: 'Remove 8801700000000 from blocklist' })
      .click();
    await del;
    await expect(
      page
        .getByText('Mobile number 8801700000000 removed from blocklist.')
        .first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      blockCard(page).getByText('8801700000000', { exact: true }),
    ).toHaveCount(0);
    await expect(
      blockCard(page).getByText('8801800000000', { exact: true }),
    ).toBeVisible();
  });

  test('remove failure shows an error toast and keeps the phone', async ({
    page,
  }) => {
    await page.route('**/api/mobile-blocklist**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({
          status: 500,
          json: { success: false, message: 'remove boom' },
        });
      }
      return route.fulfill({
        json: {
          success: true,
          data: { enabled: true, phones: ['8801700000000', '8801800000000'] },
        },
      });
    });
    await blockCard(page)
      .getByRole('button', { name: 'Remove 8801700000000 from blocklist' })
      .click();
    await expect(page.getByText('remove boom').first()).toBeVisible({
      timeout: 10000,
    });
    await expect(
      blockCard(page).getByText('8801700000000', { exact: true }),
    ).toBeVisible();
  });

  test('remove button is disabled while removing', async ({ page }) => {
    await page.route('**/api/mobile-blocklist**', async (route) => {
      if (route.request().method() === 'DELETE') {
        await new Promise((r) => setTimeout(r, 800));
        return route.fulfill({ json: { success: true } });
      }
      return route.fulfill({
        json: {
          success: true,
          data: { enabled: true, phones: ['8801700000000', '8801800000000'] },
        },
      });
    });
    const btn = blockCard(page).getByRole('button', {
      name: 'Remove 8801700000000 from blocklist',
    });
    await btn.click();
    await expect(btn).toBeDisabled();
  });
});

test.describe('SpamOrderProtectionPage - settings edge cases', () => {
  test('phone cooldown disabled in settings disables the input on load', async ({
    page,
  }) => {
    await setup(page, {
      settings: { ...DEFAULT_SETTINGS, phoneEnabled: false },
    });
    await expect(spamCard(page).locator('#maxOrdersPerPhone')).toBeDisabled();
  });

  test('ip cooldown disabled in settings disables the input on load', async ({
    page,
  }) => {
    await setup(page, {
      settings: { ...DEFAULT_SETTINGS, ipEnabled: false },
    });
    await expect(spamCard(page).locator('#maxOrdersPerIp')).toBeDisabled();
  });

  test('zero values are rendered', async ({ page }) => {
    await setup(page, {
      settings: {
        ...DEFAULT_SETTINGS,
        cooldownDuration: 0,
        maxOrdersPerPhone: 0,
        maxOrdersPerIp: 0,
      },
    });
    await expect(spamCard(page).locator('#cooldownDuration')).toHaveValue('0');
    await expect(spamCard(page).locator('#maxOrdersPerPhone')).toHaveValue('0');
    await expect(spamCard(page).locator('#maxOrdersPerIp')).toHaveValue('0');
  });

  test('blocklist renders a long list of phones', async ({ page }) => {
    const phones = Array.from(
      { length: 12 },
      (_, i) => `88017${String(i).padStart(8, '0')}`,
    );
    await setup(page, { blocklist: { enabled: true, phones } });
    for (const phone of phones) {
      await expect(
        blockCard(page).getByText(phone, { exact: true }),
      ).toBeVisible();
    }
  });
});

test.describe('SpamOrderProtectionPage - authorization', () => {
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

  test('without spam-order-protection permission shows permission message', async ({
    page,
  }) => {
    await setup(page, { permissions: ['category'], waitReady: false });
    await expect(
      page.getByText('You do not have permission to access this section.'),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      spamCard(page).getByRole('heading', {
        name: 'Spam Order Protection',
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      blockCard(page).getByRole('heading', {
        name: 'Mobile Number Blocklist',
        exact: true,
      }),
    ).toHaveCount(0);
  });
});
