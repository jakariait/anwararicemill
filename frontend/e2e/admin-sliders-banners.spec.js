import { test, expect } from '@playwright/test';

const URL = '/admin/sliders-banners';
const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjdXN0b21lcl9mZWVkYmFjayIsImNvbnRhY3RfcmVxdWVzdCIsInN1YnNjcmliZWRfdXNlcnMiLCJibG9ncyIsInNsaWRlcnMtYmFubmVycyIsImFib3V0X3Rlcm1zLXBvbGljaWVzIiwiZmFxcyIsImFkbWluLXVzZXJzIl19.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJzbGlkZXJzLWJhbW5lcnMiXX0.fake';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const CAROUSEL = [
  { _id: 'im1', imgSrc: 'slide1.jpg', link: 'https://example.com/a' },
  { _id: 'im2', imgSrc: 'slide2.jpg', link: '' },
];
const FEATURES = [{ _id: 'ft1', title: 'Free Delivery', imgSrc: 'f1.jpg' }];

const carouselSection = (page) =>
  page.locator('div.space-y-6').filter({ hasText: 'Slider Images' });
const featureSection = (page) =>
  page.locator('div.space-y-6').filter({ hasText: 'Feature Images' });

async function setup(
  page,
  {
    carousel = CAROUSEL,
    features = FEATURES,
    permissions = ['sliders-banners'],
    waitReady = true,
    gotoWait = 'networkidle',
  } = {},
) {
  let currentCarousel = carousel.map((c) => ({ ...c }));
  let currentFeatures = features.map((f) => ({ ...f }));
  await page.addInitScript((t) => localStorage.setItem('token', t), MOCK_JWT);
  await page.route(/\/api\//, (r) =>
    r.fulfill({ json: { message: 'mocked' } }),
  );
  await page.route('**/api/admin/me', (r) =>
    r.fulfill({
      json: { admin: { _id: 'a1', name: 'QA', token: MOCK_JWT, permissions } },
    }),
  );
  await page.route('**/api/getallcarousel', (r) =>
    r.fulfill({ json: currentCarousel }),
  );
  await page.route('**/api/createcarousel', (route) => {
    currentCarousel.push({
      _id: `im${currentCarousel.length + 1}`,
      imgSrc: 'new.jpg',
      link: '',
    });
    return route.fulfill({ json: { _id: 'new', imgSrc: 'new.jpg', link: '' } });
  });
  await page.route('**/api/updatecarousel/*', (route) => {
    const id = new globalThis.URL(route.request().url()).pathname
      .split('/')
      .pop();
    const body = route.request().postDataJSON() || {};
    currentCarousel = currentCarousel.map((c) =>
      c._id === id ? { ...c, link: body.link } : c,
    );
    return route.fulfill({
      json: { _id: id, imgSrc: 'x.jpg', link: body.link },
    });
  });
  await page.route('**/api/deletebyidcarousel/*', (route) => {
    const id = new globalThis.URL(route.request().url()).pathname
      .split('/')
      .pop();
    currentCarousel = currentCarousel.filter((c) => c._id !== id);
    return route.fulfill({ json: { success: true } });
  });
  await page.route('**/api/feature-images**', (route) => {
    const req = route.request();
    const method = req.method();
    const path = new globalThis.URL(req.url()).pathname;
    if (method === 'GET' && /\/feature-images$/.test(path)) {
      return route.fulfill({ json: { data: currentFeatures } });
    }
    if (method === 'POST') {
      currentFeatures.push({
        _id: `ft${currentFeatures.length + 1}`,
        title: 'New Feature',
        imgSrc: 'n.jpg',
      });
      return route.fulfill({ json: { success: true } });
    }
    if (method === 'PUT') {
      return route.fulfill({ json: { success: true } });
    }
    if (method === 'DELETE') {
      const id = path.split('/').pop();
      currentFeatures = currentFeatures.filter((f) => f._id !== id);
      return route.fulfill({ json: { success: true } });
    }
    return route.fulfill({ json: { message: 'mocked' } });
  });
  await page.goto(URL, { waitUntil: gotoWait });
  if (waitReady) {
    await expect(
      carouselSection(page).getByRole('heading', {
        name: 'Slider Images',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      featureSection(page).getByRole('heading', {
        name: 'Feature Images',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
  }
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('token'));
});

test.describe('SliderBanner - initial rendering', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('renders both section headers', async ({ page }) => {
    await expect(
      carouselSection(page).getByText('2 slider images'),
    ).toBeVisible();
    await expect(
      featureSection(page).getByText('1 feature image'),
    ).toBeVisible();
  });

  test('renders carousel links', async ({ page }) => {
    await expect(
      carouselSection(page).getByText('https://example.com/a'),
    ).toBeVisible();
    await expect(
      carouselSection(page).getByText('No link — click to add'),
    ).toBeVisible();
  });

  test('renders feature image title', async ({ page }) => {
    await expect(featureSection(page).getByText('Free Delivery')).toBeVisible();
  });
});

test.describe('SliderBanner - carousel link edit', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('opens the edit link dialog', async ({ page }) => {
    await carouselSection(page)
      .getByRole('button', { name: /Edit Link/ })
      .first()
      .click();
    await expect(
      page.getByRole('dialog').getByText('Edit Image Link'),
    ).toBeVisible();
  });

  test('saving a link sends a PATCH and shows a toast', async ({ page }) => {
    const patch = page.waitForRequest(
      (r) =>
        r.method() === 'PATCH' && /\/api\/updatecarousel\/im1$/.test(r.url()),
    );
    await carouselSection(page)
      .getByRole('button', { name: /Edit Link/ })
      .first()
      .click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('#edit-link').fill('https://example.com/updated');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await patch;
    await expect(page.getByText('Link updated!').first()).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('SliderBanner - carousel delete', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('confirm deletes a slider image', async ({ page }) => {
    const del = page.waitForRequest(
      (r) =>
        r.method() === 'DELETE' &&
        /\/api\/deletebyidcarousel\/im1$/.test(r.url()),
    );
    await carouselSection(page)
      .getByRole('button', { name: 'Delete', exact: true })
      .first()
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await del;
    await expect(page.getByText('Slider image deleted!').first()).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('SliderBanner - carousel upload', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('selecting a file stages an upload preview', async ({ page }) => {
    await carouselSection(page).locator('input[type="file"]').setInputFiles({
      name: 'x.png',
      mimeType: 'image/png',
      buffer: PNG,
    });
    await expect(
      carouselSection(page).getByRole('button', { name: 'Upload Image' }),
    ).toBeVisible();
  });

  test('uploading posts the image and shows a toast', async ({ page }) => {
    const post = page.waitForRequest(
      (r) => r.method() === 'POST' && /\/api\/createcarousel$/.test(r.url()),
    );
    await carouselSection(page).locator('input[type="file"]').setInputFiles({
      name: 'x.png',
      mimeType: 'image/png',
      buffer: PNG,
    });
    await carouselSection(page)
      .getByRole('button', { name: 'Upload Image' })
      .click();
    await post;
    await expect(page.getByText('Slider image added!').first()).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('SliderBanner - feature images', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('validates that a title is required', async ({ page }) => {
    await featureSection(page)
      .getByRole('button', { name: 'Add Image' })
      .click();
    await expect(page.getByText('Please enter a title').first()).toBeVisible({
      timeout: 10000,
    });
  });

  test('adding a feature image posts and shows a toast', async ({ page }) => {
    const post = page.waitForRequest(
      (r) =>
        r.method() === 'POST' && /\/api\/feature-images\/create$/.test(r.url()),
    );
    await featureSection(page)
      .getByPlaceholder('Enter feature title')
      .fill('New Feature');
    await featureSection(page).locator('input[type="file"]').setInputFiles({
      name: 'x.png',
      mimeType: 'image/png',
      buffer: PNG,
    });
    await featureSection(page)
      .getByRole('button', { name: 'Add Image' })
      .click();
    await post;
    await expect(
      page.getByText('Feature image added successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
  });

  test('deleting a feature image shows a toast', async ({ page }) => {
    const del = page.waitForRequest(
      (r) =>
        r.method() === 'DELETE' && /\/api\/feature-images\/ft1$/.test(r.url()),
    );
    await featureSection(page)
      .getByRole('button', { name: 'Delete', exact: true })
      .first()
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await del;
    await expect(
      page.getByText('Feature image deleted successfully!').first(),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('SliderBanner - empty and authorization', () => {
  test('shows empty states when there is no content', async ({ page }) => {
    await setup(page, { carousel: [], features: [] });
    await expect(
      carouselSection(page).getByText(
        'No slider images yet. Upload your first one below.',
      ),
    ).toBeVisible();
    await expect(
      featureSection(page).getByText(
        'No feature images yet. Add your first one above.',
      ),
    ).toBeVisible();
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
    await setup(page, { permissions: ['faqs'], waitReady: false });
    await expect(
      page.getByText('You do not have permission to access this section.'),
    ).toBeVisible({ timeout: 10000 });
  });
});
