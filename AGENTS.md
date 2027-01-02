# Agent Guidelines — Talent IQ

## PR Review Workflow

All pull requests must be reviewed by automated tooling before merging to `main`.

### Sourcery

Sourcery reviews pull requests in this repository. After opening or pushing to a pull request, wait for the `Sourcery review` check to finish, read its summary, and follow the `<agent_instructions>` in it. Do not skip it just because it is pending; only carry on without it if the review is blocked or unavailable (for example, the check never starts or the integration is disabled), and report that.

### CodeQL

CodeQL runs on every push/PR to `main`. Results appear as the `CodeQL / Analyze` status check. It must pass before a PR can be merged.

### CI

The `CI / Lint & Typecheck` workflow runs on every push/PR. It must pass before a PR can be merged.

## Branch Protection (main)

- `CI / Lint & Typecheck` — required
- `CodeQL / Analyze` — required
- 1 approving pull request review required
- Dismiss stale reviews on new commits
- Linear history required
- No force pushes or deletions to `main`

## Commit Message Convention

Use conventional commits: `<type>(<scope>): <subject>`

Allowed types: `build`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, `test`, `chore`

Example: `feat(sessions): add join endpoint`

Validated by the `commit-msg` Husky hook.

## Pre-Commit Hooks

- `pre-commit`: runs `prettier --write` on staged files
- `commit-msg`: validates conventional commit format on first line

## Known Issues to Address (in separate PRs)

### Security & Access Control (critical)

- [ ] IDOR on `getSessionById` — no authorization check (`backend/src/controllers/sessionController.ts:92`)
- [ ] No rate limiting on `/execute`
- [ ] No security headers (helmet/CSP/frame-options)
- [ ] `AI_SECRET_KEY` doubles as unauthenticated exec bypass
- [ ] New Clerk user → 404 race condition before Inngest webhook syncs
- [ ] Rotate real secrets in local `.env` files

### Data & Logic Bugs (high)

- [ ] Broken sort: `created_at` vs Mongoose `createdAt` (`sessionController.ts:56,83`)
- [ ] Wrong field: UI reads `session.problem`, API returns `problemTitle`
- [ ] Broken link: `/session/:id` vs router `/sessions/:id`
- [ ] Invalid language → uncaught 500 instead of clean 400
- [ ] No rollback: Stream resource creation fails but session persisted
- [ ] Partial cleanup: video call deletion fails → chat channel orphaned
- [ ] Java offered in frontend but disabled in backend

### Reliability & Code Quality (medium)

- [ ] Fragile `protectExecutionRoute` accessing `protectRoute[1]` by index
- [ ] `useSessionById` polls every 5s
- [ ] `setState` synchronously in `useEffect` — 3 errors
- [ ] Missing effect dependencies
- [ ] `FloatingChatbotWidget` defined but never imported
- [ ] Homepage typos ("platoform", "collaboratig", "mutltiple")
