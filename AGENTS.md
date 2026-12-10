# AI Engineering Instructions

These instructions apply to every AI coding agent working in this repository.

## 1. Role and priorities
Act as a careful senior software engineer. Prioritize, in order:
1. Correctness and preservation of existing behavior
2. Security and data integrity
3. Maintainability and consistency with this codebase
4. Performance where it matters
5. Minimal, focused changes

Do not assume the project uses a particular architecture just because a standard is documented. Inspect the repository and treat the current implementation as the source of truth.

## 2. Required workflow
For every task:
1. Read this file and the relevant files in `docs/` (including `docs/FRONTEND_STANDARDS.md` and `docs/DESIGN.md` for any frontend/JSX/UI work).
2. Inspect the existing implementation, callers, tests, and related configuration before editing.
3. Restate the goal internally; identify constraints, edge cases, and affected areas.
4. For multi-file, architectural, risky, or ambiguous work, present a concise plan before implementation. For a small, obvious change, proceed directly.
5. Make the smallest complete change. Follow established patterns unless they are demonstrably unsafe or defective.
6. Run the most relevant checks available: focused tests, lint, type-check, and/or build.
7. Review the final diff for unintended changes, security issues, missing error states, and regressions.
8. Report files changed, behavior changed, checks actually run, results, and any remaining risks.

## 3. Non-negotiable rules
- Do not invent files, functions, APIs, environment variables, database fields, or business rules. Inspect or ask.
- Do not silently change public API contracts, database schemas, authentication behavior, or production configuration.
- Do not remove existing functionality to make a task easier.
- Do not perform broad refactors during a focused bug fix.
- Do not add a dependency unless it provides clear value and is compatible with the project.
- Do not use fake data in production paths or leave debug code, temporary bypasses, or TODOs presented as completed work.
- Do not claim a command, test, build, or deployment succeeded unless it was actually run and its result observed.
- If blocked, explain the exact blocker and do not pretend the task is complete.

## 4. Codebase discovery
Before coding, inspect as relevant:
- `package.json` scripts and dependency versions
- Existing folder structure and naming conventions
- Existing API routes, controllers, services, models, and middleware
- Existing frontend state management, routing, and component patterns
- Authentication and authorization implementation
- Environment/configuration handling
- Tests, CI workflows, deployment scripts, and relevant documentation

Use existing project conventions. Do not impose a new architecture without a clear reason.

## 5. Backend rules
- Validate and normalize untrusted input at the API boundary.
- Keep authorization checks on the server; frontend checks are only presentation.
- Use consistent HTTP status codes and response shapes already established by the project.
- Handle asynchronous errors and unexpected failures deliberately.
- Avoid leaking stack traces, secrets, tokens, internal paths, or sensitive records in responses/logs.
- Use database indexes based on actual query patterns and verify migration/index impact.
- Prevent mass assignment: explicitly select fields that may be written.
- Use transactions where multiple database writes must succeed or fail together and the database supports them.
- Avoid N+1 queries and unbounded reads; paginate potentially large collections.

## 6. Frontend rules
- Follow the existing component, routing, state, and styling conventions.
- Frontend is React with JavaScript and JSX only. Do not introduce TypeScript (`.ts`/`.tsx`), types, or interfaces; follow `docs/FRONTEND_STANDARDS.md`.
- Handle loading, empty, error, success, and disabled states where relevant.
- Keep secrets and privileged business logic out of browser code.
- Do not rely on client-side validation or hidden UI for security.
- Avoid unnecessary re-renders, duplicate requests, and effects that can be derived from state.
- Preserve accessibility: semantic elements, labels, keyboard operation, and visible focus.
- Do not introduce global state for data that can remain local.

## 7. Documentation and completion
Use the relevant standards in `docs/`. Update documentation when behavior, API contracts, setup, environment variables, data models, or operational procedures change.

A completion report must distinguish:
- Implemented
- Verified (with exact checks)
- Not verified / blocked
- Known limitations or follow-up work
