# Testing Standards

## 1. Principles
- Test behavior and outcomes, not private implementation details.
- Add regression tests for bug fixes where practical.
- Test permission-denied paths as well as successful paths.
- Keep tests deterministic; avoid depending on real production services or data.
- Do not change or delete a failing test merely to make the suite green without understanding the failure.

## 2. Test levels
Choose the smallest useful set of tests:
- Unit: isolated functions, utilities, validators, and business rules
- Integration: API routes, middleware, database interactions, and service boundaries
- Component: frontend interaction, states, and accessibility
- End-to-end: critical user journeys across the application

Use the testing framework already configured. Do not add a new framework without a clear reason.

## 3. Backend/API coverage
For changed endpoints, consider:
- Valid request and expected response
- Missing, malformed, and boundary-value inputs
- Unauthenticated request
- Authenticated but unauthorized request
- Resource belonging to another user/tenant
- Missing resource
- Duplicate or repeated request
- Database or external-service failure
- Pagination/filtering/sorting behavior where applicable

Verify status codes, response shape, and that unauthorized operations do not mutate data.

## 4. Frontend coverage
For changed UI, consider:
- Initial/loading state
- Successful data state
- Empty state
- API/network error state
- Form validation and submission
- Disabled/loading button behavior
- Permission-based presentation
- Keyboard and accessible interaction
- Responsive behavior where layout changes

## 5. Data and integration safety
- Use isolated test databases or controlled fixtures.
- Never point automated tests at production data.
- Mock external services at the boundary when appropriate.
- Clean up test data reliably.
- Test retries and timeouts carefully, especially for non-idempotent operations.

## 6. Commands and reporting
Inspect `package.json` and CI configuration to find actual commands. Common examples (not guaranteed to exist):
```bash
npm test
npm run lint
npm run build
```

Report each check as:
- `PASS` — command ran and passed
- `FAIL` — command ran and failed; include relevant failure
- `NOT RUN` — not executed; explain why

Never state that tests pass based only on code inspection.
