# Personal Color-Analysis App

## Goal & Priorities

Mobile app that photographs a user, runs Perfect Corp's YouCam API to detect
their skin tone / eye / hair / lip color, and turns that into a personal
"seasonal color analysis" result: recommended colors, complementary colors,
and colors to avoid. A second feature lets the user build a wardrobe of
clothing photos and virtually try them on via YouCam's garment try-on API,
cross-referenced against their palette.

**This is being built as a real, publishable product, not just a hackathon
demo.** It will still be submitted to the [YouCam API Hackathon](https://youcam-api.devpost.com/)
(deadline Aug 17, 2026), but decisions should optimize for a product people
would actually keep using, not just for judging speed. Concretely, this means:

- The mobile app (not a stripped-down web-only version) stays, because that's
  the real target platform.
- The color-theory algorithm needs to hold up under real scrutiny (see
  validation plan below), not just pass a demo happy path.
- Publishing implications (app store review, privacy policy, ongoing
  per-user API cost past the free credit tier) are tracked now so they don't
  get bolted on later as an afterthought.

## Context

This is a brand-new, currently empty repo. Built the same way as a prior
project (`github.com/joyisinmotion/scarlet-plant-shop-health`): npm-workspaces
monorepo, Next.js API backend + Expo mobile app, Neon Postgres via Drizzle,
custom JWT auth, and Cloudflare R2 for file storage. The user has only 1000
YouCam API credits, so the design must avoid burning credits on
retries/duplicate calls.

**Key fact from researching YouCam's docs:** the API only returns raw
detected tone/color values (skin tone, eye/hair/lip color) — it does not
return a season classification or "best/worst colors" verdict. We must
implement that mapping ourselves as a deterministic color-theory algorithm on
top of the raw result, and that algorithm is the actual differentiator of
the product — see the validation plan below before building the rest.

## Stack (decided)

- Monorepo (npm workspaces): `web/` (Next.js 16 App Router + Route Handlers
  as REST API), `mobile/` (Expo Router React Native app), `shared/` (TS
  types + Zod validators + the color-theory algorithm).
- DB: Neon serverless Postgres + Drizzle ORM/Kit, UUID PKs.
- Auth: custom JWT (access + refresh), bcryptjs. Web: httpOnly cookies.
  Mobile: `expo-secure-store` + Bearer header.
- Storage: Cloudflare R2 (S3-compatible) for selfies, wardrobe photos, and
  try-on result images.
- Backend pattern: thin route handlers in `web/src/app/api/**/route.ts`
  delegating to a service layer in `web/src/services/`, matching the prior
  project's `service-error.ts` / `db/schema.ts` / `drizzle/*.sql` conventions.

## YouCam API integration

Base: `https://yce-api-01.makeupar.com`, `Authorization: Bearer <API_KEY>`.
Every feature follows the same 5-step flow: upload image (File API →
`file_id`) → create task (POST) → poll task status (GET) until
success/error → download result.

Endpoints used:

- **AI Skin Tone Analysis** — `/s2s/v2.0/file/skin-tone-analysis` +
  `/s2s/v2.0/task/skin-tone-analysis` (+ `GET .../{task_id}` for status).
  Returns skin tone, eye/eyebrow/lip/hair color. This is the color-analysis
  data source.
- **AI Garment Try-On** — `/s2s/v2.0/file/cloth` + `/s2s/v2.0/task/cloth`
  (or `cloth-v3`) — virtual clothing try-on. Powers the try-on feature using
  the user's own uploaded wardrobe photos.

All YouCam calls happen server-side only (`web/src/services/youcam/`), never
from the mobile client, so the API key stays secret.

### Credit-conserving rules (built into the service layer)

1. Hash uploaded image bytes (SHA-256); if a cached result already exists for
   that hash for the user, return it — no YouCam call.
2. Mobile sends a client-generated `clientRequestId` (UUID) with each upload;
   a unique constraint on that column means retried requests attach to the
   existing task instead of creating a new one.
3. A `credit_ledger` table records one row per actual YouCam task call
   (feature, task id, cost, timestamp) so a per-user rate limit can be added
   later without further plumbing.
4. Mobile never polls YouCam directly — it polls our own `/status` endpoint,
   which only calls YouCam if the DB row isn't already in a terminal state,
   so repeated mobile polling costs nothing extra. Poll interval should be
   throttled client-side (2-3s minimum, with backoff) — doesn't cost
   credits, but avoids hammering our own API/DB for no reason.
5. `YOUCAM_CALLS_DISABLED` env var as a kill switch for safe local testing.

## Color-theory mapping algorithm — validation plan first

Before writing `deriveSeasonPalette()` thresholds, validate against real
data, since this is the core credibility-bearing feature of the product:

1. **Build a labeled reference set (mostly credit-free).** Curate ~16-20
   photos (4-5 per season) where the seasonal type is already
   well-established — long-standing consensus examples from
   seasonal-color-analysis communities, plus CC0/stock photos for cleaner
   rights where possible.
2. **Spend a small slice of credits (~20) to get realistic fixtures.** Run
   the reference photos through the *real* `skin-tone-analysis` endpoint —
   not to test the algorithm, but to confirm the actual response
   shape/field names/value ranges, and to get realistic input data instead
   of hand-picked pixel colors. Freeze every response as a JSON fixture in
   `shared/src/color-theory/__fixtures__/reference-set.json`:
   `{ label, expectedSeason, skinToneHex, eyeColorHex, hairColorHex, lipColorHex, sourceNote }`.
   Never call YouCam for these again — permanent, free regression suite.
3. **Make the algorithm's decision axes explicit.** Classic 4-season theory
   reduces to two independent axes:
   - **Undertone** (warm vs. cool) — derived from skin hex. This is the axis
     people scrutinize most; getting it wrong (warm classified as cool or
     vice versa) is a hard bug, not a fuzzy edge case.
   - **Depth/contrast** (light vs. deep, high vs. low contrast between hair
     and skin lightness) — computed via HSL or **Lab lightness (L channel)**,
     not raw RGB, since raw RGB lightness comparisons are perceptually
     unreliable.
   - Combined: warm+light→Spring, warm+deep→Autumn, cool+light→Summer,
     cool+deep→Winter. The algorithm should expose intermediate scores
     (undertone confidence, contrast score), not just the final label.
4. **Run fixtures, expect ~80-90% match, not 100%.** Treat mismatches as
   either a genuine bug or a legitimately fuzzy boundary case (e.g. "soft
   summer verging on light spring" is contested even among professional
   analysts). Undertone-axis errors are bugs; depth-axis boundary
   disagreements are expected and acceptable.
5. **"Close call" UX instead of false confidence.** When undertone or
   contrast score sits near a decision boundary, surface it — e.g. "You lean
   Autumn, with some Spring warmth" instead of a rigid single-season label.
   More honest and reads as more sophisticated for a real product.
6. **Perceptual color distance for palette-matching.** Convert to Lab and
   use Delta-E (CIE76) for both the season-boundary contrast calc and the
   wardrobe nearest-match (`tryon.service.ts` comparing
   `wardrobe_items.dominant_color_hex` against the stored palette) — raw RGB
   Euclidean distance doesn't track perceived color difference well.

Pure function in `shared/src/color-theory/season-mapper.ts`, deliberately
dependency-free so it's usable from the service layer and independently
testable/re-runnable without re-calling YouCam if the algorithm improves
later:

```ts
deriveSeasonPalette(input: {
  skinToneHex, eyeColorHex, hairColorHex, lipColorHex, eyebrowColorHex?
}): {
  undertone: 'warm'|'cool'|'neutral';
  undertoneConfidence: number;
  season: 'spring'|'summer'|'autumn'|'winter';
  contrastScore: number;
  subSeason?: string;                 // reserved for future 12-season refinement
  recommended: {name, hex}[];
  complementary: {name, hex}[];
  avoid: {name, hex}[];
  algorithmVersion: string;
}
```

`tryon.service.ts` reuses the stored palette from the linked
`color_analyses` row (nearest-hex match, Delta-E, against
`wardrobe_items.dominant_color_hex`) rather than recomputing.

`wardrobe_items.dominant_color_hex` is computed locally (lightweight
color-quantization on upload), not via another YouCam call — no credit cost.

## Database schema (`web/src/db/schema.ts`, Drizzle)

Enums: `userRole`, `undertone` (warm/cool/neutral), `season`
(spring/summer/autumn/winter), `taskStatus`
(pending/processing/succeeded/failed), `garmentCategory`
(top/bottom/dress/outerwear/shoes/accessory/other).

- **users** — id, email (unique), password_hash, name, role, is_active,
  timestamps.
- **refresh_tokens** — id, user_id FK, token_hash, expires_at, created_at.
- **color_analyses** — id, user_id FK, client_request_id (unique),
  selfie_image_key, selfie_image_hash, status, youcam_task_id,
  youcam_raw_result (jsonb), detected_{skin_tone,eye_color,hair_color,lip_color}_hex,
  detected_undertone, undertone_confidence, season, contrast_score,
  sub_season, recommended_palette/complementary_palette/avoid_palette (jsonb
  `{name, hex}[]`), algorithm_version, error_message, timestamps. Unique on
  (selfie_image_hash, user_id) for cache lookups.
- **wardrobe_items** — id, user_id FK, image_key, image_hash, category,
  label, dominant_color_hex, source_url, is_archived, timestamps.
- **tryon_results** — id, user_id FK, client_request_id (unique),
  color_analysis_id FK (nullable), wardrobe_item_id FK, selfie_image_key,
  status, youcam_task_id, result_image_key, palette_match
  (recommended/complementary/avoid, nullable until computed), error_message,
  timestamps.
- **credit_ledger** — id, user_id FK (nullable), feature, youcam_task_id,
  credits_cost (nullable until confirmed in YouCam console), called_at.

Relations: users 1—N everything; color_analyses 1—N tryon_results;
wardrobe_items 1—N tryon_results.

## REST API surface (`web/src/app/api/`)

```
auth/register, login, refresh, logout          — JWT issue/rotate/revoke
users/me                                        GET, PATCH
color-analyses/                                 POST (start), GET (list)
color-analyses/[id]                             GET, DELETE
color-analyses/[id]/status                      GET — mobile polling target
wardrobe/                                        GET (list), POST (create)
wardrobe/[id]                                    GET, PATCH, DELETE (archive)
tryon/                                           POST (start), GET (list)
tryon/[id]                                       GET
tryon/[id]/status                                GET — mobile polling target
```

`POST /color-analyses` and `POST /tryon` return `202 { id, status }`
immediately: file upload + task creation happen synchronously (fast), but
the processing wait is deferred to the client polling the `/status`
endpoint, which itself calls YouCam only when still pending, then persists
the result on success (running the color-theory mapping for analyses, or the
palette-match comparison for try-ons).

## Mobile app (Expo Router)

```
login.tsx, register.tsx
(tabs)/ index (home/CTA), wardrobe, tryon, history, account
analysis/capture.tsx                  camera/upload picker
analysis/[id]/processing.tsx          polls status endpoint
analysis/[id]/result.tsx              season badge + palette swatches
wardrobe/new.tsx, wardrobe/[id].tsx   add/edit garment
tryon/[id]/result.tsx                 composite image + palette-match badge
```

New shared components: `PaletteSwatchGrid`, `SeasonBadge`, `GarmentCard`,
`ProcessingSpinner`, `PaletteMatchBadge`. `context/auth-context.tsx` holds
tokens via `expo-secure-store`, matching the prior project's pattern in
`mobile/src/lib/api.ts`.

## End-to-end image flow

1. Mobile captures/picks image, generates `clientRequestId`, POSTs
   multipart `FormData` to the Next.js API with the bearer token.
2. Service: validates file → hashes it (cache check, short-circuit if hit)
   → uploads to R2 (`selfies/{userId}/{uuid}.ext`) → creates DB row
   (`pending`) → calls YouCam File API + task-create from the same
   in-memory buffer → stores `youcam_task_id`, sets `processing`, logs
   `credit_ledger` → returns `202`.
3. Mobile polls `GET .../status`; the route only hits YouCam if DB status
   isn't terminal yet, updates DB, and on success downloads the YouCam
   result, runs `deriveSeasonPalette()` (analyses) or computes
   `palette_match` (try-on), uploads any result image to R2, sets
   `succeeded`.
4. Mobile navigates to the result screen once `succeeded` is returned.

## Phased build order

0. **Color-theory validation** (do this first, before scaffolding the rest)
   — curate reference photo set, run ~20 credits through real
   `skin-tone-analysis`, freeze fixtures, prototype `season-mapper.ts`
   against them until undertone/season accuracy is solid.
1. **Scaffolding + auth** — workspaces setup, Neon connection,
   `users`/`refresh_tokens` tables, `auth.service.ts`, `/api/auth/*`, mobile
   `login`/`register` + auth context + `(tabs)` shell.
2. **Color analysis (core value prop)** — `color_analyses`/`credit_ledger`
   tables, `r2.service.ts`, `youcam/*` client+file+skin-tone+poller,
   `season-mapper.ts` (validated in phase 0), `color-analysis.service.ts`,
   its API routes, mobile capture/processing/result screens.
3. **Wardrobe + try-on** — `wardrobe_items`/`tryon_results` tables,
   `wardrobe.service.ts`, `youcam-tryon.ts`, `tryon.service.ts` (incl.
   Delta-E palette-match), API routes, mobile wardrobe + try-on screens.
4. **History, credit governance, polish** — combined history view,
   rate-limit hook wired into the ledger, retry/error UX, image compression
   before upload.

## Publishing considerations (tracked now, not urgent)

- Ongoing per-user YouCam API cost beyond the free 1,000-credit tier needs a
  cost model before any public launch (rate limits per user, paid tier, or
  both).
- App Store / Play Store review will likely expect a privacy policy given
  the app captures and analyzes face photos — draft this before submitting
  for review, not after.
- Apple Developer Program ($99/yr) and Google Play developer account ($25
  one-time) needed for store publishing.

## Verification

- Unit-test `season-mapper.ts` directly against the frozen reference-set
  fixtures (see validation plan), covering each season bucket plus known
  boundary cases.
- Run `web` locally against a real Neon dev database and a real YouCam API
  key with `YOUCAM_CALLS_DISABLED=false` for exactly one manual end-to-end
  pass (register → capture selfie → confirm result screen shows a palette)
  to confirm real credit cost per call before wider testing; otherwise keep
  the kill switch on and test with a mocked YouCam client.
- Run the Expo app (`npx expo start`) and exercise: register/login, color
  analysis capture → processing → result, add a wardrobe item, run a
  try-on, confirm history and account/logout screens.
- Confirm `refresh_tokens` rotation and mobile secure-store persistence
  survive an app restart (session persists without re-login).
