# Elite PokeDex - Agent Instructions

## Repository reality
- Two independent npm projects, not an npm-workspaces monorepo.
- Frontend: pokedex-frontend/ (React 19, Vite 6, TypeScript, React Router 7, Apollo Client 3, Zustand 5, SCSS Modules, motion/react, Tiptap).
- Backend: pokedex-backend/ (Node.js >=22.15.0, Express 4, Apollo Server 5, GraphQL 16, Prisma 5, PostgreSQL).
- Database contract: pokedex-backend/prisma/schema.prisma. GraphQL contract: pokedex-backend/src/graphql/typeDefs.ts and resolvers.ts.
- Source of Pokemon data: PokeAPI. Binary Pokemon/item assets live under pokedex-backend/public/images; they are not interchangeable with database records.
- Follow the versions and imports in each package.json and lockfile. The frontend uses SCSS Modules and the backend uses Apollo Server.

## Project skills
Load relevant OpenCode project skills from .opencode/skills:
- pokedex-ui-ux: React routing, layouts, SCSS, Apollo, accessibility and performance.
- pokedex-api-security: GraphQL, authentication/authorization, Express and Prisma.
- pokedex-data-sync: PokeAPI sync, model IDs, game-version correctness and WebP assets.
- pokedex-quality-release: verification, risk-controlled changes and deploy readiness.
Mention the skill ID explicitly if it is not auto-loaded.

## Codex design skills

Codex discovers repository skills under `.agents/skills/`. Use `$elite-pokedex-design-system` as mandatory context for all Elite Pokédex frontend design and visual work. The approved project guidance takes precedence over generic stylistic recommendations in the external skills.

| Task | Skills |
| --- | --- |
| Build a new page | `$frontend-design`, `$elite-pokedex-design-system` |
| Redesign an existing page | `$frontend-design`, `$ui-ux-pro-max`, `$elite-pokedex-design-system` |
| UX review | `$ui-ux-pro-max`, `$elite-pokedex-design-system` |
| Accessibility audit | `$ui-ux-pro-max`; include the project design skill for frontend changes or visual review |
| Design token changes | `$elite-pokedex-design-system`, `$ui-ux-pro-max` |
| Visual QA | Use the relevant design skills for the surface and checks under review |

See [Design System](docs/DESIGN_SYSTEM.md), [UI/UX Guidelines](docs/UI_UX_GUIDELINES.md) and [Release checklist](docs/REDESIGN_PLAN.md). Use the implemented token names and check both themes at desktop, tablet and mobile widths.

## Working rules
1. Inspect current code and git status before edits. Make a short risk-ranked plan, then implement in small coherent changes. No blind rewrite.
2. Preserve existing user accounts, favorites, teams, walkthrough content, Pokemon records and image files. Never run destructive schema/seed/sync operations on a real or production database without explicit permission, backup and rollback.
3. Treat all frontend-provided identities as untrusted. All user-specific writes require server-side identity. CMS writes require proven authorization; never substitute a hardcoded user ID.
4. Never put database URLs, JWT secrets, API keys or tokens in Git, client bundles, logs or sample credentials. Use env examples with placeholders only.
5. Change GraphQL SDL, resolvers, services, frontend operations and types together when changing an API contract.
6. Prefer focused bug fixes and regression tests over unnecessary framework migrations. Match SCSS Modules conventions; do not add MUI/Tailwind based only on README prose.
7. Asset changes must retain old URLs or provide validated migration. Use stable local WebP paths; check filesystem persistence in hosting targets.
8. Do not claim tests or deployments passed unless commands were actually run and results observed. Report remaining gaps.

## Local verification (commands run within each package)
Frontend: cd pokedex-frontend && npm ci && npm run lint && npm run build
Backend: cd pokedex-backend && npm ci && npx prisma generate && npm run build
Both packages include an npm test script. Run it in the affected package and label integration gaps explicitly.
Use DATABASE_URL only for operations that truly require a database. Do not issue prisma db push, prisma migrate, seed, sync, truncate or delete commands as a routine check.

Run the real HTTP suite with `npm run test:integration` against a disposable loopback `pokedex_security_test` database. Follow [Security](docs/SECURITY.md), [Deployment](docs/DEPLOYMENT.md) and the [Release checklist](docs/RELEASE_CHECKLIST.md).

## Known risk areas to investigate before release
- Maintain startup validation for JWT_SECRET and server-derived identity. CMS/sync mutations must continue to use requireAdmin.
- Verify download-session limits and production API/asset routing.
- Keep Team Builder drafts on the device and Dashboard team data scoped to the authenticated account.
- Updater uses row counts to infer new IDs and updates images during sync; counts are not stable IDs.
- Confirm game/version-specific Pokemon availability, forms and damage formulas with tests rather than guesswork.
These are investigation leads, not permission for mass rewrites.

## Output format
For each coherent change: findings, files changed, verification commands and results, unresolved risks, and any operator actions required. Keep conversation summaries in Vietnamese.

## Data audit and import baseline
Use [Data Sync](docs/DATA_SYNC.md) for the read-only audit and pinned reference snapshot. Keep reviewed plans and checkpoints outside Git. Batch 1 write commands support verified disposable loopback PostgreSQL only. Consult the [coverage matrix](docs/WALKTHROUGH_COVERAGE.md) before adding or claiming verified guide content.
