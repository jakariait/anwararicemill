# AI Engineering Standards Pack

Reusable Markdown instructions for Kilo Code and OpenCode in JavaScript/TypeScript projects, especially React + Node.js + Express + MongoDB (MERN).

## Included
- `AGENTS.md` — shared agent entry point and non-negotiable workflow
- `docs/PROJECT.md` — project-specific architecture and business context template
- `docs/CODING_STANDARDS.md` — coding conventions for React, Node.js, Express, and MongoDB
- `docs/DEVELOPMENT_WORKFLOW.md` — discovery, planning, implementation, verification, and review
- `docs/DEBUGGING.md` — evidence-based debugging process
- `docs/SECURITY.md` — authentication, authorization, tenant isolation, API and data security
- `docs/TESTING.md` — testing strategy and reporting
- `CHANGELOG.md` — meaningful project change history
- `kilo.jsonc.example` and `opencode.json.example` — optional configuration examples

## Install in a project
1. Copy `AGENTS.md`, `CHANGELOG.md`, and the `docs/` folder into the repository root.
2. Fill in `docs/PROJECT.md` using the actual codebase. Remove irrelevant examples and placeholders.
3. Review the standards and adjust any rules that conflict with your established project architecture.
4. Optionally merge the relevant example config into your existing Kilo/OpenCode configuration. Do not overwrite existing settings.
5. Start a fresh agent session and ask it to summarize the instructions it will follow.

## Important
- `AGENTS.md` is the common instruction entry point. Keep it concise.
- The other Markdown files are supporting references. Configure them as additional instructions if desired, or tell the agent to read the relevant files for each task.
- Do not blindly paste the example commands, stack details, ports, or environment variables into a real project. Verify them first.
- These files guide agent behavior; they do not replace code review, tests, backups, access controls, or human approval for production operations.
# anwararicemill
