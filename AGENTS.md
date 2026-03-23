# AGENTS.md

## Cursor Cloud specific instructions

### Project overview

This repository contains an **LDCT Lung Cancer Case Management System** (LDCT 肺癌個案管理系統) prototype. The only runnable product lives under `prototypes/ldct-ui/` — a Vue 3 + TypeScript SPA built with Vite and mocked entirely in-browser via MSW (Mock Service Worker). There is **no backend, database, or Docker infrastructure**.

### Running the dev server

```bash
cd prototypes/ldct-ui
npm run dev          # starts Vite on http://localhost:5173
```

Pass `--host 0.0.0.0` if you need the server accessible outside localhost.

MSW automatically intercepts all `/api/*` requests in the browser with 42 fixture cases — no additional setup required.

### Type checking / linting

There is no separate ESLint config in this project. Type checking is done via `vue-tsc`:

```bash
cd prototypes/ldct-ui
npx vue-tsc -b       # type-check only
npm run build         # type-check + production build
```

### Key pages

| Route | Page | Description |
|---|---|---|
| `/worklist` | 工作清單 | Patient case list with filters |
| `/cases/:id` | 個案詳情 | Case detail (demographics, exams, nodules, follow-up, etc.) |
| `/dashboard` | KPI 儀表板 | Key performance indicators |

### Notes

- Node.js >= 20 is required (see `engines` in `package.json`).
- The project uses **npm** as the package manager (lockfile: `package-lock.json`).
- The OpenSpec workflow files under `.claude/`, `.github/`, and `openspec/` are design/planning artifacts — not runtime dependencies.
