# treg lead source

treg (https://treg.to) is a tool catalog. One team key calls people search,
email find and phone find across many data providers. A routed call tries the
providers in turn until one finds the answer.

Status: merged to `main` (PR #69). Tested with a real team key on branch;
production requires `TREG_API_KEY`, a funded treg balance, and running
`prisma/migrations/add-treg-lead-source.sql`.

## What it does

| Where | treg tool | When |
|-------|-----------|------|
| People search | `treg.people.search` | Apify is off; or Apify returned nothing |
| Domain search | `treg.people.search` (`company_domain`) | Apify is off; or Apify found no one |
| After any search | `treg.people.email.find` | A lead still has no email after Apify and Firecrawl (up to `TREG_MAX_EMAIL_LOOKUPS_PER_SEARCH` leads) |
| Enrich email | `treg.people.email.find` | Apify and Firecrawl found nothing |
| Enrich phone | `treg.people.phone.find` | Apify is off, has no LinkedIn URL, or found nothing |

Order of work is always: the search, then Firecrawl, then treg. Each step only
fills gaps. Approved Agent jobs (Focused Agent approvals) never use treg: they
run exactly the sources they were approved and priced with.

treg is skipped, with no error, while `TREG_API_KEY` is unset.

Email and phone finds use treg's Flash route (`X-Treg-Route: flash`), five
lookups at a time. The default Pro route adds its own verification pass: in
live tests it took over a minute per lead and could cost over $0.10 without
returning an address. Flash answered in 1 to 11 seconds at about $0.001 to
$0.005 per find. Its emails are unverified, so they are saved as Possible.

## Billing

- treg returns its charge in `X-Treg-Cost-Micro` (micro-USD).
- The customer pays that cost times `TREG_PRICE_MULTIPLIER` (default 2),
  converted at `DISPLAY_CREDITS_PER_USD` (200) and rounded up to 0.1 credit
  (`src/lib/treg-pricing.ts`).
- Charges are sent to ScaleCredits as `pipeleads.fixed-usage` with
  `metadata.action` = `treg:search`, `treg:email` or `treg:phone`, and a stable
  idempotency key per job (`deductTregCredits` in `src/lib/credit-guard.ts`).
- The customer pays only for kept results: a saved lead from a treg search, or
  an email or phone treg found. A treg search's cost is split across the leads
  it returned; leads skipped as duplicates are not charged. treg misses are not
  charged to the customer.
- Leads from a treg search are not also charged the Apify per-contact price.
- Every call is tagged `X-Treg-Meta: customer=<user id>, feature=<...>` so the
  treg ledger (`/orgs/<org_id>/usage/by-tag?key=customer`) reconciles per
  customer, and capped by `X-Treg-Route-Max-Cost` ($0.10 by default,
  so one find costs the customer at most 40 credits). The app shows customers
  that cap, not the multiplier.
- Search jobs send an `Idempotency-Key`, so a retried job gets treg's stored
  answer at no new cost; the replay's original cost is billed once.

## Setup

1. Create a treg team, add a payment method, and create a team API key.
2. Set `TREG_API_KEY` (and optionally the other `TREG_*` values in
   `.env.example`).
3. Run the migration:
   `npx prisma db execute --file prisma/migrations/add-treg-lead-source.sql`
4. Open **Lead sources** in the header. treg is on by default.

## Code

- `src/services/treg-client.ts`: HTTP client, headers, cost reading.
- `src/services/treg-leads.ts`: search, email find, phone find, lead mapping.
- `src/lib/treg-pricing.ts`: multiplier and credit math.
- `src/services/enrichment-billing.ts`: charges a lookup by its source.
- Lead-source switch: `src/lib/lead-sources.ts`, `src/services/lead-source-service.ts`,
  `src/app/api/lead-sources/route.ts`, `src/components/layout/lead-sources-button.tsx`.
