# TryPost on Zapier — design

Date: 2026-12-03. Linear: ENG-20.

## Intent

Publish TryPost as a public integration on the Zapier marketplace, complete in one release, and then get 5–10 Zap templates listed. TryPost should cover more than any social scheduler on Zapier today (Publer is the largest), so we never come back to "add trigger X". Zapier is a discovery channel: people searching Zapier for "RSS to social" or "Sheets to LinkedIn" should find TryPost and be able to build the Zap in minutes.

## Goals

- Every everyday automation with TryPost works on Zapier: content coming in from other tools (RSS, Sheets, WordPress, YouTube, Notion, Trello) becomes posts or ideas; TryPost events (published, failed, waiting for approval) go out to other tools (Slack, Sheets, email); reports go to spreadsheets.
- Pass Zapier's integration review and leave beta (90 days) to a public, non-beta listing.
- 10 templates listed after the app is public.

## Non-goals

- Administration through Zapier: API keys, webhook management (the app manages only its own webhooks), idea stages, queue order, posting schedules, repurposes, note reactions, chunked uploads.
- OAuth. The connection uses a TryPost API key (bearer), like the n8n node.
- Self-hosted TryPost. The app talks to TryPost Cloud only (`https://app.trypost.it/api`); the connection has no URL field (owner decision). A development-only environment variable may point the tests and `npx zapier-platform invoke` at a local install; it is never a field users see.
- Any change to the TryPost app. Everything uses endpoints that exist today (`openapi.json` in `trypostit/trypost-docs`, served at docs.trypost.it/api-reference).

## Anti-goals

- A wide CRUD surface of "List X" polling triggers and one action per endpoint (ContentStudio's shape). Each trigger and action must read as something a person wants to automate.
- Fields that expose internals (`meta` keys, UUIDs to paste by hand) when a dropdown can do it.
- Sample data that does not match what a live Zap receives (Zapier rejects it, and users map the wrong fields).

## Constraints

- Zapier Platform CLI (`zapier-platform-core`), TypeScript, Node 22, Vitest, as Zapier recommends. Repo `trypostit/trypost-zapier`.
- Instant triggers use REST hooks (performSubscribe / performUnsubscribe / perform / performList). Static hooks are not accepted for public apps.
- Every trigger and action needs sample data equal in shape to the live output; dates in ISO 8601.
- Review requirements: a TryPost account for `integration-testing@zapier.com` with a subscription that does not expire; an admin on the Zapier developer account with a `@trypost.it` email; every trigger and action with a successful live run (T001); 3 users with live Zaps before leaving beta (S001); logo PNG 512×512, transparent, without the app name; description at most 140 characters starting "TryPost is a…".
- API facts:
  - Bearer API key. `GET /api/workspace` tests the connection and its `name` is the connection label.
  - The key's user must be an admin of the workspace; 402 without a subscription; 60 requests a minute per workspace (429 with `Retry-After`).
  - List endpoints page with `page`; read `meta.current_page` / `meta.last_page` and resend the filters. Never follow `links.next` (it drops the filters).
  - Webhooks: `POST /api/webhooks` with `endpoint` and `events[]`, response has `id` and `signing_secret`; `DELETE /api/webhooks/{id}` → 204. Deliveries are `{id, type, data, created_at}` with `X-Webhook-Signature` = hex HMAC-SHA256 of the raw body with the signing secret.
  - The webhook `data` (built by `WebhookService::postPayload()`, `app/Services/WebhookService.php:106-144`) and `PostResource` (the REST API) differ in fields and date format (`PostResource` uses `Y-m-d H:i:s`). The app normalizes both to one post shape. The webhook payload carries `social_account_id`, `platform`, `labels`, `publish_status`, `platform_url` and `error_message`, enough for the Channel filter, except `post.deleted`, which sends only `{ id, workspace_id }` (`SendPostDeletedWebhook.php:24`).
  - `GET /api/posts` filters by `status` and `search` since trypostit/trypost#573 (merged to `main`). Posts come unscheduled first, then by `scheduled_at` descending; ideas come newest first (`created_at`, `id`).
  - Webhook `endpoint` is a URL of at most 255 characters. TryPost pauses a webhook after 5 failed deliveries in a row and emails the workspace owner (`app/Jobs/DispatchWebhook.php:156`).

## Approaches considered

1. **Zapier Platform CLI, code in the repo (picked).** Versioned, testable with Vitest, reviewed in PRs, same workflow as the n8n node. Needed for REST hooks, dynamic fields and normalization.
2. **Zapier Platform UI (visual builder).** Fast for a handful of actions, but no tests, no code review, and awkward for dynamic per-network fields and payload normalization. Rejected for an integration this size.
3. **Ship v1 small, grow later.** Rejected by the owner: the goal is to build it once, complete.

## What it contains

### Authentication

Custom auth with one field, **API key** (from TryPost → Settings → API keys). Sent as `Authorization: Bearer`. Test: `GET /api/workspace`; connection label: the workspace `name`. Errors mapped to clear messages: 401 (invalid key), 402 (workspace has no active subscription), 403 (key user is not an admin), 429 (rate limit; throw Zapier's throttled error with `Retry-After`).

### Triggers — instant (REST hooks)

One trigger per webhook event, each subscribing a webhook to its one event:

| Trigger | Event |
| --- | --- |
| New Post | `post.created` |
| Post Scheduled | `post.scheduled` |
| Post Unscheduled | `post.unscheduled` |
| Post Published | `post.published` |
| Post Failed | `post.failed` |
| Post Deleted | `post.deleted` |
| Post Deleted on Network | `post.deleted_on_network` |
| Post Restored | `post.restored` |

- `performList` returns recent real posts for the test step (`GET /api/posts` with the matching `status` where one exists; otherwise the latest posts), normalized to the same shape as the webhook.
- Optional input on each: **Channel** (dropdown); posts from other channels are filtered out in `perform`.
- Signature: verify `X-Webhook-Signature` with the secret stored at subscribe time; reject a mismatch.
- Lifecycle (builder's call, recorded here): Zapier calls `performUnsubscribe` when a Zap is turned off or deleted (delete the webhook; a 404 there counts as done) and `performSubscribe` when it is turned on again (a new webhook), so a paused Zap never leaves a webhook behind. A webhook TryPost paused after 5 failed deliveries (Zapier down) is not repaired by the app; the owner gets TryPost's email, and turning the Zap off and on recreates it. The help text of each instant trigger says so.

### Triggers — polling

| Trigger | Source | Dedupe |
| --- | --- | --- |
| New Idea | `GET /api/ideas` (newest first) | idea `id` |
| New Post Awaiting Approval | `GET /api/posts?status=pending_approval` | post `id` |
| New Social Account | `GET /api/social-accounts` | account `id` |

### Actions

| Action | Endpoint |
| --- | --- |
| Create Post | `POST /api/posts` |
| Create Posts on Several Channels | `POST /api/posts/batch` |
| Update Post | `PUT /api/posts/{post}` |
| Delete Post | `DELETE /api/posts/{post}` |
| Attach Media to Post | `POST /api/posts/{post}/media/from-url` |
| Approve Post | `POST /api/posts/{post}/approve` |
| Reject Post | `POST /api/posts/{post}/reject` |
| Add Note to Post | `POST /api/posts/{post}/notes` |
| Create Idea | `POST /api/ideas` |
| Update Idea | `PUT /api/ideas/{idea}` |
| Move Idea to Stage | `PUT /api/ideas/{idea}` with `idea_stage_id` (the `/move` endpoint needs the full stage order) |
| Delete Idea | `DELETE /api/ideas/{idea}` |
| Create Label | `POST /api/labels` |
| Get Post Metrics | `GET /api/posts/{post}/metrics` |
| Get Workspace Analytics | `GET /api/analytics` |

**Create Post** fields:
- Channel (dropdown from `/social-accounts`), Content, Status (Draft / Schedule / Publish now).
- With Schedule: When (At a date and time / Add to queue); date-time or queue position (Next free slot / Top of queue).
- Media URLs (list → `media[].url`), Labels (multi-select dropdown).
- Post type (dropdown from `/content-types` for the chosen channel's network; empty = chosen from the media).
- Network settings as dynamic fields that appear only for the chosen channel's network: Pinterest board (dropdown, `/social-accounts/{id}/boards`), Discord channel (dropdown, `/social-accounts/{id}/channels`), TikTok privacy level (from `/social-accounts/{id}/tiktok-creator-info`), YouTube title, plus an advanced **Network settings (JSON)** field merged into `meta` for everything else (polls, thread replies, first comment, Google Business events).

Create Posts on Several Channels uses the same fields with a multi-select of channels and one shared text; network settings per destination are taken from the JSON field only.

Validation errors (422) are shown with the field name and message from the response.

### Searches

| Search | How |
| --- | --- |
| Find Post | `GET /api/posts` with `search`, `status`, `channels[]`; first match |
| Find Idea | pages `GET /api/ideas`, first idea whose title contains the text (ignoring case) |
| Find Social Account | `GET /api/social-accounts`, match by name or username |
| Find or Create Label | `GET /api/labels`, match by name; create when missing |

Find Idea has no server-side search, so it reads at most 5 pages and says so in its help text.

### Output shape

One normalized post object for every trigger, action and search that returns a post: id, status, publish status, content (plain text and HTML), channel (id, network, name, username), post type, scheduled_at / published_at (ISO 8601), permalink, error message, labels (names and ids), created_at, updated_at. Same idea for ideas and social accounts.

### Templates to request after the app is public

1. RSS new item → Create Post (queue)
2. Google Sheets new row → Create Post (scheduled)
3. WordPress new post → Create Post
4. YouTube new video → Create Post
5. Post Published → Slack message
6. Post Failed → Slack message / email
7. Post Published → Google Sheets row
8. New Post Awaiting Approval → Slack message
9. Trello card / Notion page → Create Idea
10. Schedule weekly → Get Workspace Analytics → Google Sheets row

## Decided by the owner

- Repo name `trypost-zapier`.
- Full scope in one release (above), no v1/v2 split.
- Superpowers planning, then TDD for implementation.
- No change to the TryPost app.
- TryPost Cloud only, no self-hosted URL field.

## Calls made without the owner (check these)

- The repository is open source (MIT), like the n8n node; the Zapier deploy key lives only in CI secrets or the owner's machine.
- Instant triggers: one trigger per event, and an optional Channel filter applied in `perform`.
- Network settings: dropdowns for Pinterest board, Discord channel, TikTok privacy and YouTube title; everything else through a Network settings (JSON) field.
- Find Idea reads at most 5 pages, since `/ideas` has no search.
- A webhook TryPost paused is not repaired by the app (see Lifecycle).

## Left to the builder

- File layout, helper names, how the normalizer is organized.
- Exact help text and sample data (must match the live shape).
- Which TikTok creator-info fields to expose beyond privacy level.
- Test structure (Vitest with `nock`-style HTTP mocking for every trigger, action and search; signature verification and error mapping covered).
