
## JavaScript and JSX Specific Rules

These projects use JavaScript and JSX, not TypeScript.

### 1. Language Requirements
- Use `.js` and `.jsx` files according to existing project conventions.
- Do not introduce TypeScript, `.ts`, or `.tsx` files.
- Do not add TypeScript interfaces, types, or generics.
- Use JavaScript-native validation and defensive programming.
- Use PropTypes if the project already uses them or they are explicitly required.

### 2. Null and Undefined Safety
- Use optional chaining (`?.`) for potentially missing nested values.
- Use nullish coalescing (`??`) for appropriate fallback values.
- Validate arrays with `Array.isArray()`.
- Validate objects before accessing required properties.
- Never destructure potentially null or undefined values without a fallback or validation.

### 3. JavaScript Data Validation

Examples:

```jsx
const products = Array.isArray(data?.products)
  ? data.products
  : [];

const customerName = customer?.name ?? "Unknown";

const price = product?.price ?? 0;

const isValidProduct =
  product &&
  typeof product === "object" &&
  product._id &&
  typeof product.name === "string";
```

### 4. Avoid Unsafe Patterns

Never assume API data is valid.

Avoid:

```jsx
const { name, email } = user;

orders.map(order => order.total);

products[0].name;

const total = response.data.total;
```

Prefer:

```jsx
const name = user?.name ?? "Unknown";
const email = user?.email ?? "";

const safeOrders = Array.isArray(orders) ? orders : [];

const firstProductName = products?.[0]?.name ?? "N/A";

const total = response?.data?.total ?? 0;
```

Important: Required business data must be validated,
not silently replaced with misleading fallback values.

### 5. JavaScript Code Quality
- Avoid unnecessary `any`-like dynamic behavior.
- Use clear function parameters and return values.
- Handle rejected promises.
- Avoid empty catch blocks.
- Avoid implicit assumptions about object structures.
- Use consistent naming conventions.
- Keep business logic separate from JSX when appropriate.
