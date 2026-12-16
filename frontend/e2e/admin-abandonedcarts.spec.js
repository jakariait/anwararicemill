import { expect, test } from '@playwright/test';

const URL = '/admin/incomplete-order';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ2aWV3X29yZGVycyJdfQ.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJ2aWV3X29yZGVycyJdfQ.fake';

const FULL_PERMISSIONS = [
  'incomplete_orders',
  'edit_incomplete_orders',
  'delete_incomplete_orders',
];

const makeCart = (over = {}) => ({
  _id: over._id || 'c1',
  fullName: over.fullName ?? 'Alice',
  number: over.number ?? '01700000000',
  email: over.email ?? 'alice@example.com',
  address: over.address ?? 'Dhaka',
  status: over.status === undefined ? 'abandoned' : over.status,
  totalAmount: over.totalAmount === undefined ? 1000 : over.totalAmount,
  createdAt: over.createdAt || '2026-01-05T10:00:00.000Z',
  cartItems:
    over.cartItems === undefined
      ? [
          {
            _id: 'ci1',
            productId: 'p1',
            variantId: null,
            quantity: 2,
            price: 500,
            product: {
              _id: 'p1',
              name: 'Widget',
              category: 'Cat',
              thumbnailImage: 'w.jpg',
            },
            variant: null,
          },
        ]
      : over.cartItems,
  ...over,
});

const DEFAULT_CARTS = [
  makeCart({ _id: 'c1', fullName: 'Alice', status: 'abandoned' }),
  makeCart({
    _id: 'c2',
    fullName: 'Bob',
    number: '01800000000',
    email: 'bob@example.com',
    status: 'converted',
    totalAmount: 2000,
    createdAt: '2026-02-06T11:00:00.000Z',
    cartItems: [
      {
        _id: 'ci2',
        productId: 'p2',
        variantId: null,
        quantity: 1,
        price: 2000,
        product: {
          _id: 'p2',
          name: 'Gadget',
          category: 'Cat2',
          thumbnailImage: null,
        },
        variant: null,
      },
    ],
  }),
  makeCart({
    _id: 'c3',
    fullName: 'Carol',
    number: '01900000000',
    email: 'carol@example.com',
    status: undefined,
    totalAmount: null,
    createdAt: '2026-03-07T12:00:00.000Z',
    cartItems: [],
  }),
];

const DEFAULT_STATS = {
  totalCount: 3,
  abandonedCount: 2,
  convertedCount: 1,
  ratio: 33.3,
};

const DEFAULT_SHIPPING = [
  { _id: 's1', name: 'Home Delivery', value: 60 },
  { _id: 's2', name: 'Express', value: 120 },
];

const cartCards = (page) =>
  page
    .locator('div.shadow-md')
    .filter({ has: page.locator('button[role="checkbox"]') });

const card = (page, name) => cartCards(page).filter({ hasText: name });

const STAT_CLASS = {
  'Total Carts': 'border-l-blue-500',
  Abandoned: 'border-l-amber-500',
  Converted: 'border-l-green-500',
  'Conversion Ratio': 'border-l-purple-500',
};

const statCard = (page, label) =>
  page.locator(`div.shadow-md.${STAT_CLASS[label]}`);

async function setup(
  page,
  {
    carts = DEFAULT_CARTS,
    stats = DEFAULT_STATS,
    shipping = DEFAULT_SHIPPING,
    permissions = FULL_PERMISSIONS,
    waitHeading = true,
  } = {},
) {
  {
    let currentCarts = carts.map((c) => ({ ...c }));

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

    await page.route('**/api/getAllShipping', (route) =>
      route.fulfill({ json: { success: true, data: shipping } }),
    );

    await page.route('**/api/courier-check', (route) =>
      route.fulfill({
        json: {
          status: 'success',
          courierData: {
            summary: {
              total_parcel: 5,
              success_parcel: 4,
              cancelled_parcel: 1,
              success_ratio: 80,
            },
          },
        },
      }),
    );

    await page.route('**/api/abandoned-cart**', (route) => {
      const req = route.request();
      const method = req.method();
      const url = new globalThis.URL(req.url());
      const path = url.pathname;

      if (method === 'GET' && path.endsWith('/stats')) {
        return route.fulfill({ json: { success: true, data: stats } });
      }

      if (method === 'GET' && /\/abandoned-cart$/.test(path)) {
        const status = url.searchParams.get('status') || 'all';
        const search = url.searchParams.get('search') || '';
        const sort = url.searchParams.get('sort') || 'desc';
        const limit = parseInt(url.searchParams.get('limit') || '10', 10) || 10;
        const pageNum = parseInt(url.searchParams.get('page') || '1', 10) || 1;

        let list = currentCarts.slice();
        if (status === 'abandoned') {
          list = list.filter((c) => c.status !== 'converted');
        } else if (status === 'converted') {
          list = list.filter((c) => c.status === 'converted');
        }
        if (search) {
          list = list.filter((c) => String(c.number || '').includes(search));
        }
        list.sort((a, b) =>
          sort === 'asc'
            ? new Date(a.createdAt) - new Date(b.createdAt)
            : new Date(b.createdAt) - new Date(a.createdAt),
        );
        const totalCount = list.length;
        const totalPages = Math.ceil(totalCount / limit);
        const slice = list.slice((pageNum - 1) * limit, pageNum * limit);
        return route.fulfill({
          json: {
            success: true,
            message: 'ok',
            data: {
              carts: slice,
              totalCount,
              totalPages,
              currentPage: pageNum,
              limit,
            },
          },
        });
      }

      if (method === 'DELETE' && path.endsWith('/bulk-delete')) {
        const body = req.postDataJSON() || {};
        const ids = body.ids || [];
        currentCarts = currentCarts.filter((c) => !ids.includes(c._id));
        return route.fulfill({
          json: {
            success: true,
            message: `${ids.length} abandoned cart(s) deleted successfully.`,
          },
        });
      }

      if (method === 'POST' && /\/convert-to-order$/.test(path)) {
        const id = path.split('/abandoned-cart/')[1].split('/')[0];
        currentCarts = currentCarts.map((c) =>
          c._id === id ? { ...c, status: 'converted' } : c,
        );
        return route.fulfill({
          json: {
            success: true,
            message: 'Order created successfully from abandoned cart.',
          },
        });
      }

      if (method === 'PUT') {
        const id = path.split('/abandoned-cart/')[1];
        const body = req.postDataJSON() || {};
        currentCarts = currentCarts.map((c) =>
          c._id === id ? { ...c, ...body } : c,
        );
        return route.fulfill({
          json: {
            success: true,
            message: 'Abandoned cart updated successfully.',
          },
        });
      }

      if (method === 'DELETE') {
        const id = path.split('/abandoned-cart/')[1];
        currentCarts = currentCarts.filter((c) => c._id !== id);
        return route.fulfill({
          json: {
            success: true,
            message: 'Abandoned cart deleted successfully.',
          },
        });
      }

      return route.fulfill({ json: { message: 'mocked' } });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    if (waitHeading) {
      await expect(
        page.getByRole('heading', { name: /^Incomplete Orders/ }),
      ).toBeVisible({ timeout: 10000 });
    }
  }
}

function mockAdminApi(opts = {}) {
  test.beforeEach(async ({ page }) => {
    await setup(page, opts);
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

test.describe('AbandonedCarts - initial rendering', () => {
  mockAdminApi();

  test('renders the list heading with total count', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Incomplete Orders (3)', exact: true }),
    ).toBeVisible();
  });

  test('renders all four stat cards with labels', async ({ page }) => {
    for (const label of [
      'Total Carts',
      'Abandoned',
      'Converted',
      'Conversion Ratio',
    ]) {
      await expect(statCard(page, label)).toBeVisible();
    }
  });

  test('renders stat card values', async ({ page }) => {
    await expect(
      statCard(page, 'Total Carts').getByText('3', { exact: true }),
    ).toBeVisible();
    await expect(
      statCard(page, 'Abandoned').getByText('2', { exact: true }),
    ).toBeVisible();
    await expect(
      statCard(page, 'Converted').getByText('1', { exact: true }),
    ).toBeVisible();
    await expect(
      statCard(page, 'Conversion Ratio').getByText('33.3%', { exact: true }),
    ).toBeVisible();
  });

  test('renders filter controls', async ({ page }) => {
    await expect(page.getByText('Sort by Date:')).toBeVisible();
    await expect(page.getByText('Status:', { exact: true })).toBeVisible();
    await expect(page.getByPlaceholder('Search by number...')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Search', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Reset', exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Items per page:')).toBeVisible();
    await expect(page.locator('input[type="date"]').first()).toBeVisible();
  });

  test('renders a card for each cart', async ({ page }) => {
    await expect(card(page, 'Alice')).toBeVisible();
    await expect(card(page, 'Bob')).toBeVisible();
    await expect(card(page, 'Carol')).toBeVisible();
  });

  test('renders customer contact fields', async ({ page }) => {
    const alice = card(page, 'Alice');
    await expect(alice.getByText(/Number:/)).toBeVisible();
    await expect(alice.getByText('01700000000')).toBeVisible();
    await expect(alice.getByText('alice@example.com')).toBeVisible();
    await expect(alice.getByText('Dhaka')).toBeVisible();
  });

  test('renders total amount and created date', async ({ page }) => {
    const alice = card(page, 'Alice');
    await expect(alice.getByText('Total: Tk.1000.00')).toBeVisible();
    await expect(alice.getByText(/2026/)).toBeVisible();
  });

  test('renders cart item details', async ({ page }) => {
    const alice = card(page, 'Alice');
    await expect(alice.getByText('Widget')).toBeVisible();
    await expect(alice.getByText(/No variant/)).toBeVisible();
    await expect(alice.getByText(/Tk.500.00 × 2 = Tk.1000.00/)).toBeVisible();
  });

  test('renders action buttons for an abandoned cart', async ({ page }) => {
    const alice = card(page, 'Alice');
    await expect(
      alice.getByRole('button', { name: 'Edit', exact: true }),
    ).toBeVisible();
    await expect(
      alice.getByRole('button', { name: 'Convert', exact: true }),
    ).toBeVisible();
    await expect(
      alice.getByRole('button', { name: 'Delete', exact: true }),
    ).toBeVisible();
    await expect(
      alice.getByRole('button', { name: 'Check Courier' }),
    ).toBeVisible();
  });

  test('renders Abandoned badge for abandoned cart', async ({ page }) => {
    await expect(
      card(page, 'Alice').getByText('Abandoned', { exact: true }),
    ).toBeVisible();
  });

  test('renders Converted badge and hides edit/convert for converted cart', async ({
    page,
  }) => {
    const bob = card(page, 'Bob');
    await expect(bob.getByText('Converted', { exact: true })).toBeVisible();
    await expect(
      bob.getByRole('button', { name: 'Edit', exact: true }),
    ).toHaveCount(0);
    await expect(
      bob.getByRole('button', { name: 'Convert', exact: true }),
    ).toHaveCount(0);
    await expect(
      bob.getByRole('button', { name: 'Delete', exact: true }),
    ).toBeVisible();
  });

  test('converted cart checkbox is disabled', async ({ page }) => {
    await expect(card(page, 'Bob').getByRole('checkbox')).toBeDisabled();
  });

  test('renders Select All checkbox', async ({ page }) => {
    await expect(page.getByText('Select All', { exact: true })).toBeVisible();
    await expect(page.locator('button[role="checkbox"]').first()).toBeVisible();
  });

  test('renders "No items in cart." for a cart without items', async ({
    page,
  }) => {
    await expect(
      card(page, 'Carol').getByText('No items in cart.'),
    ).toBeVisible();
  });

  test('does not render pagination when there is a single page', async ({
    page,
  }) => {
    await expect(page.locator('text=/Page \\d+ of \\d+/')).toHaveCount(0);
  });
});

test.describe('AbandonedCarts - loading, error and empty states', () => {
  test('shows a loading spinner while fetching', async ({ page }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route(/\/api\//, (route) =>
      route.fulfill({ json: { message: 'mocked' } }),
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA',
            token: MOCK_JWT,
            permissions: FULL_PERMISSIONS,
          },
        },
      }),
    );
    await page.route('**/api/getAllShipping', (route) =>
      route.fulfill({ json: { success: true, data: DEFAULT_SHIPPING } }),
    );
    await page.route('**/api/abandoned-cart/stats', (route) =>
      route.fulfill({ json: { success: true, data: DEFAULT_STATS } }),
    );
    await page.route('**/api/abandoned-cart**', async (route) => {
      await new Promise((r) => setTimeout(r, 900));
      return route.fulfill({
        json: {
          success: true,
          data: { carts: DEFAULT_CARTS, totalCount: 3, totalPages: 1 },
        },
      });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.animate-spin').first()).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /^Incomplete Orders/ }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('shows an error message when the list fetch fails', async ({ page }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route(/\/api\//, (route) =>
      route.fulfill({ json: { message: 'mocked' } }),
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA',
            token: MOCK_JWT,
            permissions: FULL_PERMISSIONS,
          },
        },
      }),
    );
    await page.route('**/api/getAllShipping', (route) =>
      route.fulfill({ json: { success: true, data: DEFAULT_SHIPPING } }),
    );
    await page.route('**/api/abandoned-cart/stats', (route) =>
      route.fulfill({ json: { success: true, data: DEFAULT_STATS } }),
    );
    await page.route('**/api/abandoned-cart**', (route) =>
      route.fulfill({ status: 500, json: { success: false, message: 'boom' } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.locator('text=Error: HTTP error! status: 500'),
    ).toBeVisible({
      timeout: 10000,
    });
  });

  test('shows an empty state when there are no carts', async ({ page }) => {
    await setup(page, {
      carts: [],
      stats: { totalCount: 0, abandonedCount: 0, convertedCount: 0, ratio: 0 },
    });
    await expect(page.getByText('No Incomplete Orders Found.')).toBeVisible();
  });
});

test.describe('AbandonedCarts - status filter', () => {
  mockAdminApi();

  test('filtering by Converted shows only converted carts', async ({
    page,
  }) => {
    await page.getByRole('combobox').nth(1).click();
    await page.getByRole('option', { name: 'Converted', exact: true }).click();
    await expect(card(page, 'Bob')).toBeVisible();
    await expect(card(page, 'Alice')).toHaveCount(0);
    await expect(card(page, 'Carol')).toHaveCount(0);
  });

  test('filtering by Abandoned hides converted carts', async ({ page }) => {
    await page.getByRole('combobox').nth(1).click();
    await page.getByRole('option', { name: 'Abandoned', exact: true }).click();
    await expect(card(page, 'Alice')).toBeVisible();
    await expect(card(page, 'Bob')).toHaveCount(0);
  });

  test('status filter triggers a request with the status param', async ({
    page,
  }) => {
    const started = page.waitForRequest(
      (r) =>
        /\/api\/abandoned-cart\?/.test(r.url()) &&
        new globalThis.URL(r.url()).searchParams.get('status') === 'converted',
    );
    await page.getByRole('combobox').nth(1).click();
    await page.getByRole('option', { name: 'Converted', exact: true }).click();
    await started;
  });
});

test.describe('AbandonedCarts - sorting', () => {
  const ascCarts = [
    makeCart({
      _id: 'old',
      fullName: 'OldOne',
      createdAt: '2026-01-01T00:00:00.000Z',
    }),
    makeCart({
      _id: 'new',
      fullName: 'NewOne',
      createdAt: '2026-06-01T00:00:00.000Z',
    }),
  ];
  mockAdminApi({
    carts: ascCarts,
    stats: { totalCount: 2, abandonedCount: 2, convertedCount: 0, ratio: 0 },
  });

  test('sort select triggers a request with sort=asc', async ({ page }) => {
    const started = page.waitForRequest(
      (r) =>
        /\/api\/abandoned-cart\?/.test(r.url()) &&
        new globalThis.URL(r.url()).searchParams.get('sort') === 'asc',
    );
    await page.getByRole('combobox').nth(0).click();
    await page.getByRole('option', { name: 'Oldest First' }).click();
    await started;
  });

  test('newest first is the default order', async ({ page }) => {
    await expect(cartCards(page).first()).toContainText('NewOne');
  });
});

test.describe('AbandonedCarts - search', () => {
  mockAdminApi();

  test('searching by number filters the list', async ({ page }) => {
    await page.getByPlaceholder('Search by number...').fill('018');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(card(page, 'Bob')).toBeVisible();
    await expect(card(page, 'Alice')).toHaveCount(0);
  });

  test('search triggers a request with the search param', async ({ page }) => {
    const started = page.waitForRequest(
      (r) =>
        /\/api\/abandoned-cart\?/.test(r.url()) &&
        new globalThis.URL(r.url()).searchParams.get('search') === '017',
    );
    await page.getByPlaceholder('Search by number...').fill('017');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await started;
  });

  test('pressing Enter in the search input applies the search', async ({
    page,
  }) => {
    await page.getByPlaceholder('Search by number...').fill('019');
    await page.getByPlaceholder('Search by number...').press('Enter');
    await expect(card(page, 'Carol')).toBeVisible();
    await expect(card(page, 'Alice')).toHaveCount(0);
  });
});

test.describe('AbandonedCarts - date filter', () => {
  mockAdminApi();

  test('choosing a From date triggers a request with startDate', async ({
    page,
  }) => {
    const started = page.waitForRequest(
      (r) =>
        /\/api\/abandoned-cart\?/.test(r.url()) &&
        !!new globalThis.URL(r.url()).searchParams.get('startDate'),
    );
    await page.locator('input[type="date"]').first().fill('2026-02-01');
    await started;
  });

  test('choosing a To date triggers a request with endDate', async ({
    page,
  }) => {
    const started = page.waitForRequest(
      (r) =>
        /\/api\/abandoned-cart\?/.test(r.url()) &&
        !!new globalThis.URL(r.url()).searchParams.get('endDate'),
    );
    await page.locator('input[type="date"]').nth(1).fill('2026-04-01');
    await started;
  });
});

test.describe('AbandonedCarts - items per page', () => {
  const manyCarts = Array.from({ length: 15 }, (_, i) =>
    makeCart({
      _id: `m${i}`,
      fullName: `User${i}`,
      number: `017${String(i).padStart(2, '0')}`,
    }),
  );
  mockAdminApi({
    carts: manyCarts,
    stats: { totalCount: 15, abandonedCount: 15, convertedCount: 0, ratio: 0 },
  });

  test('changing items per page triggers a request with the new limit', async ({
    page,
  }) => {
    const started = page.waitForRequest(
      (r) =>
        /\/api\/abandoned-cart\?/.test(r.url()) &&
        new globalThis.URL(r.url()).searchParams.get('limit') === '5',
    );
    await page.getByRole('combobox').nth(2).click();
    await page.getByRole('option', { name: '5', exact: true }).click();
    await started;
  });
});

test.describe('AbandonedCarts - reset filters', () => {
  mockAdminApi();

  test('reset restores the default sort and clears the search', async ({
    page,
  }) => {
    await page.getByPlaceholder('Search by number...').fill('018');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(card(page, 'Alice')).toHaveCount(0);
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(card(page, 'Alice')).toBeVisible();
    await expect(page.getByPlaceholder('Search by number...')).toHaveValue('');
  });
});

test.describe('AbandonedCarts - pagination', () => {
  const manyCarts = Array.from({ length: 15 }, (_, i) =>
    makeCart({
      _id: `p${i}`,
      fullName: `PageUser${i}`,
      number: `017${String(i).padStart(2, '0')}`,
      createdAt: `2026-01-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
    }),
  );
  mockAdminApi({
    carts: manyCarts,
    stats: { totalCount: 15, abandonedCount: 15, convertedCount: 0, ratio: 0 },
  });

  test('shows pagination controls when there are multiple pages', async ({
    page,
  }) => {
    await expect(page.locator('text=/Page 1 of 2/')).toBeVisible();
  });

  test('next page loads the following page', async ({ page }) => {
    await page
      .locator('div.bg-muted\\/30')
      .last()
      .getByRole('button')
      .last()
      .click();
    await expect(page.locator('text=/Page 2 of 2/')).toBeVisible();
  });

  test('previous button is disabled on the first page', async ({ page }) => {
    const pager = page.locator('div.bg-muted\\/30').last();
    await expect(pager.getByRole('button').first()).toBeDisabled();
  });
});

test.describe('AbandonedCarts - selection', () => {
  mockAdminApi();

  test('select all shows the bulk delete button with count', async ({
    page,
  }) => {
    await page.locator('button[role="checkbox"]').first().click();
    await expect(
      page.getByRole('button', { name: 'Delete Selected (3)' }),
    ).toBeVisible();
  });

  test('toggling a single cart shows the bulk delete button', async ({
    page,
  }) => {
    await card(page, 'Alice').getByRole('checkbox').click();
    await expect(
      page.getByRole('button', { name: 'Delete Selected (1)' }),
    ).toBeVisible();
  });

  test('unchecking hides the bulk delete button', async ({ page }) => {
    await card(page, 'Alice').getByRole('checkbox').click();
    await expect(
      page.getByRole('button', { name: 'Delete Selected (1)' }),
    ).toBeVisible();
    await card(page, 'Alice').getByRole('checkbox').click();
    await expect(
      page.getByRole('button', { name: /Delete Selected/ }),
    ).toHaveCount(0);
  });
});

test.describe('AbandonedCarts - single delete', () => {
  mockAdminApi();

  test('opens the delete confirmation dialog', async ({ page }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Delete Abandoned Cart')).toBeVisible();
    await expect(
      dialog.getByText(/Are you sure you want to delete this abandoned cart/),
    ).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Cancel', exact: true }),
    ).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Delete', exact: true }),
    ).toBeVisible();
  });

  test('cancel keeps the cart', async ({ page }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(card(page, 'Alice')).toBeVisible();
  });

  test('confirm delete removes the cart and shows a toast', async ({
    page,
  }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await expect(
      page.getByText('Abandoned cart deleted successfully.').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(card(page, 'Alice')).toHaveCount(0);
  });

  test('delete failure shows an error toast and keeps the cart', async ({
    page,
  }) => {
    await page.route('**/api/abandoned-cart**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({
          status: 500,
          json: { success: false, message: 'nope' },
        });
      }
      return route.fulfill({ json: { message: 'mocked' } });
    });
    await card(page, 'Alice')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await expect(
      page.getByText('Error: Failed to delete cart(s)').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(card(page, 'Alice')).toBeVisible();
  });
});

test.describe('AbandonedCarts - bulk delete', () => {
  mockAdminApi();

  test('bulk delete confirmation shows the count', async ({ page }) => {
    await page.locator('button[role="checkbox"]').first().click();
    await page.getByRole('button', { name: 'Delete Selected (3)' }).click();
    await expect(
      page.getByRole('dialog').getByText(/delete 3 abandoned cart\(s\)/),
    ).toBeVisible();
  });

  test('bulk delete cancel keeps the carts', async ({ page }) => {
    await page.locator('button[role="checkbox"]').first().click();
    await page.getByRole('button', { name: 'Delete Selected (3)' }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect(card(page, 'Alice')).toBeVisible();
  });

  test('bulk delete confirm removes all and empties the list', async ({
    page,
  }) => {
    await page.locator('button[role="checkbox"]').first().click();
    await page.getByRole('button', { name: 'Delete Selected (3)' }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await expect(
      page.getByText('3 abandoned cart(s) deleted successfully.').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('No Incomplete Orders Found.')).toBeVisible();
  });
});

test.describe('AbandonedCarts - edit', () => {
  mockAdminApi();

  test('opens the edit dialog prefilled with cart data', async ({ page }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Edit', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Edit Abandoned Cart')).toBeVisible();
    await expect(dialog.locator('[name="fullName"]')).toHaveValue('Alice');
    await expect(dialog.locator('[name="number"]')).toHaveValue('01700000000');
    await expect(dialog.locator('[name="email"]')).toHaveValue(
      'alice@example.com',
    );
    await expect(dialog.locator('[name="address"]')).toHaveValue('Dhaka');
  });

  test('saving edits updates the cart and shows a toast', async ({ page }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Edit', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('[name="fullName"]').fill('Alice Updated');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(
      page.getByText('Abandoned cart updated successfully.').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(card(page, 'Alice Updated')).toBeVisible();
  });

  test('edit request sends a PUT with the form payload', async ({ page }) => {
    const put = page.waitForRequest(
      (r) => r.method() === 'PUT' && /\/api\/abandoned-cart\/c1$/.test(r.url()),
    );
    await card(page, 'Alice')
      .getByRole('button', { name: 'Edit', exact: true })
      .click();
    await page.getByRole('dialog').locator('[name="fullName"]').fill('Zed');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Save', exact: true })
      .click();
    const req = await put;
    expect(req.postDataJSON().fullName).toBe('Zed');
  });

  test('cancel closes the edit dialog without changes', async ({ page }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Edit', exact: true })
      .click();
    await page.getByRole('dialog').locator('[name="fullName"]').fill('Nope');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(card(page, 'Alice')).toBeVisible();
    await expect(card(page, 'Nope')).toHaveCount(0);
  });

  test('edit failure shows an error toast and keeps the dialog open', async ({
    page,
  }) => {
    await page.route('**/api/abandoned-cart**', (route) => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({
          status: 500,
          json: { success: false, message: 'nope' },
        });
      }
      return route.fulfill({ json: { message: 'mocked' } });
    });
    await card(page, 'Alice')
      .getByRole('button', { name: 'Edit', exact: true })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Save', exact: true })
      .click();
    await expect(
      page.getByText('Error: Failed to update cart').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('dialog')).toBeVisible();
  });
});

test.describe('AbandonedCarts - convert to order', () => {
  mockAdminApi();

  test('opens the convert dialog prefilled', async ({ page }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Convert', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Convert to Order')).toBeVisible();
    await expect(dialog.locator('[name="fullName"]')).toHaveValue('Alice');
    await expect(dialog.locator('[name="address"]')).toHaveValue('Dhaka');
  });

  test('Create Order is disabled when Full Name is empty', async ({ page }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Convert', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('[name="fullName"]').fill('');
    await expect(dialog.getByText('Full Name is required')).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Create Order' }),
    ).toBeDisabled();
  });

  test('Create Order is disabled when Address is empty', async ({ page }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Convert', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('[name="address"]').fill('');
    await expect(dialog.getByText('Address is required')).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Create Order' }),
    ).toBeDisabled();
  });

  test('creating an order converts the cart and shows a toast', async ({
    page,
  }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Convert', exact: true })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Create Order' })
      .click();
    await expect(
      page.getByText('Order created successfully from abandoned cart.').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      card(page, 'Alice').getByText('Converted', { exact: true }),
    ).toBeVisible();
    await expect(
      card(page, 'Alice').getByRole('button', { name: 'Convert', exact: true }),
    ).toHaveCount(0);
  });

  test('convert request posts to the convert-to-order endpoint', async ({
    page,
  }) => {
    const post = page.waitForRequest(
      (r) =>
        r.method() === 'POST' &&
        /\/api\/abandoned-cart\/c1\/convert-to-order$/.test(r.url()),
    );
    await card(page, 'Alice')
      .getByRole('button', { name: 'Convert', exact: true })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Create Order' })
      .click();
    const req = await post;
    expect(req.postDataJSON().shippingId).toBeTruthy();
  });

  test('convert failure shows an error toast and keeps the dialog open', async ({
    page,
  }) => {
    await page.route('**/api/abandoned-cart**', (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({
          status: 500,
          json: { success: false, message: 'convert boom' },
        });
      }
      return route.fulfill({ json: { message: 'mocked' } });
    });
    await card(page, 'Alice')
      .getByRole('button', { name: 'Convert', exact: true })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Create Order' })
      .click();
    await expect(page.getByText('Error: convert boom').first()).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByRole('dialog')).toBeVisible();
  });
});

test.describe('AbandonedCarts - courier check', () => {
  mockAdminApi();

  test('checking courier shows the summary', async ({ page }) => {
    await card(page, 'Alice')
      .getByRole('button', { name: 'Check Courier' })
      .click();
    const alice = card(page, 'Alice');
    await expect(alice.getByText('Total: 5')).toBeVisible();
    await expect(alice.getByText('Success: 4')).toBeVisible();
    await expect(alice.getByText('Cancelled: 1')).toBeVisible();
    await expect(alice.getByText('Ratio: 80%')).toBeVisible();
  });

  test('courier check posts the phone number', async ({ page }) => {
    const post = page.waitForRequest(
      (r) => r.method() === 'POST' && /\/api\/courier-check$/.test(r.url()),
    );
    await card(page, 'Alice')
      .getByRole('button', { name: 'Check Courier' })
      .click();
    const req = await post;
    expect(req.postDataJSON().phone).toBe('01700000000');
  });

  test('courier check with no data shows a message', async ({ page }) => {
    await page.route('**/api/courier-check', (route) =>
      route.fulfill({ json: { status: 'fail' } }),
    );
    await card(page, 'Alice')
      .getByRole('button', { name: 'Check Courier' })
      .click();
    await expect(card(page, 'Alice').getByText('No data found.')).toBeVisible();
  });

  test('courier check network error shows an error message', async ({
    page,
  }) => {
    await page.route('**/api/courier-check', (route) =>
      route.fulfill({ status: 500, json: { message: 'down' } }),
    );
    await card(page, 'Alice')
      .getByRole('button', { name: 'Check Courier' })
      .click();
    await expect(
      card(page, 'Alice').getByText('Error fetching data.'),
    ).toBeVisible();
  });
});

test.describe('AbandonedCarts - authorization', () => {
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

  test('without incomplete_orders permission shows permission message', async ({
    page,
  }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route(/\/api\//, (route) =>
      route.fulfill({ json: { message: 'mocked' } }),
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA',
            token: MOCK_JWT,
            permissions: ['category'],
          },
        },
      }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.getByText('You do not have permission to access this section.'),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByRole('heading', { name: /^Incomplete Orders/ }),
    ).toHaveCount(0);
  });
});

test.describe('AbandonedCarts - edge cases', () => {
  test('missing contact fields fall back to N/A and Unnamed Customer', async ({
    page,
  }) => {
    const sparse = [
      makeCart({
        _id: 'sparse',
        fullName: '',
        number: '',
        email: '',
        address: '',
        cartItems: [],
      }),
    ];
    await setup(page, {
      carts: sparse,
      stats: { totalCount: 1, abandonedCount: 1, convertedCount: 0, ratio: 0 },
    });
    const c = card(page, 'Unnamed Customer');
    await expect(c).toBeVisible();
    await expect(c.getByText('N/A').first()).toBeVisible();
  });

  test('null total amount renders 0.00', async ({ page }) => {
    const carts = [
      makeCart({
        _id: 'nulltotal',
        fullName: 'NullTotal',
        totalAmount: null,
        cartItems: [],
      }),
    ];
    await setup(page, {
      carts,
      stats: { totalCount: 1, abandonedCount: 1, convertedCount: 0, ratio: 0 },
    });
    await expect(
      card(page, 'NullTotal').getByText('Total: Tk.0.00'),
    ).toBeVisible();
  });

  test('long customer name is rendered', async ({ page }) => {
    const longName = 'A'.repeat(200);
    const carts = [
      makeCart({ _id: 'long', fullName: longName, cartItems: [] }),
    ];
    await setup(page, {
      carts,
      stats: { totalCount: 1, abandonedCount: 1, convertedCount: 0, ratio: 0 },
    });
    await expect(card(page, longName)).toBeVisible();
  });

  test('special characters in customer name are rendered', async ({ page }) => {
    const carts = [
      makeCart({ _id: 'special', fullName: 'A&B <Ltd> #@!', cartItems: [] }),
    ];
    await setup(page, {
      carts,
      stats: { totalCount: 1, abandonedCount: 1, convertedCount: 0, ratio: 0 },
    });
    await expect(card(page, 'A&B <Ltd> #@!')).toBeVisible();
  });

  test('stats fetch failure does not break the page', async ({ page }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route(/\/api\//, (route) =>
      route.fulfill({ json: { message: 'mocked' } }),
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA',
            token: MOCK_JWT,
            permissions: FULL_PERMISSIONS,
          },
        },
      }),
    );
    await page.route('**/api/getAllShipping', (route) =>
      route.fulfill({ json: { success: true, data: DEFAULT_SHIPPING } }),
    );
    await page.route('**/api/abandoned-cart/stats', (route) =>
      route.fulfill({
        status: 500,
        json: { success: false, message: 'stats down' },
      }),
    );
    await page.route('**/api/abandoned-cart**', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: { carts: DEFAULT_CARTS, totalCount: 3, totalPages: 1 },
        },
      }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: /^Incomplete Orders/ }),
    ).toBeVisible({ timeout: 10000 });
    await expect(card(page, 'Alice')).toBeVisible();
  });

  test('shipping fetch failure still allows the list to render', async ({
    page,
  }) => {
    await page.addInitScript(
      (token) => localStorage.setItem('token', token),
      MOCK_JWT,
    );
    await page.route(/\/api\//, (route) =>
      route.fulfill({ json: { message: 'mocked' } }),
    );
    await page.route('**/api/admin/me', (route) =>
      route.fulfill({
        json: {
          admin: {
            _id: 'admin1',
            name: 'QA',
            token: MOCK_JWT,
            permissions: FULL_PERMISSIONS,
          },
        },
      }),
    );
    await page.route('**/api/getAllShipping', (route) =>
      route.fulfill({
        status: 500,
        json: { success: false, message: 'ship down' },
      }),
    );
    await page.route('**/api/abandoned-cart/stats', (route) =>
      route.fulfill({ json: { success: true, data: DEFAULT_STATS } }),
    );
    await page.route('**/api/abandoned-cart**', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: { carts: DEFAULT_CARTS, totalCount: 3, totalPages: 1 },
        },
      }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(card(page, 'Alice')).toBeVisible({ timeout: 10000 });
  });
});
