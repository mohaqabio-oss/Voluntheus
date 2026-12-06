<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Voluntheus 2.0 — Permanent Engineering Rules

These rules are **mandatory and permanent** for all engineers and AI agents contributing to Voluntheus 2.0. Never bypass or weaken any rule below.

## 1. 100% Modern Standard Arabic & Strict RTL (`dir="rtl"`)
- All user-facing UI copy—including navigation items, page titles, buttons, form labels, placeholders, status badges, empty states, validation/error messages, and notifications—MUST be written in **100% Modern Standard Arabic (العربية الفصحى المعاصرة)** with `dir="rtl"`.
- **Zero English leakage** in user-facing labels:
  - Do NOT mix bilingual labels (e.g., never write `"Submit Work (تسليم العمل)"` or `"Task Rejected"`).
  - Do NOT render raw Prisma enum keys (e.g., `IN_PROGRESS`, `ASSIGNED`, `PENDING`) directly in the UI; always map them to Arabic labels.
  - Keep code identifiers, file paths, and internal logs in English, while keeping 100% of rendered UI text strictly Arabic.

## 2. Calm Executive UI (Unified Light Mode)
- Enforce a single, cohesive **Calm Executive Light Theme** across the entire dashboard:
  - **Canvas background:** `#F8FAFC`
  - **Card / elevated surfaces:** `#FFFFFF`
  - **Borders & dividers:** `#E2E8F0`
  - **Primary typography:** `#0F172A`
  - **Primary accent (Teal):** `#0D9488`
- **NEVER** mix hardcoded dark surfaces (`bg-slate-950`, `bg-slate-900`, dark gradient banners, or inconsistent `dark:*` sections) into light dashboard pages. Every layout shell, header, sidebar, modal, and page surface must adhere to the unified light design system.

## 3. Responsive-First Architecture (Desktop, Tablet & Mobile)
- Every page, modal, and workflow must be responsive-first across all three breakpoints:
  - **Desktop (`>= 1024px`):** Executive RTL sidebar navigation with structured multi-column workspaces.
  - **Tablet (`768px–1023px`):** Adaptive grid layouts and responsive spacing without overflow.
  - **Mobile (`< 768px`):** Fixed **Bottom Navigation bar** + **RTL right-side drawer** (sliding in from the right edge, never `left-0` / `-translate-x-full`) + **stacked mobile card views** instead of wide horizontal-scrolling tables.

## 4. Security, RBAC & Multi-Tenancy Isolation
- **NEVER** trust client-supplied `userId`, `volunteerId`, `reviewerId`, `authorId`, or `teamId` parameters in Server Actions or API routes.
- Always derive the authenticated actor from the server session and enforce role & team membership checks through centralized guards in `lib/auth-guards.ts`.
- Scope every tenant-bound database query (`findMany`, `findUnique`, `update`, `delete`) to the verified `teamId` / `userId` to prevent IDOR and cross-tenant data exposure.
- **Every mutation** (Server Actions and mutating API routes) MUST validate and parse all input payloads using **`zod`** before executing any business logic or database query.

## 5. Hostinger Production Stability & Rate-Limit Prevention
- Preserve Hostinger shared-hosting stability settings in `next.config.mjs`:
  - `experimental.cpus: 1`
  - `experimental.workerThreads: false`
  - Configured `experimental.staleTimes`
- Always set `prefetch={false}` on all dashboard `<Link>` components to prevent burst background prefetching and `429 Too Many Requests` rate limits on Hostinger.

## 6. Pure Reads (Zero Database Writes Inside GET / Read Functions)
- **NEVER** perform database writes (`create`, `update`, `upsert`, `delete`, auto-seeding, or on-the-fly certificate/record creation) inside `GET` API handlers, React Server Component renders, `generateMetadata`, or read-only Server Actions.
- All state changes must occur exclusively inside explicit, authenticated, `zod`-validated mutations or dedicated seed/migration scripts.

## 7. Strict TypeScript Enforcement
- Run `npx tsc --noEmit` after **every** task and resolve all TypeScript errors before completing the task.
- **NEVER** re-enable `typescript: { ignoreBuildErrors: true }` in `next.config.mjs`.

