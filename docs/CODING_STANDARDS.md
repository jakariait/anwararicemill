# Coding Standards

These are defaults. Existing repository conventions take precedence unless they are unsafe or explicitly being changed.

## 1. General
- Prefer readable, straightforward code over clever abstractions.
- Use descriptive names; avoid unexplained abbreviations.
- Keep functions focused and limit hidden side effects.
- Reuse existing utilities and patterns; avoid premature abstraction.
- Remove dead code only when it is clearly safe and within scope.
- Keep formatting consistent with the repository's formatter/linter.
- Do not suppress lint/type errors without explaining why and narrowing the suppression.

## 2. JavaScript and TypeScript
- Follow the language already used in the affected area; do not migrate files incidentally.
- Prefer `const`; use `let` only when reassignment is needed.
- Handle nullable/optional values explicitly.
- Avoid `any` in TypeScript; use a proper type or `unknown` with narrowing.
- Avoid unsafe type assertions and non-null assertions unless justified.
- Do not swallow errors with empty `catch` blocks.
- Avoid floating promises; await or explicitly handle them.

## 3. React
- Use functional components and existing project conventions.
- Keep components focused; extract shared UI only when reuse or clarity justifies it.
- Keep state as close as practical to where it is used.
- Derive values during render instead of duplicating them in state.
- Use `useEffect` for synchronization with external systems, not as a general data-flow mechanism.
- Give list items stable keys based on identity, not array indexes when items can reorder.
- Avoid unnecessary memoization; use memoization when there is a demonstrated or clear performance benefit.
- Clean up subscriptions, listeners, and ongoing requests where required.
- Provide accessible labels and semantic controls.
- Preserve loading, empty, error, success, and disabled UI states.

## 4. API calls and frontend state
- Follow the existing API client and authentication pattern. Do not introduce interceptors or a new client architecture without approval.
- Do not hardcode secrets or private server URLs in browser code.
- Avoid duplicate requests and stale-response races.
- Handle non-2xx responses and network failures.
- Keep server state and local UI state conceptually separate.
- Do not assume a successful request means the user is authorized to perform every subsequent action.

## 5. Node.js and Express
- Keep route registration, middleware, controllers, services, and persistence responsibilities consistent with the project.
- Use centralized async error handling if the project has it.
- Validate request body, params, and query before business logic.
- Set appropriate status codes; do not return success for failed operations.
- Use explicit allowlists for writable fields.
- Avoid blocking synchronous filesystem or CPU-heavy operations in request handlers.
- Set request size limits and upload constraints appropriate to the feature.
- Do not expose internal error details to clients.

## 6. MongoDB and Mongoose
- Inspect existing schemas, indexes, hooks, and query patterns before changing models.
- Validate data at both request boundaries and schema level where appropriate.
- Use `.select()` to avoid returning unnecessary or sensitive fields.
- Use `.lean()` for read-only queries when compatible with the required behavior.
- Avoid unbounded queries; paginate lists.
- Use indexes based on measured/known query patterns, not speculation.
- Consider index build cost and deployment impact for large collections.
- Avoid sequential database calls when they are independent, but do not parallelize dependent writes.
- Use transactions for multi-document atomicity when supported and correctly configured.
- Do not change schema defaults, required fields, or deletion behavior without checking existing data and callers.

## 7. API design
- Preserve established endpoint naming and response conventions.
- Validate inputs and reject invalid values clearly.
- Use consistent pagination, filtering, sorting, and error formats.
- Make retry behavior safe for operations that may be repeated.
- Avoid returning entire database documents by default.
- Document breaking changes and update frontend callers together.

## 8. UI and styling
- Reuse the current design system, theme, spacing, and responsive breakpoints.
- Avoid mixing styling systems in a component without a clear reason.
- Do not use arbitrary hardcoded dimensions where responsive layout is expected.
- Ensure forms show validation feedback and prevent accidental repeated submission.
- Preserve keyboard navigation and visible focus states.

## 9. Dependencies and configuration
- Check whether an existing dependency already solves the problem.
- Verify compatibility with the project's runtime and package versions.
- Avoid upgrading unrelated packages.
- Never commit `.env` files, credentials, private keys, tokens, or production dumps.
- Keep environment-specific configuration outside source code.

## 10. Performance
- Optimize measured or clearly expensive paths; avoid speculative complexity.
- Avoid N+1 database calls and unbounded payloads.
- Use pagination and appropriate projections.
- Avoid unnecessary frontend renders, large initial bundles, and duplicate network calls.
- Add caching only with a clear invalidation and correctness strategy.
