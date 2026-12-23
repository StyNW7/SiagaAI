# SiagaAI — Backend

The SiagaAI backend is **serverless**. Its logic is written once in `core/` as runtime-agnostic TypeScript modules (using only Web `Request`/`Response` + `fetch`). The same modules run in three places:

| Runtime | Location | Purpose |
|---|---|---|
| Vercel Edge Functions | `../api/*.ts` | Production (default) |
| Supabase Edge Functions (Deno) | `supabase/functions/*` | Alternative gateway |
| Vite dev server | bridge in `frontend/vite.config.ts` | Local development (`npm run dev`) |

## Endpoints

| Endpoint | Handler | Purpose |
|---|---|---|
| `POST /api/ai` | `core/ai-gateway.ts` | Secure LLM gateway: validation, rate limiting, structured prompts, provider fallback, schema validation |
| `GET /api/ai` | `core/ai-gateway.ts` | Status of the configured providers (no secrets exposed) |
| `GET /api/hotspots?range=7d\|24h` | `core/hotspots.ts` | NASA FIRMS proxy: VIIRS CSV → compact JSON, de-duplication, 30-minute CDN cache |
| `GET /api/alerts` | `core/alerts.ts` | BMKG Nowcast proxy: RSS → JSON (province, area, hazard type, validity), 10-minute cache |
| `GET /api/health` | `../api/health.ts` | Integration status |

## Database (Supabase)

The schema lives in `supabase/migrations/` (base schema, automatic profiles, gamification, and profile-privilege protection):

- **Tables**: `profiles`, `family_members`, `saved_locations`, `risk_snapshots`, `action_plans`, `community_reports`, `report_votes`, `ai_conversations`.
- **RLS** is enabled on every table. User-owned tables are accessible only to their owner (`auth.uid() = user_id`).
- **Community reports**: publicly readable, inserted only by the owner, always with `unverified` status, limited to 10 per 24 hours. Votes are written only through `vote_report` and moderation through `moderate_report` (`SECURITY DEFINER`).
- **Gamification**: points, monthly rankings, and history are computed in SQL (`leaderboard`, `leaderboard_history`, `my_contribution`), so the client cannot set its own score.
- **Storage**: `community` bucket (≤ 5 MB, JPEG/PNG/WebP). Uploads are allowed only into the `auth.uid()` folder.
- **Realtime**: `community_reports` is published, so the community feed updates live.
- **Privacy**: history coordinates are rounded to ±1 km (`numeric(6,2)`), and there are no medical data columns.
- **Automatic profiles**: the `on_auth_user_created` trigger creates a `profiles` row for every new user on the server (`SECURITY DEFINER`). The client never sends a `user_id`.
- **Demo account**: `supabase/seed.sql` (idempotent) creates `demo@siagaai.id` in Supabase Auth along with sample data.

```bash
supabase link --project-ref <PROJECT_REF>   # project ID from the Supabase dashboard
supabase db push
# demo account: run supabase/seed.sql in the SQL Editor (local: supabase db reset)
supabase functions deploy siaga-ai hotspots
supabase secrets set GEMINI_API_KEY=... GROQ_API_KEY=...
```

## Tests

```bash
cd ../frontend && npm run test   # includes core/core.test.ts and supabase/gamification.test.ts
```
