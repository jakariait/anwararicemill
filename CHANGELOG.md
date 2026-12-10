# Changelog

Record meaningful, user- or operator-relevant changes. Keep entries concise and newest first.

Use the format below. Do not record every trivial formatting edit.

## [Unreleased]

### Added
- `docs/FRONTEND_STANDARDS.md` referenced from `AGENTS.md` (workflow + frontend rules) for all frontend/JSX work.
- `docs/PROJECT.md` repository map expanded with real `frontend/src/` layout (pages, components, ui, dashboard, store, lib, utils), `backend/__mocks__`, `backend/tests`, `frontend/scripts`, and backend utility scripts.

### Changed
- `AGENTS.md` frontend rules now state React + JavaScript/JSX only (no TypeScript) and point to `docs/FRONTEND_STANDARDS.md`.
- `kilo.jsonc.example` now includes a project-tailored `permission` block (secret/lockfile/generated-output protection; source edits allowed).

### Fixed
- 

### Security
- `kilo.jsonc.example` denies read/edit of `.env*`, `*.pem`, `*.key`, lockfiles, `node_modules`, uploads, and build output to reduce secret/exposure risk.

### Migration / Operations
- 

### Known issues (documentation)
- `frontend/pw.preview.config.js` hardcodes `testDir` to a non-existent path (`/Users/jakaria/Desktop/ClothingEcommerce/frontend/e2e`); preview E2E runs will not find specs until corrected to `./e2e`.

---

## Entry guidelines
- Include date (`YYYY-MM-DD`) when recording a completed release or grouped change.
- Mention affected feature/API/data model when useful.
- Document breaking changes, required environment variables, migrations, index changes, and deployment steps.
- Never include secret values, personal data, or credentials.
- Do not claim a change is deployed unless deployment was confirmed.
