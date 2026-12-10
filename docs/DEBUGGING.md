# Debugging Standard

## 1. Objective
Fix the underlying cause, not merely the visible symptom. Do not hide errors with arbitrary delays, broad catches, disabled validation, or weakened security.

## 2. Reproduce and define
Capture:
- Exact error message and stack trace
- Expected versus actual behavior
- Steps to reproduce
- Environment (local/staging/production), runtime and relevant versions
- Whether the issue is consistent or intermittent
- Recent related changes, if known

Do not ask for information already present in logs or repository files.

## 3. Trace the failing path
Follow the complete flow as relevant:
- UI event and component state
- Network request, payload, headers, and response
- Route and middleware
- Controller/service/business logic
- Database query/schema/index
- External API, cache, queue, or filesystem
- Deployment/runtime configuration

Use targeted logging or safe diagnostics. Never log passwords, tokens, full payment details, or unnecessary personal data.

## 4. Form and test hypotheses
- Identify the first point where actual behavior diverges from expected behavior.
- Separate confirmed facts from hypotheses.
- Test the most likely causes with the smallest safe experiment.
- Check null/undefined values, type mismatches, race conditions, stale state, permissions, timeouts, and environment differences where relevant.
- Inspect recent changes only as evidence, not as proof of cause.

## 5. Implement the fix
- Prefer the smallest change that corrects the root cause.
- Preserve intended behavior and API compatibility.
- Add regression coverage for the reproduced case when practical.
- Do not add silent fallbacks that conceal invalid state.
- Do not retry non-idempotent operations blindly.

## 6. Verify
- Reproduce the original failure before the fix when feasible.
- Confirm the failing case now passes.
- Test relevant neighboring and edge cases.
- Run applicable lint, type-check, tests, and build.
- Inspect logs for new errors.
- State what could not be verified.

## 7. Production incident safety
- Do not run destructive commands or modify production data without explicit authorization.
- Prefer read-only inspection first.
- Preserve logs and evidence before cleanup or restart.
- Explain user impact, mitigation, root cause (if confirmed), fix, and prevention.
- Do not claim a production issue is resolved without a real post-fix verification.
