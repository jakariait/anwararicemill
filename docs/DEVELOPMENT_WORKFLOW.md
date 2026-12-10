# Development Workflow

## 1. Classify the task
Identify whether the task is:
- Feature: new user-visible capability
- Bug: existing behavior is incorrect
- Refactor: internal structure changes without intended behavior change
- Maintenance: dependency, configuration, performance, or operational work
- Security: vulnerability or protection improvement

Do not treat a bug fix as permission for a broad refactor.

## 2. Discover before editing
1. Read root `AGENTS.md` and relevant documentation.
2. Inspect `git status` and preserve pre-existing user changes.
3. Inspect package scripts, dependencies, and runtime versions.
4. Trace the affected flow from UI/request through business logic to persistence/integrations.
5. Find callers, related tests, and error-handling paths.
6. Confirm expected behavior from code, tests, docs, or the user. Ask if a critical requirement is ambiguous.

## 3. Plan
For complex or risky tasks, provide:
- Current behavior / problem
- Expected behavior
- Root cause or assumptions still to verify
- Files/modules likely to change
- Data/API compatibility considerations
- Test and verification plan

Do not over-plan a one-line, low-risk change.

## 4. Implement
- Make small, coherent changes.
- Follow `CODING_STANDARDS.md` and existing architecture.
- Keep unrelated formatting and refactoring out of the diff.
- Preserve existing public behavior unless the task requires a change.
- Validate inputs and authorization at the correct server boundary.
- Consider empty, invalid, duplicate, concurrent, and failure cases.
- Update tests alongside behavior changes.
- Do not modify production data or deploy unless explicitly authorized.

## 5. Verify
Run checks relevant to the change, using scripts that actually exist:
1. Focused unit/integration tests
2. Lint and formatting checks
3. Type checks, if configured
4. Build
5. Relevant manual/API checks, where safe

If a check cannot run, state why. Do not substitute a guess for a test result.

## 6. Review the diff
Inspect `git diff` and verify:
- Only intended files changed
- No secrets, debug statements, temporary bypasses, or generated noise
- No accidental API/schema/config changes
- Error handling and authorization remain correct
- Existing user changes remain untouched
- Documentation reflects meaningful changes

## 7. Completion report
Use this format:

### Summary
- [What changed and why]

### Files changed
- [Path] — [purpose]

### Verification
- [Command] — PASS/FAIL/NOT RUN
- Include meaningful output or failure reason.

### Risks / follow-up
- [Known limitations, migration needs, or remaining work]
- Write `None identified` only when you have actually reviewed for risks.

## 8. Database and deployment changes
Before proposing a migration, index change, destructive operation, or deployment:
- Identify affected data and compatibility risks.
- Determine whether the change is backward-compatible.
- Provide backup/rollback considerations.
- Require explicit user approval before destructive production operations or deployment.
