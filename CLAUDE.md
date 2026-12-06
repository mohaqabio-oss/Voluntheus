@AGENTS.md

# Voluntheus 2.0 — Strict Engineering Directives

Always follow every rule in `AGENTS.md` (imported above). Summary of non-negotiable constraints:

1. **100% Modern Standard Arabic & RTL (`dir="rtl"`):** Zero English leakage in any user-facing UI labels, buttons, badges, placeholders, or errors. Never render raw enum keys.
2. **Calm Executive UI (Unified Light Mode):** `#F8FAFC` canvas, `#FFFFFF` surfaces, `#E2E8F0` borders, `#0F172A` primary text, `#0D9488` primary teal accent. Never mix hardcoded `bg-slate-950` / dark surfaces into light pages.
3. **Responsive-First Design:** Support Desktop (`>= 1024px`), Tablet (`768px–1023px`), and Mobile (`< 768px` with Bottom Nav, RTL right-side drawer, and stacked mobile cards instead of wide horizontal tables).
4. **Security & Multi-Tenancy:** Never accept/trust `userId`, `reviewerId`, or `teamId` from client arguments without server-side session & membership verification via `lib/auth-guards.ts`. Validate every mutation input with `zod`.
5. **Hostinger Stability:** Keep `cpus: 1`, `workerThreads: false`, `experimental.staleTimes`, and `prefetch={false}` on all dashboard `<Link>` components to avoid `429` rate limits.
6. **Pure Reads:** Never perform database writes inside `GET` routes, RSC renders, `generateMetadata`, or read-only functions.
7. **Type Safety:** Run `npx tsc --noEmit` after every task and never re-enable `typescript: { ignoreBuildErrors: true }`.

