# figics-dashboard

Unified Next.js app for Figics OS. Phase 1 covers CRM and CMS. The app never talks to MongoDB. Authenticated reads and writes go through `figics-api`.

## Setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3100`. The API origin is `NEXT_PUBLIC_API_URL` (default `http://localhost:4100`). Resource routes are under `/v1` on that origin.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run sync-types` | Regenerate `src/lib/api/schema.d.ts` from `${NEXT_PUBLIC_API_URL}/api/docs-json` |

`sync-types` uses `openapi-typescript`. Run it while `figics-api` is up, then review the generated schema against `src/lib/api/client.ts`.

## Product rules

- After signup or login, zero organizations sends the user to `/onboarding` (organization, then first project).
- The shell switches organization and project. Billing users land on billing and do not see CRM or CMS. Members do not get CRM, CMS, billing, or team admin in Phase 1.
- CRM data is loaded with TanStack Query in the browser (`staleTime: 0`), not with shared Next.js fetch cache.
- Public CMS reads in `src/lib/cms/public.ts` are tagged `project-${projectId}-cms` and `entry-${entryId}`.
- `POST /api/revalidate` checks `x-revalidation-secret` against `REVALIDATION_SECRET`, then calls `revalidateTag`.
- Media uploads request a presigned URL from `figics-api` and `PUT` the file straight to Cloudflare R2.
