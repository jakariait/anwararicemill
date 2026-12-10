# Security Standards

Security requirements apply to frontend, backend, integrations, logs, deployment, and data handling.

## 1. Secrets and configuration
- Never commit secrets, API keys, passwords, tokens, private keys, certificates, or production `.env` files.
- Read secrets from environment variables or an approved secret manager.
- Never print secrets in logs, terminal output, error responses, screenshots, or documentation.
- If a secret is exposed, recommend rotation; deleting it from the latest commit alone is not sufficient.
- Keep frontend-exposed environment variables limited to values intended to be public.

## 2. Authentication
- Use the existing approved authentication design unless a change is requested.
- Verify token/session authenticity, expiry, issuer/audience where applicable, and required claims.
- Do not trust user IDs, roles, or permissions supplied by the browser without server-side verification.
- Use secure password hashing with an appropriate password-hashing algorithm; never store plaintext passwords.
- Do not place credentials or long-lived secrets in URLs.
- Handle logout, token expiry, refresh, and revocation consistently with the current design.

## 3. Authorization and multi-tenancy
- Enforce authorization on every protected backend operation.
- Check both role/permission and resource ownership.
- For multi-tenant data, scope every read, update, delete, export, and aggregate query to the authenticated tenant/business context.
- Never rely on hiding buttons or routes as access control.
- Deny by default when authorization cannot be established.
- Prevent insecure direct object reference (IDOR) vulnerabilities.

## 4. Input and API protection
- Validate and normalize body, params, query, headers, and uploaded files.
- Use allowlists for fields accepted by create/update endpoints.
- Prevent NoSQL/operator injection; never pass untrusted query objects directly into database filters.
- Apply rate limits to sensitive and abuse-prone endpoints.
- Configure CORS narrowly for known origins and required methods/headers.
- Set appropriate request body and upload size/type limits.
- Use safe output handling to reduce XSS risk.
- Protect state-changing cookie-authenticated requests against CSRF where applicable.

## 5. Data and privacy
- Return only fields required by the caller.
- Avoid exposing password hashes, reset tokens, internal notes, private contact details, or sensitive operational metadata.
- Do not log more personal data than necessary.
- Use TLS for network traffic and secure cookie flags where cookies are used.
- Define retention and deletion behavior for personal data and uploaded files.

## 6. Files and uploads
- Do not trust file extensions or browser-provided MIME types alone.
- Validate file size, type, and content as appropriate.
- Generate safe server-side filenames; prevent path traversal.
- Store uploads outside executable code paths where practical.
- Restrict access to private files and scan/process risky formats when required.

## 7. Database and operations
- Use least-privilege database and service credentials.
- Avoid exposing database ports publicly unless explicitly required and protected.
- Back up data before risky migrations or destructive maintenance.
- Do not run destructive production queries without explicit approval.
- Avoid leaking stack traces or infrastructure details to clients.
- Keep dependencies and runtimes reasonably patched.

## 8. Security review checklist
Before completing security-sensitive work, check:
- Authentication and authorization on the server
- Tenant/resource isolation
- Input validation and mass assignment
- Injection and output encoding
- Rate limiting and abuse controls
- Secret handling and logging
- Error response information disclosure
- Upload and file access controls
- Tests for denied as well as permitted access
