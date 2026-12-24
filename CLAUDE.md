# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Important: Use Ref MCP for API Documentation

**ALWAYS use the Ref MCP tool (`ref_search_documentation` / `ref_read_url`) when working with external API models, SDKs, or libraries.** This includes OpenRouter, Vercel AI SDK, Apify, Prisma, NextAuth, and any other third-party API. Do not rely on memory alone — check the current docs to avoid using deprecated models, removed endpoints, or outdated patterns.

## Project

**Pipe-LeadFinder** (package: `pipedrive-suite`) — a Scale.gg application built on an AI-agent-optimized Next.js starter. Requires **Node.js 24.x LTS**.

## Commands

```bash
npm run dev      # Start dev server (Turbopack) - auto-login enabled
npm run build    # Production build
npm run start    # Start production server
npm run lint     # ESLint
npm run agents:scheduled # Trigger due AI-agent schedules
```

### Database (Prisma 7)
```bash
npx prisma db push           # Push schema changes (dev)
npx prisma migrate dev       # Create migration
npx prisma generate          # Regenerate client
npx prisma studio            # Visual database browser
```

### UI Components (shadcn/ui)
```bash
npx shadcn@latest add <component>    # Add component (button, card, etc.)
```

## Architecture

### Tech Stack
- **Next.js 16** (App Router, Turbopack)
- **React 19** with Server Components
- **TypeScript 5**, **Tailwind 4**, **shadcn/ui**
- **NextAuth 5** (Auth.js), **Prisma 7** (PostgreSQL)
- **React Query**, **Zod**, **React Hook Form**
- **Vercel AI SDK 6** with OpenRouter (`@openrouter/ai-sdk-provider`), `deepseek/deepseek-v4.1-flash` with fallback `deepseek/deepseek-v4-flash-0731` (`src/services/ai-runtime.ts`, same setup as ClickCampaigns)
- **Tiptap 3** (rich text editor), **Firecrawl** (web scraping), **Apify** (web automation), **Pexels** (stock photos)

### Authentication Pattern

Development mode has automatic authentication bypass. Production authentication is initiated by the client-side `KeycloakProvider`, which validates the required app role and bridges a Keycloak token into a NextAuth credentials session.

1. `src/middleware.ts` - Intercepts requests, redirects unauthenticated users to `/api/auth/dev-login` in dev mode
2. `src/app/api/auth/dev-login/route.ts` - Signs in automatically as `admin@GrooveDigital.com`
3. `src/auth.ts` - NextAuth config with `DEV_USER` constant, type augmentation for `role` field

**In development**: No login required. Visit any protected page → auto-redirected → auto-signed in.
**In production**: Keycloak performs silent SSO or redirects the user to sign in. Pages and API routes still use the NextAuth session exposed by `auth()` / `useSession()`.

Session is available via:
- Server Components: `import { auth } from "@/auth"` → `const session = await auth()`
- Client Components: `import { useSession } from "next-auth/react"`

### Page Structure

All authenticated pages live under the `(dashboard)` route group, which wraps content in `AppSidebar` + `Topbar` layout:

- `/lead-search/new-search` — one view at a time: the chat (or describe box), or with `?form=choose|people|local|company|domain|influencer` a short form in its place (`search-form-parts.tsx` holds the shared form shell)
- `/lead-search/saved-lists` — list management with leads table
- `/lead-search/custom-labels` — label CRUD for lead organization
- `/ai/ai-assistant` — per-lead AI actions (DM, summary, subject lines, etc.)
- `/ai/ai-agent` — automated prospecting pipeline builder and scheduler
- `/ai/knowledge-base` — business profile + data sources for AI personalization
- `/resources/support` — support page
- `/resources/tutorials` — tutorial content

### Styling

Theme defined in `src/app/globals.css`:
- OKLCH color space for all colors
- CSS variables in `:root` (light) and `.dark` (dark mode)
- `@theme inline` block maps to Tailwind utilities
- Fonts: Inter (sans), JetBrains Mono (mono), loaded with `next/font` in `src/app/layout.tsx`
- The tokens are a copy of PipeLeads Suite's `globals.css`; keep them identical so every PipeLeads app looks the same. Light/dark is `next-themes` with `attribute="class"` (toggle in the header)
- The shell mirrors the Suite's: `src/components/layout/sidebar.tsx` (the suite's seven-app "Client Services Suite" accordion (dark `suite-nav-header` band over a `suite-nav-panel`, rows hover `suite-nav-hover`) from `suite-apps-nav.tsx`, then Lead Finder's groups, and `sidebar-account.tsx` pinned in the footer: avatar, name and live credit balance, opening the account menu with usage, prices, Credit Wallet, theme, help and log out), `topbar.tsx` (breadcrumb, search palette, ScalePlus launcher, Agent, theme toggle, user menu) and `nav-config.ts` (every nav entry, page title and the `NEXT_PUBLIC_PIPELEADS_SUITE_URL` links)
- Use theme tokens (`bg-primary`, `text-muted-foreground`, `bg-success`, `bg-cat-*`) rather than Tailwind palette colours or hex values

To update theme: `npx shadcn@latest add https://tweakcn.com/r/themes/<id>`

### Prisma

- Schema: `prisma/schema.prisma`
- Generated client outputs to: `src/generated/prisma`
- Database: DigitalOcean Managed PostgreSQL (or Neon — see `.env.example`)
- Import client from: `import { PrismaClient } from "@/generated/prisma"`
- Import enums from: `import { SearchType } from "@/generated/prisma/enums"`
- **Prisma 7 requires a driver adapter** — client is instantiated with `PrismaPg` from `@prisma/adapter-pg` in `src/lib/prisma.ts`
- SSL: auto-detects DigitalOcean CA cert at `/etc/ssl/digitalocean/ca-certificate.crt`; falls back to `rejectUnauthorized: false` for other remote hosts; disabled for localhost
- The `?sslmode=` param is stripped from `DATABASE_URL` at runtime (SSL is handled by the adapter)

### ensureUser Pattern

API routes that write to the database call `ensureUser(session)` from `src/lib/ensure-user.ts` to upsert the authenticated user before performing any operations. This handles the case where the `User` row doesn't yet exist in Postgres (e.g., first login via dev-auto-login).

### Search Route Pattern

All five search types (`/api/search/people`, `/api/search/local`, `/api/search/company`, `/api/search/domain`, `/api/search/influencer`) follow an identical flow:

1. `auth()` → verify session
2. `ensureUser(session)` → upsert User row
3. `guardCredits()` → pre-check credit balance (returns 402 if insufficient)
4. Zod validation via schemas in `src/lib/validators/search.ts`
5. Create `SearchHistory` record (status: PENDING → RUNNING)
6. `executeSearch()` → dispatches to the correct Apify actor via env var mapping
7. `pickLeadFields()` → whitelist raw Apify output to valid `Lead` model fields
8. Create `Lead` + `LeadListEntry` records
9. `deductCredits()` → fire-and-forget credit consumption
10. Update `SearchHistory` (status: COMPLETED, resultCount)

### AI Service Architecture

- **AI Assistant** (`/api/ai/assistant`): Uses Vercel AI SDK `streamText`. `src/services/ai-runtime.ts` builds the OpenRouter model (DeepSeek V4.1 Flash, reasoning off, fallback model list) for every feature. Prompts combine lead context with the Knowledge Base; token costs are charged in `onFinish`.
- **Knowledge Base** (`/api/ai/knowledge-base`): CRUD for `BusinessProfile` + `DataSource` records. Data sources can be WEBSITE (crawled via Firecrawl), TEXT, QA, or PDF. The business context is injected into all AI prompts.
- **Lead scoring** (`/api/lists/[id]/score`): Scores all leads in a list against the user's business context, stores score results as `AiResult` records, and charges token usage.
- **AI Agents** (`/api/ai/agent`): CRUD, manual run, and protected scheduled-run endpoint for `AiAgent` pipelines. The runner can search, enrich, generate summaries or DMs, and POST result payloads to configured webhooks.
- **Prompt Templates** (`/api/ai/prompts`): CRUD for reusable `PromptTemplate` records.

### Lead Finder agent (Pro Max, agent-native)

`/lead-search/new-search` opens on a ChatGPT-style "Who do you want to find?" for Pro Max users; the header **Agent** button docks the same thread. It is the Focused Agent (`src/server/focused-agent/`) extended: read tools run, `prepare_*` tools only create hashed approval cards, and nothing runs until a person approves (`decideProposal()`); `ask_user` renders tap-to-answer questions; up to 8 billed steps per message; Pro Max is checked fail-closed on every call. UI lives in `src/components/agent/`. Flags: `LEADFINDER_AGENT_ENABLED`, then `LEADFINDER_AGENT_WRITES_ENABLED`. Local dev: `LEADFINDER_AGENT_DEV_BYPASS=promax|none` (honoured only under `NODE_ENV=development`). Full design, tool list and env: `docs/AGENT-NATIVE.md`.

### Environment Setup

Copy `.env.example` to `.env`. Key required variables:
- `DATABASE_URL` — PostgreSQL connection string
- `AUTH_SECRET` — generate with `openssl rand -base64 32`
- `AUTH_URL` — app URL (`http://localhost:3000` for dev)
- `DEV_AUTO_LOGIN=true` — enables dev auto-login
- `NEXT_PUBLIC_KEYCLOAK_URL`, `NEXT_PUBLIC_KEYCLOAK_REALM`, `NEXT_PUBLIC_KEYCLOAK_CLIENT_ID` — production Keycloak configuration
- `OPEN_ROUTER_API_KEY` (or `OPENROUTER_API_KEY`) — OpenRouter key for every AI feature; optional `LEADFINDER_AI_MODEL` overrides the primary model
- `APIFY_API_KEY` — Apify platform API key
- `APIFY_ENRICH_API_KEY` — optional separate Apify account (organization) for phone and email lookups, whose finders need full account access; falls back to `APIFY_API_KEY`
- `APIFY_ACTOR_ENRICH_EMAIL=code_crafter/personal-email-finder` — person-level email enrichment actor
- `APIFY_ACTOR_ENRICH_PHONE=code_crafter/mobile-finder` — person-level phone enrichment actor
- `APIFY_ACTOR_PEOPLE`, `APIFY_ACTOR_LOCAL`, `APIFY_ACTOR_COMPANY`, `APIFY_ACTOR_DOMAIN`, `APIFY_ACTOR_INFLUENCER` — search actors (see `.env.example` for defaults)
- `FIRECRAWL_API_KEY` — for Knowledge Base website crawling
- `PEXELS_API_KEY` — stock photo integration
- `MICRO_SERVICE_BASE` — ScaleCredits microservice URL (default `http://localhost:3002/api`)
- `SCALECREDITS_URL` — Credit purchase portal URL (e.g., `https://credits.scaleplus.gg`)
- `NEXT_PUBLIC_SCALECREDITS_URL` — Client-side credit purchase URL (exposed to browser)
- `PIPELEADS_AGENT_CRON_SECRET` — authorizes `/api/ai/agent/run-scheduled` and `npm run agents:scheduled`

### Key Directories

- `src/app/(dashboard)/` — All authenticated pages (sidebar + topbar layout)
- `src/app/api/search/` — Per-type search routes (people, local, company, domain, influencer)
- `src/app/api/ai/` — AI assistant, agent, knowledge-base, and prompt template routes
- `src/app/api/enrich/` — Email/phone enrichment routes
- `src/components/layout/` — `AppSidebar`, `Topbar`
- `src/components/leads/` — Lead table row, AI action sheet, label management
- `src/components/search/` — Search form components
- `src/services/` — Business logic layer:
  - `search-service.ts` — Apify actor dispatch + result normalization per search type
  - `enrich-service.ts` — Email/phone enrichment via Apify actors, persists results
  - `ai-service.ts` — System prompts, business/lead context builders
  - `credits-service.ts` — ScaleCredits microservice proxy (retry + timeout logic)
  - `knowledge-base-service.ts` — Business profile + data source management
  - `lead-scoring-service.ts` — AI fit scoring for saved-list leads
  - `agent-runner.ts` — agent execution, webhook delivery, and schedule helpers
- `src/lib/validators/` — Zod schemas: `search.ts`, `list.ts`, `label.ts`, `prompt.ts`
- `src/lib/credit-guard.ts` — `guardCredits` pre-check + `deductCredits` fire-and-forget
- `src/lib/pick-lead-fields.ts` — Whitelist valid Lead model fields from raw Apify output
- `src/lib/apify.ts` — Singleton `ApifyClient` instance
- `src/lib/prisma.ts` — Singleton Prisma client with PrismaPg adapter + SSL config
- `src/contexts/credits-context.tsx` — `CreditsProvider`, `useCredits`, `useCreditsCheck` hooks
- `src/types/credits.ts` — Credit system type definitions
- `src/auth.ts` — NextAuth configuration and type augmentation
- `docs/` — PRD, technical requirements, user guide, implementation plan

### API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/search/people` | POST | People search via LinkedIn (`{ listId, description, location, ... }`) |
| `/api/search/local` | POST | Local business search via Google Maps |
| `/api/search/company` | POST | Company search via LinkedIn |
| `/api/search/domain` | POST | Domain/company enrichment |
| `/api/search/influencer` | POST | Influencer discovery across platforms |
| `/api/search/[searchId]/status` | GET | Poll search status |
| `/api/search/interpret` | POST | "Describe who you want": turn a sentence into a search type + validated form fields (`{ text }`); token-billed, never runs a search |
| `/api/search/recent` | GET | Last 6 searches of the tenant with active lists (`{ searches, canRerun }`) |
| `/api/enrich/email` | POST | Enrich a single lead's email (`{ leadId }`) |
| `/api/enrich/phone` | POST | Enrich a single lead's phone (`{ leadId }`) |
| `/api/enrich/bulk` | POST | Bulk enrich all un-emailed leads in a list (`{ listId }`) |
| `/api/ai/assistant` | POST | Stream AI-generated content for a lead (`{ leadId, actionType }`) |
| `/api/ai/agent` | GET/POST | List or create AI agents |
| `/api/ai/agent/[id]` | GET/PUT/DELETE | CRUD single agent |
| `/api/ai/agent/[id]/run` | POST | Execute an agent pipeline |
| `/api/ai/knowledge-base` | GET/POST | Get or update business profile |
| `/api/ai/knowledge-base/sources` | GET/POST | List or add data sources |
| `/api/ai/knowledge-base/sources/[id]` | PUT/DELETE | Update or remove a data source |
| `/api/ai/prompts` | GET/POST | List or create prompt templates |
| `/api/ai/prompts/[id]` | PUT/DELETE | Update or delete a prompt template |
| `/api/labels/apply` | POST/DELETE | Apply or remove a label on a lead entry |
| `/api/labels/remove` | POST | Remove a label from a lead entry |
| `/api/leads` | GET | Query leads with filters |
| `/api/lists/[id]/history` | GET | Fetch search history for a list (last 50) |
| `/api/lists/[id]/export` | GET | Download CSV of all leads in a list |
| `/api/lists/[id]/score` | POST | AI-score every lead in a list against the business context |
| `/api/credits` | GET | Get user credit balance (or `?action=check` for pre-op availability) |
| `/api/credits/pricing` | GET | Get current PipeLeads per-hit pricing |
| `/api/location-search` | POST | Nominatim location autocomplete (`{ query }`) |

### ScaleCredits Integration

The app uses an external **ScaleCredits** microservice for metered billing. All communication goes through `src/services/credits-service.ts` using internal webhook auth headers (`x-internal-webhook: true`, `x-user-id`, `x-user-email`).

**Flow for search routes:** pre-check via `guardCredits()` before running the search, then `deductCredits()` after results are returned.

**Flow for enrichment routes:** pre-check via `guardCredits()` before enrichment, then charge only on success (data found).

**Flow for AI assistant:** token-based consumption via `consumeTokenCredits()` called in the Vercel AI SDK `onFinish` callback. The route calls `result.consumeStream()` so a client disconnect still reaches `onFinish`; a stream that breaks after producing output is charged an estimate (`metadata.estimatedUsage`).

**Billing rules (all paid calls):**
- Pre-check refuses only a negative balance (402) and fails closed (503) when the balance cannot be read (`ensureCreditsAvailable` / `guardCredits`).
- Charge provider usage before validating the output (lead scoring, interpret, agent runs). Each provider call gets its own idempotency key, so retries are billed and HTTP retries never double-charge.
- Knowledge Base website crawls/scrapes (Firecrawl) are free (no pre-check, no charge) but capped at 50 pages per user per UTC day (`src/services/firecrawl-cap.ts`, table `FirecrawlUsage`): pages are reserved before a crawl, unused ones returned after, and over the cap the route returns 429.
- Lookups (Apify search and email/phone enrichment) charge per billable result with the `pipeleads.*` SKUs. Search jobs record `SearchHistory.billableCount` in the same transaction as the saved leads, so a retry charges those results (stable per-job key) instead of re-searching or treating them as duplicates. Bulk enrichment charges only leads that did not already have the data (`JobItem.result.hadDataBefore`), once per job item. Search and bulk jobs re-check the balance before paying the provider; search rerun has the same pre-check as a new search. The focused Agent refuses only a negative balance (not "balance below the maximum cost").
- Charges are durable: `settleCharge` in `credits-service.ts` always sends an `idempotencyKey`. Network errors, timeouts, 5xx and 401/403/429 go to the `PendingCreditCharge` table and `src/services/pending-credit-charges.ts` (started in `instrumentation.ts`, disable with `PIPELEADS_PENDING_CHARGES_WORKER=false`) retries them every minute with the same key. A 409 is stored as `owed` and retried hourly. Other 4xx are stored as `failed`. Migration: `npx prisma db execute --file prisma/migrations/add-pending-credit-charges.sql`.

**Frontend:** `CreditsProvider` (`src/contexts/credits-context.tsx`) polls `/api/credits` every 30 seconds (accelerates to every 5 seconds during active operations). The `useCredits` hook exposes balance; `useCreditsCheck` validates availability before starting an operation.

**Credit costs:**

| Operation | Cost |
|-----------|------|
| People Search | 50 per contact |
| Local Search | 25 per business (free if no email found) |
| Company Search | 25 per company |
| Domain Search | 25 per contact |
| Influencer Search | 25 per profile |
| Enrich email/phone | 25 per successful lookup |

## Agent Native change review

For each added, changed or removed customer workflow, API or action, assess desktop agent and web agent support independently. Keep feature IDs stable. Update the app's existing handlers, action contracts, schemas, tests and in-product guide in the same change where affected. Document any dependent router change. Preserve existing tenant checks, authorization, approvals, costs and retry safety. Do not infer policy from names. Separate new execution rights, wider access, billing changes or reduced safeguards for explicit policy review. Never grant access by updating a catalog. Use no production migrations or secrets for checks.

For source changes, add one or more lines to the PR body. Replace the example with the actual decision and evidence.

    Agent-native: updated | feature ID, affected actions for both agents and contract or test evidence

Use one decision per line. Valid decisions are covered, updated, removed, human-only (explain why), no-impact (explain why), or missing (include an issue or PR number). Cover removals and stale references. Test authorized and denied use with fixtures. Distinguish local checks from production verification. Never mark an action live based on a merge alone.


## Scale SaaS Editorial

For application styling, read the [shared design standard](https://github.com/MonarchLabsLLC/ScalePlus-gg-app-Nextjs/blob/main/docs/scale-saas/SCALE-SAAS-DESIGN.md) and its icon register. Editorial supersedes earlier dashboard skin guidance. Preserve navigation, layout, actions, status meanings, artwork and customer content. Keep visual changes scoped to the application. Update shared tokens at the source first and refresh pinned copies together.
