import { expect, test } from '@playwright/test';
import { Buffer } from 'buffer';

const URL = '/admin/childcategory';

const MOCK_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjaGlsZF9jYXRlZ29yeSJdfQ.fake';
const EXPIRED_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjEsImFkbWluSWQiOiJhZG1pbjEiLCJwZXJtaXNzaW9ucyI6WyJjaGlsZF9jYXRlZ29yeSJdfQ.fake';

const categories = [
  { _id: 'cat1', name: 'Electronics' },
  { _id: 'cat2', name: 'Clothing' },
  { _id: 'cat3', name: 'Books' },
];

const subCategories = [
  {
    _id: 'sub1',
    name: 'Smartphones',
    category: { _id: 'cat1', name: 'Electronics' },
  },
  {
    _id: 'sub2',
    name: 'Laptops',
    category: { _id: 'cat1', name: 'Electronics' },
  },
  {
    _id: 'sub3',
    name: 'T-Shirts',
    category: { _id: 'cat2', name: 'Clothing' },
  },
];

const childCategories = [
  {
    _id: 'cc1',
    name: 'Android Phones',
    image: 'cc1.jpg',
    category: { _id: 'cat1', name: 'Electronics' },
    subCategory: { _id: 'sub1', name: 'Smartphones' },
    isActive: true,
    showOnHomePage: true,
  },
  {
    _id: 'cc2',
    name: 'Windows Laptops',
    image: null,
    category: { _id: 'cat1', name: 'Electronics' },
    subCategory: { _id: 'sub2', name: 'Laptops' },
    isActive: false,
    showOnHomePage: false,
  },
  {
    _id: 'cc3',
    name: 'Cotton Tees',
    image: 'cc3.jpg',
    category: { _id: 'cat2', name: 'Clothing' },
    subCategory: { _id: 'sub3', name: 'T-Shirts' },
    isActive: true,
    showOnHomePage: false,
  },
];

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

// Rows render in reverse order, so target a row by its name then pick the
// edit (first button) or delete (last button) action within that row.
function editRow(page, name) {
  return page
    .locator('tbody tr')
    .filter({ hasText: name })
    .locator('button')
    .first();
}
function deleteRow(page, name) {
  return page
    .locator('tbody tr')
    .filter({ hasText: name })
    .locator('button')
    .last();
}

// Select the category (first select trigger) then a subcategory (second).
async function selectCategoryAndSub(page, categoryName, subName) {
  await page.locator('[data-slot="select-trigger"]').first().click();
  await page.getByRole('option', { name: categoryName }).click();
  if (subName) {
    await page.locator('[data-slot="select-trigger"]').nth(1).click();
    await page.getByRole('option', { name: subName }).click();
  }
}

function mockAdminApi({
  childCategoryList = childCategories,
  categoryList = categories,
  subCategoryList = subCategories,
} = {}) {
  test.beforeEach(async ({ page }) => {
    // Mutable copy so CRUD mutations are reflected on subsequent fetches,
    // mirroring a real backend for the duration of a single test.
    let currentChild = [...childCategoryList];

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
            permissions: ['child_category'],
          },
        },
      }),
    );

    await page.route('**/api/category', (route) =>
      route.fulfill({ json: { categories: categoryList } }),
    );

    await page.route('**/api/sub-category', (route) =>
      route.fulfill({ json: { subCategories: subCategoryList } }),
    );

    await page.route('**/api/child-category', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ json: { childCategories: currentChild } });
      }
      if (route.request().method() === 'POST') {
        currentChild.push({
          _id: 'cc-new',
          name: 'New Child',
          image: null,
          category: { _id: 'cat1', name: 'Electronics' },
          subCategory: { _id: 'sub1', name: 'Smartphones' },
          isActive: true,
          showOnHomePage: false,
        });
        return route.fulfill({
          status: 201,
          json: {
            message: 'Child category created successfully',
            childCategory: currentChild[currentChild.length - 1],
          },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.route('**/api/child-category/**', (route) => {
      const method = route.request().method();
      const id = route.request().url().split('/child-category/').pop();
      if (method === 'PUT') {
        currentChild = currentChild.map((c) =>
          c._id === id ? { ...c, name: 'Updated Child' } : c,
        );
        return route.fulfill({
          json: {
            message: 'Child category updated successfully',
            childCategory: currentChild.find((c) => c._id === id),
          },
        });
      }
      if (method === 'DELETE') {
        currentChild = currentChild.filter((c) => c._id !== id);
        return route.fulfill({
          json: { message: 'Child category deleted successfully' },
        });
      }
      return route.fulfill({
        status: 405,
        json: { message: 'method not allowed' },
      });
    });

    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=Child Category Management')).toBeVisible({
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('token');
    });
  });
}

test.describe('ChildCategory - initial rendering', () => {
  mockAdminApi();

  test('renders page header title', async ({ page }) => {
    await expect(page.locator('text=Child Category Management')).toBeVisible();
  });

  test('renders total count description', async ({ page }) => {
    await expect(page.locator('text=3 total child categories')).toBeVisible();
  });

  test('renders all child category rows', async ({ page }) => {
    await expect(page.locator('text=Android Phones')).toBeVisible();
    await expect(page.locator('text=Windows Laptops')).toBeVisible();
    await expect(page.locator('text=Cotton Tees')).toBeVisible();
  });

  test('renders category badge for each row', async ({ page }) => {
    await expect(page.locator('text=Electronics').first()).toBeVisible();
    await expect(page.locator('text=Clothing')).toBeVisible();
  });

  test('renders subcategory badge for each row', async ({ page }) => {
    await expect(page.locator('text=Smartphones')).toBeVisible();
    await expect(page.getByText('Laptops', { exact: true })).toBeVisible();
    await expect(page.locator('text=T-Shirts')).toBeVisible();
  });

  test('renders Active and Show on Home Page badges', async ({ page }) => {
    await expect(page.locator('text=Yes').first()).toBeVisible();
    await expect(page.locator('text=No').first()).toBeVisible();
  });

  test('renders image when present and No Image when absent', async ({
    page,
  }) => {
    await expect(page.locator('img[alt="Android Phones"]')).toBeVisible();
    await expect(page.locator('text=No Image')).toBeVisible();
  });

  test('renders table column headers', async ({ page }) => {
    for (const header of [
      'Name',
      'Image',
      'Category',
      'Subcategory',
      'Active',
      'Show on Home Page',
      'Actions',
    ]) {
      await expect(
        page.getByRole('columnheader', { name: header, exact: true }),
      ).toBeVisible();
    }
  });

  test('renders two action buttons per row (edit and delete)', async ({
    page,
  }) => {
    await expect(page.locator('tbody button')).toHaveCount(6);
  });

  test('add child category button is visible', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /Add Child Category/i }),
    ).toBeVisible();
  });

  test('search input has correct placeholder', async ({ page }) => {
    await expect(
      page.getByPlaceholder('Search child categories...'),
    ).toBeVisible();
  });
});

test.describe('ChildCategory - search and filtering', () => {
  mockAdminApi();

  test('filters child categories by name', async ({ page }) => {
    await page.getByPlaceholder('Search child categories...').fill('Windows');
    await expect(page.locator('text=Android Phones')).toBeHidden();
    await expect(page.locator('text=Cotton Tees')).toBeHidden();
    await expect(page.locator('text=Windows Laptops')).toBeVisible();
  });

  test('filters child categories by category name', async ({ page }) => {
    await page.getByPlaceholder('Search child categories...').fill('Clothing');
    await expect(page.locator('text=Cotton Tees')).toBeVisible();
    await expect(page.locator('text=Android Phones')).toBeHidden();
    await expect(page.locator('text=Windows Laptops')).toBeHidden();
  });

  test('filters child categories by subcategory name', async ({ page }) => {
    await page.getByPlaceholder('Search child categories...').fill('Laptops');
    await expect(page.locator('text=Windows Laptops')).toBeVisible();
    await expect(page.locator('text=Android Phones')).toBeHidden();
  });

  test('search is case-insensitive', async ({ page }) => {
    await page.getByPlaceholder('Search child categories...').fill('android');
    await expect(page.locator('text=Android Phones')).toBeVisible();
    await expect(page.locator('text=Windows Laptops')).toBeHidden();
  });

  test('shows empty state when search matches nothing', async ({ page }) => {
    await page
      .getByPlaceholder('Search child categories...')
      .fill('zzzznomatch');
    await expect(page.locator('text=No child categories found.')).toBeVisible();
  });

  test('clearing search restores full list', async ({ page }) => {
    await page
      .getByPlaceholder('Search child categories...')
      .fill('zzzznomatch');
    await expect(page.locator('text=No child categories found.')).toBeVisible();
    await page.getByPlaceholder('Search child categories...').fill('');
    await expect(page.locator('text=Android Phones')).toBeVisible();
    await expect(page.locator('text=Windows Laptops')).toBeVisible();
    await expect(page.locator('text=Cotton Tees')).toBeVisible();
  });
});

test.describe('ChildCategory - create (add) dialog', () => {
  mockAdminApi();

  test('opens add dialog with correct title and description', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await expect(page.locator('text=Add New Child Category')).toBeVisible();
    await expect(
      page.locator('text=Create a new child category.'),
    ).toBeVisible();
  });

  test('add dialog contains name input, selects, and image input', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await expect(page.getByPlaceholder('e.g. Smartphones')).toBeVisible();
    await expect(page.locator('input[type="file"]')).toBeVisible();
    await expect(
      page.getByRole('dialog').getByText('Show on Home Page'),
    ).toBeVisible();
    // Create dialog has Category + Subcategory + Show on Home Page selects (no Active)
    await expect(page.locator('[data-slot="select-trigger"]')).toHaveCount(3);
  });

  test('subcategory select is disabled until a category is chosen', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    const subTrigger = page.locator('[data-slot="select-trigger"]').nth(1);
    await expect(subTrigger).toBeDisabled();
    await expect(page.locator('text=Select a category first')).toBeVisible();
  });

  test('cancel button closes the dialog without saving', async ({ page }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('Draft');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Add New Child Category')).toBeHidden();
    await expect(page.locator('text=Draft')).toBeHidden();
    await expect(page.locator('text=Android Phones')).toBeVisible();
  });

  test('submit with all fields empty shows required warning', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Name, category, and subcategory are required.'),
    ).toBeVisible();
    await expect(
      page.locator('text=Child category name is required'),
    ).toBeVisible();
  });

  test('submit with only name shows required warning', async ({ page }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('OnlyName');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Name, category, and subcategory are required.'),
    ).toBeVisible();
  });

  test('submit with name and category but no subcategory shows warning', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('NoSub');
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Electronics' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Name, category, and subcategory are required.'),
    ).toBeVisible();
  });

  test('whitespace-only name is treated as missing', async ({ page }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('   ');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Name, category, and subcategory are required.'),
    ).toBeVisible();
  });

  test('successful create shows toast and closes dialog', async ({ page }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('Headphones');
    await selectCategoryAndSub(page, 'Electronics', 'Smartphones');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Child category added successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Add New Child Category')).toBeHidden();
  });

  test('create with image shows preview, remove works, then saves', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('WithImage');
    await selectCategoryAndSub(page, 'Electronics', 'Smartphones');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'img.png',
      mimeType: 'image/png',
      buffer: TINY_PNG,
    });
    await expect(page.locator('img[alt="Preview"]')).toBeVisible();
    await page.getByRole('button', { name: /Remove/i }).click();
    await expect(page.locator('img[alt="Preview"]')).toBeHidden();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Child category added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('create with showOnHomePage set to Yes', async ({ page }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('HomeItem');
    await selectCategoryAndSub(page, 'Electronics', 'Smartphones');
    await page.locator('[data-slot="select-trigger"]').nth(2).click();
    await page.getByRole('option', { name: 'Yes' }).click();
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Child category added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('subcategory options are filtered by selected category', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Clothing' }).click();
    await page.locator('[data-slot="select-trigger"]').nth(1).click();
    await expect(page.getByRole('option', { name: 'T-Shirts' })).toBeVisible();
    await expect(
      page.getByRole('option', { name: 'Smartphones' }),
    ).toBeHidden();
  });

  test('shows No subcategories available for a category with no subs', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Books' }).click();
    await page.locator('[data-slot="select-trigger"]').nth(1).click();
    await expect(page.locator('text=No subcategories available')).toBeVisible();
  });

  test('create server error shows error toast and keeps dialog open', async ({
    page,
  }) => {
    await page.route('**/api/child-category', (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, json: { message: 'create boom' } });
      }
      return route.fulfill({ json: { childCategories } });
    });
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('FailChild');
    await selectCategoryAndSub(page, 'Electronics', 'Smartphones');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=create boom')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Add New Child Category')).toBeVisible();
  });

  test('create network failure shows operation failed toast', async ({
    page,
  }) => {
    await page.route('**/api/child-category', (route) => {
      if (route.request().method() === 'POST') {
        return route.abort();
      }
      return route.fulfill({ json: { childCategories } });
    });
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('NetFail');
    await selectCategoryAndSub(page, 'Electronics', 'Smartphones');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.locator('text=Operation failed.')).toBeVisible({
      timeout: 10000,
    });
  });

  test('create request payload includes name, category and subcategory', async ({
    page,
  }) => {
    const captured = [];
    page.on('request', (request) => {
      if (
        request.url().includes('/api/child-category') &&
        request.method() === 'POST'
      ) {
        captured.push(request.postData());
      }
    });
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('PayloadCheck');
    await selectCategoryAndSub(page, 'Electronics', 'Smartphones');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Child category added successfully!'),
    ).toBeVisible({ timeout: 10000 });
    expect(captured.length).toBeGreaterThan(0);
    const body = String(captured[captured.length - 1] || '');
    expect(body).toContain('PayloadCheck');
    expect(body).toContain('cat1');
    expect(body).toContain('sub1');
  });

  test('save button shows Saving... and is disabled while submitting', async ({
    page,
  }) => {
    await page.route('**/api/child-category', (route) => {
      if (route.request().method() === 'POST') {
        return new Promise((resolve) => {
          setTimeout(() => {
            resolve(
              route.fulfill({
                status: 201,
                json: {
                  message: 'Child category created successfully',
                  childCategory: {},
                },
              }),
            );
          }, 800);
        });
      }
      return route.fulfill({ json: { childCategories } });
    });
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('SlowSave');
    await selectCategoryAndSub(page, 'Electronics', 'Smartphones');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.getByRole('button', { name: /Saving/i })).toBeVisible();
    await expect(
      page.locator('text=Child category added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe('ChildCategory - edit dialog', () => {
  mockAdminApi();

  test('opens edit dialog prefilled with child category data', async ({
    page,
  }) => {
    await editRow(page, 'Android Phones').click();
    await expect(page.locator('text=Edit Child Category')).toBeVisible();
    await expect(
      page.locator('text=Update the child category details.'),
    ).toBeVisible();
    await expect(page.getByPlaceholder('e.g. Smartphones')).toHaveValue(
      'Android Phones',
    );
    await expect(page.locator('img[alt="Android Phones"]')).toBeVisible();
  });

  test('edit dialog shows Active select and image preview', async ({
    page,
  }) => {
    await editRow(page, 'Android Phones').click();
    await expect(page.getByRole('dialog').getByText('Active')).toBeVisible();
    await expect(page.locator('img[alt="Preview"]')).toBeVisible();
    // Edit dialog has Category + Subcategory + Show on Home Page + Active selects
    await expect(page.locator('[data-slot="select-trigger"]')).toHaveCount(4);
  });

  test('edit child category without image shows no preview', async ({
    page,
  }) => {
    await expect(page.locator('text=Windows Laptops')).toBeVisible();
    await expect(page.locator('text=No Image')).toBeVisible();
    await editRow(page, 'Windows Laptops').click();
    await expect(page.locator('text=Edit Child Category')).toBeVisible();
    await expect(page.locator('img[alt="Preview"]')).toBeHidden();
  });

  test('updating child category shows toast and closes dialog', async ({
    page,
  }) => {
    await editRow(page, 'Android Phones').click();
    await page.getByPlaceholder('e.g. Smartphones').fill('Android Phones Pro');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(
      page.locator('text=Child category updated successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Edit Child Category')).toBeHidden();
  });

  test('edit cancel closes dialog without changes', async ({ page }) => {
    await editRow(page, 'Android Phones').click();
    await page.getByPlaceholder('e.g. Smartphones').fill('ShouldNotPersist');
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Edit Child Category')).toBeHidden();
    await expect(page.locator('text=ShouldNotPersist')).toBeHidden();
    await expect(page.locator('text=Android Phones')).toBeVisible();
  });

  test('changing category in edit resets the subcategory selection', async ({
    page,
  }) => {
    await editRow(page, 'Android Phones').click();
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.getByRole('option', { name: 'Clothing' }).click();
    await page.locator('[data-slot="select-trigger"]').nth(1).click();
    await expect(page.getByRole('option', { name: 'T-Shirts' })).toBeVisible();
    await expect(
      page.getByRole('option', { name: 'Smartphones' }),
    ).toBeHidden();
  });

  test('toggling Active to No and updating succeeds', async ({ page }) => {
    await editRow(page, 'Android Phones').click();
    await page.locator('[data-slot="select-trigger"]').nth(3).click();
    await page.getByRole('option', { name: 'No' }).click();
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(
      page.locator('text=Child category updated successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('update server error shows error toast and keeps dialog open', async ({
    page,
  }) => {
    await page.route('**/api/child-category/**', (route) => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({ status: 500, json: { message: 'update boom' } });
      }
      return route.fulfill({ json: { childCategories } });
    });
    await editRow(page, 'Android Phones').click();
    await page.getByPlaceholder('e.g. Smartphones').fill('FailUpdate');
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(page.locator('text=update boom')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=Edit Child Category')).toBeVisible();
  });

  test('update network failure shows operation failed toast', async ({
    page,
  }) => {
    await page.route('**/api/child-category/**', (route) => {
      if (route.request().method() === 'PUT') {
        return route.abort();
      }
      return route.fulfill({ json: { childCategories } });
    });
    await editRow(page, 'Android Phones').click();
    await page.getByRole('button', { name: /^Update$/i }).click();
    await expect(page.locator('text=Operation failed.')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('ChildCategory - delete', () => {
  mockAdminApi();

  test('opens delete confirmation dialog with child category name', async ({
    page,
  }) => {
    await deleteRow(page, 'Android Phones').click();
    await expect(page.locator('text=Confirm Delete')).toBeVisible();
    await expect(
      page.getByRole('dialog').getByText('Android Phones'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cancel$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Delete$/i })).toBeVisible();
  });

  test('cancel delete keeps the child category', async ({ page }) => {
    await deleteRow(page, 'Android Phones').click();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.locator('text=Confirm Delete')).toBeHidden();
    await expect(page.locator('text=Android Phones')).toBeVisible();
  });

  test('confirm delete removes child category and shows toast', async ({
    page,
  }) => {
    await deleteRow(page, 'Android Phones').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Child category deleted successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Android Phones')).toBeHidden();
  });

  test('delete persists after page reload', async ({ page }) => {
    await deleteRow(page, 'Android Phones').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Child category deleted successfully!'),
    ).toBeVisible({ timeout: 10000 });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('text=Android Phones')).toBeHidden();
  });

  test('delete server error shows failure toast and keeps row', async ({
    page,
  }) => {
    await page.route('**/api/child-category/**', (route) => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 404, json: { message: 'not found' } });
      }
      return route.fulfill({ json: { childCategories } });
    });
    await deleteRow(page, 'Android Phones').click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(
      page.locator('text=Failed to delete child category.'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Android Phones')).toBeVisible();
  });
});

test.describe('ChildCategory - pagination', () => {
  const manyChild = Array.from({ length: 15 }, (_, i) => ({
    _id: `cc${i + 10}`,
    name: `Child ${i + 10}`,
    image: null,
    category: { _id: 'cat1', name: 'Electronics' },
    subCategory: { _id: 'sub1', name: 'Smartphones' },
    isActive: true,
    showOnHomePage: false,
  }));

  mockAdminApi({ childCategoryList: manyChild });

  test('shows pagination controls when more than one page', async ({
    page,
  }) => {
    await expect(page.getByText('Page 1 of 2')).toBeVisible();
    const prev = page.locator('button:has(.lucide-chevron-left)');
    const next = page.locator('button:has(.lucide-chevron-right)');
    await expect(prev).toBeDisabled();
    await expect(next).toBeEnabled();
  });

  test('navigates to next page and updates button states', async ({ page }) => {
    await page.locator('button:has(.lucide-chevron-right)').click();
    await expect(page.getByText('Page 2 of 2')).toBeVisible();
    await expect(
      page.locator('button:has(.lucide-chevron-left)'),
    ).toBeEnabled();
    await expect(
      page.locator('button:has(.lucide-chevron-right)'),
    ).toBeDisabled();
  });

  test('changing rows per page resets to first page', async ({ page }) => {
    await page.locator('button:has(.lucide-chevron-right)').click();
    await expect(page.getByText('Page 2 of 2')).toBeVisible();
    await page.locator('[data-slot="select-trigger"]').click();
    await page.getByRole('option', { name: '5', exact: true }).click();
    await expect(page.getByText('Page 1 of 3')).toBeVisible();
  });

  test('searching while on page 2 hides pagination and shows match', async ({
    page,
  }) => {
    await page.locator('button:has(.lucide-chevron-right)').click();
    await expect(page.getByText('Page 2 of 2')).toBeVisible();
    await page.getByPlaceholder('Search child categories...').fill('Child 11');
    await expect(page.locator('text=Child 11')).toBeVisible();
    await expect(
      page.locator('button:has(.lucide-chevron-right)'),
    ).toBeHidden();
  });
});

test.describe('ChildCategory - empty and loading states', () => {
  test('shows empty state when no child categories', async ({ page }) => {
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
            permissions: ['child_category'],
          },
        },
      }),
    );
    await page.route('**/api/category', (route) =>
      route.fulfill({ json: { categories } }),
    );
    await page.route('**/api/sub-category', (route) =>
      route.fulfill({ json: { subCategories } }),
    );
    await page.route('**/api/child-category', (route) =>
      route.fulfill({ json: { childCategories: [] } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(page.locator('text=No child categories found.')).toBeVisible({
      timeout: 10000,
    });
  });

  test('shows loading indicator while fetching', async ({ page }) => {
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
            permissions: ['child_category'],
          },
        },
      }),
    );
    await page.route('**/api/category', (route) =>
      route.fulfill({ json: { categories } }),
    );
    await page.route('**/api/sub-category', (route) =>
      route.fulfill({ json: { subCategories } }),
    );
    // Delay the response so the loading state is observable.
    await page.route('**/api/child-category', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({ json: { childCategories } });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.animate-spin')).toBeVisible();
    await expect(page.locator('text=Android Phones')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('.animate-spin')).toBeHidden();
  });

  test('fetch error shows error toast and empty table', async ({ page }) => {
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
            permissions: ['child_category'],
          },
        },
      }),
    );
    await page.route('**/api/category', (route) =>
      route.fulfill({ json: { categories } }),
    );
    await page.route('**/api/sub-category', (route) =>
      route.fulfill({ json: { subCategories } }),
    );
    await page.route('**/api/child-category', (route) =>
      route.fulfill({ status: 500, json: { message: 'fetch boom' } }),
    );
    await page.goto(URL, { waitUntil: 'networkidle' });
    await expect(
      page.locator('text=Error fetching child categories.').first(),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=No child categories found.')).toBeVisible();
  });
});

test.describe('ChildCategory - authentication and authorization', () => {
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

  test('without required permission shows permission message', async ({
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
      page.locator('text=You do not have permission to access this section.'),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Child Category Management')).toBeHidden();
  });
});

test.describe('ChildCategory - edge cases', () => {
  mockAdminApi();

  test('long child category name is accepted', async ({ page }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page.getByPlaceholder('e.g. Smartphones').fill('A'.repeat(200));
    await selectCategoryAndSub(page, 'Electronics', 'Smartphones');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Child category added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('special characters in name are accepted', async ({ page }) => {
    await page.getByRole('button', { name: /Add Child Category/i }).click();
    await page
      .getByPlaceholder('e.g. Smartphones')
      .fill('Phones & Tablets (2026) #@!');
    await selectCategoryAndSub(page, 'Electronics', 'Smartphones');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(
      page.locator('text=Child category added successfully!'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('rapid open/close of add dialog does not break state', async ({
    page,
  }) => {
    const addBtn = page.getByRole('button', { name: /Add Child Category/i });
    for (let i = 0; i < 3; i++) {
      await addBtn.click();
      await expect(page.locator('text=Add New Child Category')).toBeVisible();
      await page.getByRole('button', { name: /^Cancel$/i }).click();
      await expect(page.locator('text=Add New Child Category')).toBeHidden();
    }
    await expect(page.locator('text=Android Phones')).toBeVisible();
  });

  test('null image field renders No Image without crashing', async ({
    page,
  }) => {
    await expect(page.locator('text=Windows Laptops')).toBeVisible();
    await expect(page.locator('text=No Image')).toBeVisible();
  });

  test('undefined category and subcategory fall back to N/A badges', async ({
    page,
  }) => {
    await page.route('**/api/child-category', (route) =>
      route.fulfill({
        json: {
          childCategories: [
            {
              _id: 'cc-nocat',
              name: 'NoCat',
              image: null,
              category: null,
              subCategory: null,
              isActive: true,
              showOnHomePage: false,
            },
          ],
        },
      }),
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('text=NoCat')).toBeVisible();
    await expect(page.locator('text=N/A').first()).toBeVisible();
  });
});
