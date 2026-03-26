# AGENTS.md

## Cursor Cloud specific instructions

### Project overview

Recepto (LiveIntent Panel) is a React 18 + TypeScript + Vite frontend SPA for lead management and marketing automation. There is no backend in this repo — all API calls go to an external backend via `VITE_API_URL`. Authentication uses AWS Cognito via Amplify SDK.

- **Product context:** When confused about what the product does, what features exist, or where code lives for a feature, see `.cursor/rules/product-context.mdc`.
- **Confusing code patterns:** When confused about naming, routes, types, or legacy patterns, see `.cursor/rules/codebase-confusion.mdc`.
- **Refactoring plans:** For agent-parallel refactoring (naming, IDs, routes, hooks, component splits), see `.cursor/REFACTORING_PLANS.md`.

### Key commands

See `package.json` scripts. Quick reference:

| Task | Command |
|------|---------|
| Install deps | `pnpm install` |
| Dev server | `pnpm dev` (port 5173) |
| Build (dev) | `pnpm build:dev` |
| Build (prod) | `pnpm build:prod` |
| Format check | `pnpm format:check` |
| Format fix | `pnpm format` |
| Lint | `pnpm lint` |

### Non-obvious caveats

- **`amplify_outputs.json` is required but gitignored.** Before building or running the dev server, create a dummy file: `echo "{}" > src/app/services/amplify/amplify_outputs.json`. Without it, TypeScript compilation and Vite will fail with a missing module error. The CI workflow also creates this dummy file.
- **`pnpm lint`** may report remaining errors/warnings (oxlint). Many have been fixed (no-unused-vars on catch params, no-case-declarations, no-explicit-any in key files). CI does not run `pnpm lint` — it only runs `pnpm format:check` and `pnpm build:dev`.
- **Dashboard login in dev.** Auth tokens (`access_token`, `refresh_token`) are stored in `localStorage`. To bypass login without a backend, inject valid tokens via the browser console: `localStorage.setItem("access_token", "<jwt>")` and `localStorage.setItem("refresh_token", "<jwt>")`, then reload.
- **Package manager is pnpm.** Use `pnpm` for installs, scripts, and lockfile updates (not `npm` or `yarn`).
- **No automated tests exist.** There are no test files or test framework configured in this repo.
- **Pre-commit hook** runs `pnpm run lint-staged` (which runs `prettier` formatter on `src/**/*`) and `pnpm run build:dev`. Both must pass before a commit goes through.
- **`.env` file** should be created from `.env.example`. All `VITE_*` variables are optional for dev server startup but required for corresponding features (auth, analytics, payments, etc.).
