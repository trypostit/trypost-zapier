# TryPost Zapier Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Every task follows superpowers:test-driven-development: the failing test comes first and is run before the code.

**Goal:** A public Zapier integration for TryPost Cloud with 8 instant triggers, 3 polling triggers, 15 actions and 4 searches, ready for Zapier's review.

**Architecture:** A Zapier Platform CLI app in TypeScript. One HTTP layer (`beforeRequest` / `afterResponse` middleware) adds the API key and turns TryPost errors into Zapier errors; one normalizer module gives every post, idea, account and label the same output shape whether it came from a webhook or the REST API; each trigger, action and search is a small file that builds a request and calls the normalizer. Dropdowns are hidden triggers.

**Tech Stack:** `zapier-platform-core` / `zapier-platform-cli` 19.3.0, TypeScript, Node 22, Vitest, `nock` for HTTP mocking.

**Spec:** `docs/superpowers/specs/2026-12-03-trypost-zapier-design.md`

## Global Constraints

- TryPost Cloud only: API base `https://app.trypost.it/api`. `process.env.TRYPOST_API_URL` overrides it for tests and `zapier invoke` only; no auth field for it.
- Auth: one field, `api_key`, sent as `Authorization: Bearer <api_key>` with `Accept: application/json`. Test request `GET /workspace`; connection label `{{name}}` from that response.
- Single resources come unwrapped (`JsonResource::withoutWrapping()`); lists come as `{ data, links, meta }`. Page with `page` and stop at `meta.last_page`; never follow `links.next`.
- Every date in any output is ISO 8601 UTC (`new Date(x).toISOString()`). The API's `Y-m-d H:i:s` strings are UTC.
- Instant triggers are REST hooks (`performSubscribe` / `performUnsubscribe` / `perform` / `performList`); no static hooks.
- Sample data of every trigger, action and search is a real normalized object of the same shape as the live output.
- App description: at most 140 characters, starting "TryPost is a". Logo: PNG 512×512, transparent, no app name (owner supplies).
- Repo `trypostit/trypost-zapier`, MIT license, open source. Commits never carry `Co-Authored-By` or AI attribution.
- No change to the TryPost app.
- The CLI binary is `zapier-platform` (v19 dropped `zapier`): `npx zapier-platform validate | push | invoke`.
- Array query params go as repeated keys: `channels[]=a&channels[]=b` (`params: { 'channels[]': ids }`).
- Which lists page: `/social-accounts`, `/labels`, `/posts`, `/ideas` return `{ data, links, meta }`; `/idea-stages` is a plain array; boards are `{ boards, truncated }`, Discord `{ channels }`, `/content-types` `{ platforms: [{ platform, content_types: [{ value, label }] }] }`. There is no `GET /social-accounts/{id}`: find an account in `fetchAllPages('/social-accounts')`.

## Review Focus

1. A webhook delivery whose `X-Webhook-Signature` is missing or wrong, or whose `type` is not the trigger's event (TryPost's "Send test" sends a signed `webhook.test` with empty `data`), must not start a Zap run (`perform` returns `[]`). The signature is checked over the raw bytes, which PHP writes with `\/` and `\u00e9` escapes. Tests in Task 4.
2. A 429 from TryPost must become `z.errors.ThrottledError` with the `Retry-After` seconds, so Zapier retries instead of failing the run. Test in Task 1.
3. A 422 with several field errors must show every `field: message` pair in one readable error, not "status 422". Test in Task 1.
4. A post whose channel was disconnected (webhook `social_account: null`, REST `social_account` missing) must normalize with null channel fields, never throw. Test in Task 2.
5. A schedule time typed in the Zap user's own zone (Zapier sends ISO with an offset) must reach TryPost as the same instant in UTC. Test in Task 6.

## File Structure

```
src/
  index.ts                     app definition: auth, middleware, triggers, creates, searches
  constants.ts                 apiUrl(path), WEBHOOK_EVENTS
  authentication.ts            custom auth
  middleware.ts                addAuthHeaders (before), handleErrors (after)
  normalize.ts                 toIso, htmlToText, normalizePost, normalizeIdea, normalizeAccount, normalizeLabel
  fields.ts                    shared input fields (channel, labels, media urls, meta json, schedule)
  samples.ts                   one sample per normalized shape
  dropdowns/                   hidden triggers: channels, labels, ideaStages, contentTypes, pinterestBoards, discordChannels, tiktokPrivacy
  triggers/postHook.ts         makePostHookTrigger(event, ...)
  triggers/hooks.ts            the 8 instant triggers built from makePostHookTrigger
  triggers/newIdea.ts, triggers/postAwaitingApproval.ts, triggers/newSocialAccount.ts
  creates/post.ts, creates/postBatch.ts, creates/updatePost.ts, creates/deletePost.ts, creates/attachMedia.ts,
  creates/approvePost.ts, creates/rejectPost.ts, creates/addNote.ts,
  creates/idea.ts, creates/updateIdea.ts, creates/moveIdea.ts, creates/deleteIdea.ts, creates/label.ts,
  creates/postMetrics.ts, creates/workspaceAnalytics.ts
  searches/post.ts, searches/idea.ts, searches/socialAccount.ts, searches/label.ts
test/                          one *.test.ts per src file with behaviour, plus test/helpers.ts
```

---

### Task 1: Scaffold, authentication and the HTTP layer

**Files:**
- Create: the scaffold from `npx -p zapier-platform-cli@19.3.0 zapier-platform init . --template typescript` (keep its build and Vitest setup), `src/constants.ts`, `src/authentication.ts`, `src/middleware.ts`, `src/index.ts`, `test/helpers.ts`, `test/authentication.test.ts`, `test/middleware.test.ts`, `LICENSE` (MIT), `.gitignore` (`node_modules`, `lib`, `.zapierapprc`, `.env`)

**Interfaces:**
- Produces: `apiUrl(path: string): string` (`${process.env.TRYPOST_API_URL ?? 'https://app.trypost.it/api'}${path}`); `test/helpers.ts` exports `appTester` (`createAppTester(App)`), `API` (the base URL used with `nock`), and `bundleWith(inputData?: object, extra?: object)` returning a bundle with `authData: { api_key: 'test-key' }`.

- [ ] **Step 1:** `git init`, run the init command above, `npm install`, add `nock` as a dev dependency, confirm `npm test` runs the template's test. Delete the template's sample triggers.
- [ ] **Step 2: Write failing tests** in `test/authentication.test.ts`: `test passes and labels the connection with the workspace name` (nock `GET /workspace` with header `authorization: Bearer test-key` → `{ id, name: 'Acme' }`; `appTester(App.authentication.test, bundle)` resolves and `App.authentication.connectionLabel` is `'{{name}}'`); `test fails with the API key message on 401`.
- [ ] **Step 3: Write failing tests** in `test/middleware.test.ts`, each through a real request to `GET /workspace`:
  - `401 asks for a new API key` → `z.errors.Error`, message contains "API key", code `AuthenticationError`.
  - `402 says the workspace has no active subscription`.
  - `403 says the key's user must be a workspace admin`.
  - `429 throws ThrottledError with Retry-After` (header `Retry-After: 17` → `error.name === 'ThrottledError'`, `delay === 17`).
  - `422 lists every field error` (body `{ message: 'The given data was invalid.', errors: { content: ['Too long.'], scheduled_at: ['Must be in the future.'] } }` → message contains `content: Too long.` and `scheduled_at: Must be in the future.`).
  - `other 4xx/5xx use the body message` (`500 { message: 'Server Error' }` → message contains `Server Error`).
- [ ] **Step 4:** Run `npx vitest run test/authentication.test.ts test/middleware.test.ts`. Expected: FAIL.
- [ ] **Step 5:** Implement `addAuthHeaders(request, z, bundle)` and `handleErrors(response, z, bundle)` in `src/middleware.ts` (set `skipThrowForStatus: true` on requests so `handleErrors` owns every status ≥ 400; a request may pass `allowStatuses: number[]` in its options, read by `handleErrors`, to receive those statuses untouched: unsubscribe uses `[404]`), `authentication` in `src/authentication.ts` (`type: 'custom'`, field `api_key`, required, password, help text pointing to TryPost → Settings → API keys), and register both in `src/index.ts`.
- [ ] **Step 6:** Run the two test files. Expected: PASS. Run `npx zapier-platform validate`. Expected: no errors.
- [ ] **Step 7:** Commit `Scaffold the app with API key auth and TryPost error handling`.

### Task 2: Normalizers and samples

**Files:**
- Create: `src/normalize.ts`, `src/samples.ts`, `test/normalize.test.ts`

**Interfaces:**
- Produces:
  - `toIso(value: string | null | undefined): string | null`
  - `htmlToText(html: string | null): string` (drop tags, turn `<br>`/`</p>` into newlines, decode `&amp; &lt; &gt; &quot; &#39; &nbsp;`, trim)
  - `normalizePost(raw: object): Post` where `Post = { id, status, publish_status, content, content_text, content_type, channel_id, network, channel_name, channel_username, scheduled_at, published_at, permalink, error_message, labels: {id,name}[], label_names, author_name, created_at, updated_at }`
  - `normalizeIdea(raw) : { id, title, body, idea_stage_id, labels, label_names, created_at, updated_at }`
  - `normalizeAccount(raw): { id, network, name, username, status, has_posting_schedule, timezone }`
  - `normalizeLabel(raw): { id, name, color }`
  - `samples.ts`: `postSample`, `ideaSample`, `accountSample`, `labelSample`, each produced by running the normalizer over a fixture.

- [ ] **Step 1: Write failing tests:**
  - `normalizes a webhook post` using the webhook shape (`social_account: { id, platform, display_name, username }`, ISO dates with `+00:00`): `channel_id`, `network`, `channel_name`, `channel_username` from `social_account`; `permalink` from `platform_url`; `scheduled_at === '2026-12-10T15:00:00.000Z'`; `label_names === 'Launch, Blog'`; `author_name` from `author.name`.
  - `normalizes a REST post` with `'2026-12-10 15:00:00'` → `'2026-12-10T15:00:00.000Z'`, and `social_account` from `SocialAccountResource`.
  - `a post whose channel is gone keeps its display name` (`social_account: null`, `social_account_id: null`, `display_name: 'Acme'`) → `channel_id === null`, `channel_name === 'Acme'`, no throw.
  - `content_text strips HTML` (`'<p>Hi &amp; bye</p><p>Two</p>'` → `'Hi & bye\nTwo'`).
  - `toIso(null) === null`.
  - one case each for `normalizeIdea`, `normalizeAccount` (`platform` → `network`, `display_name` → `name`), `normalizeLabel`.
- [ ] **Step 2:** Run `npx vitest run test/normalize.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `src/normalize.ts` and `src/samples.ts`. `channel_id` is `social_account?.id ?? social_account_id ?? null` (`PostResource` has no `social_account_id`); `network` is `social_account?.platform ?? platform ?? null`; channel name and username fall back to `display_name` / `display_username`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `Normalize posts, ideas, accounts and labels to one shape`.

### Task 3: Dropdowns (hidden triggers) and shared fields

**Files:**
- Create: `src/dropdowns/*.ts` (7 files), `src/fields.ts`, `test/dropdowns.test.ts`
- Modify: `src/index.ts` (register)

**Interfaces:**
- Produces hidden triggers with these keys and outputs (`{ id, name }` unless noted):
  - `channel_list`: all pages of `GET /social-accounts`, name `"<network> · <display_name> (@username)"`
  - `label_list`: all pages of `GET /labels`
  - `idea_stage_list`: `GET /idea-stages` (plain array, no paging)
  - `content_type_list`: finds the chosen account's `platform` in all pages of `/social-accounts`, then `GET /content-types` → the `content_types` of the matching `platforms[]` entry, `{ id: value, name: label }`
  - `pinterest_board_list`: `GET /social-accounts/{social_account_id}/boards` → `boards`
  - `discord_channel_list`: `GET /social-accounts/{social_account_id}/channels` → `channels`
  - `tiktok_privacy_list`: `privacy_level_options` of `GET /social-accounts/{social_account_id}/tiktok-creator-info`, `{ id: option, name: humanized option }`
- `src/fields.ts` exports `channelField` (`key: 'social_account_id'`, `dynamic: 'channel_list.id.name'`, `altersDynamicFields: true`), `labelsField` (`label_ids`, `list: true`, `dynamic: 'label_list.id.name'`), `mediaUrlsField` (`media_urls`, `list: true`), `metaJsonField` (`meta_json`, `type: 'text'`, help links to docs.trypost.it), `networkFields(z, bundle): Promise<Field[]>` (finds the chosen channel in `fetchAllPages('/social-accounts')` and returns the Pinterest board / Discord channel / TikTok privacy / YouTube title field for its network, `[]` otherwise), `buildMeta(inputData): object | undefined` (parses `meta_json`, throws `z.errors.Error('Network settings must be a JSON object')` when it is not an object, then sets `board_id`, `channel_id`, `privacy_level`, `title` from the dynamic fields; returns `undefined` when empty).
- `fetchAllPages(z, path, params?): Promise<object[]>` in `src/fields.ts`, reading `meta.last_page`.

- [ ] **Step 1: Write failing tests:** `channel_list reads every page` (two nocked pages, `meta.last_page: 2`, both sets returned); `content_type_list keeps the chosen channel's network`; `pinterest_board_list calls the chosen account`; `networkFields returns the board field for Pinterest and nothing for Bluesky`; `buildMeta merges JSON and dynamic fields`; `buildMeta rejects a JSON array`.
- [ ] **Step 2:** Run `npx vitest run test/dropdowns.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the dropdowns, `fields.ts` and registration. Each hidden trigger has `display.hidden: true`.
- [ ] **Step 4:** Run the tests. Expected: PASS. `npx zapier-platform validate` clean.
- [ ] **Step 5:** Commit `Add dropdowns and the shared post fields`.

### Task 4: Instant triggers (REST hooks)

**Files:**
- Create: `src/triggers/postHook.ts`, `src/triggers/hooks.ts`, `test/hooks.test.ts`
- Modify: `src/index.ts`

**Interfaces:**
- Consumes: `normalizePost`, `postSample`, `channelField`, `apiUrl`.
- Produces: `makePostHookTrigger({ key, event, noun, label, description, sampleStatus?: string })`. `hooks.ts` builds `post_created` (`post.created`), `post_scheduled`, `post_unscheduled`, `post_published`, `post_failed`, `post_deleted_on_network`, `post_restored` with it. `sampleStatus` is `scheduled`, `published` and `failed` for those three triggers; the others list the latest posts.
- `post_deleted` is its own trigger in `hooks.ts`: TryPost sends only `{ id, workspace_id }` for `post.deleted` (`SendPostDeletedWebhook.php:24`), so its output and sample are `{ id, workspace_id }`, it has no Channel field, and `performList` maps the latest posts to that shape. It reuses the subscribe, unsubscribe and signature helpers exported from `postHook.ts` (`subscribeHook(event)`, `unsubscribeHook`, `verifiedBody(bundle): object | null`).
- `post_scheduled`'s help text says it fires again each time a post is rescheduled.

- [ ] **Step 1: Write failing tests** (on `post_published` unless named):
  - `subscribe creates a webhook for the one event` (nock `POST /webhooks` with body `{ endpoint: bundle.targetUrl, events: ['post.published'] }` → `{ id: 'wh1', signing_secret: 's3cret' }`; result is that object).
  - `unsubscribe deletes the webhook` (`DELETE /webhooks/wh1` → 204) and `unsubscribe treats 404 as done`.
  - `perform returns the normalized post when the signature matches` (`bundle.rawRequest.content` = raw JSON, `bundle.rawRequest.headers['Http-X-Webhook-Signature']` = hex HMAC-SHA256 of it with `s3cret`, `bundle.subscribeData = { id: 'wh1', signing_secret: 's3cret' }`, `bundle.cleanedRequest` = parsed body; output `[normalizePost(body.data)]` with `id` set to the post id).
  - `perform drops a delivery with a wrong signature` and `perform drops a delivery without a signature` → `[]`.
  - `perform verifies the raw bytes` (fixture content `{"type":"post.published","data":{"content":"Caf\u00e9 https:\/\/x.com"...}}` signed as-is; re-serialising would fail).
  - `perform drops TryPost's test ping` (signed `{ type: 'webhook.test', data: {} }` → `[]`).
  - `post_deleted returns id and workspace_id`.
  - `perform drops a post from another channel when a channel is chosen` → `[]`.
  - `performList lists published posts` (nock `GET /posts?status=published`).
  - `post_unscheduled performList lists the latest posts` (nock `GET /posts` without `status`).
- [ ] **Step 2:** Run `npx vitest run test/hooks.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `makePostHookTrigger`. Compare signatures with `crypto.timingSafeEqual` on equal-length buffers. Each trigger's description ends with: "If TryPost pauses the webhook after repeated failed deliveries, turn the Zap off and on again."
- [ ] **Step 4:** Run the tests. Expected: PASS. `validate` clean.
- [ ] **Step 5:** Commit `Add the instant post triggers`.
- [ ] **Step 6 (needs the owner's Zapier login):** `npx zapier-platform push`, turn on a private Zap on Post Published, publish a post, and confirm in the Zap history that `bundle.rawRequest.content` and `Http-X-Webhook-Signature` arrive and the run fires. If the raw body is missing, stop and report before Task 5.

### Task 5: Polling triggers

**Files:**
- Create: `src/triggers/newIdea.ts`, `src/triggers/postAwaitingApproval.ts`, `src/triggers/newSocialAccount.ts`, `test/polling.test.ts`
- Modify: `src/index.ts`

**Interfaces:**
- Produces trigger keys `new_idea` (`GET /ideas`, page 1), `post_awaiting_approval` (all pages of `GET /posts?status=pending_approval`; each item's `id` is `${post.id}:${post.approval_requested_at}` and the post id goes in `post_id`, so a post sent for approval again fires again), `new_social_account` (all pages of `GET /social-accounts`). Each returns normalized objects with `id`, so Zapier dedupes by `id`.

- [ ] **Step 1: Write failing tests:** one per trigger asserting the request (path and `status=pending_approval`) and the normalized output; `post_awaiting_approval reads every page`; `post_awaiting_approval ids combine the post and the request time`; `post_awaiting_approval` with an empty `data` returns `[]`.
- [ ] **Step 2:** Run `npx vitest run test/polling.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the three triggers.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `Add the idea, approval and account polling triggers`.

### Task 6: Create Post

**Files:**
- Create: `src/creates/post.ts`, `test/createPost.test.ts`
- Modify: `src/index.ts`

**Interfaces:**
- Consumes: `channelField`, `labelsField`, `mediaUrlsField`, `metaJsonField`, `networkFields`, `buildMeta`, `normalizePost`.
- Produces: create key `create_post`; `buildPostBody(inputData): object` exported for Task 7 and Task 8.
- Input fields: `social_account_id` (required), `content` (text), `status` (`draft` default / `scheduled` / `publishing`, labels Draft / Schedule / Publish now, `altersDynamicFields`), and, when `status === 'scheduled'`, `schedule_mode` (`date` / `queue`) with `scheduled_at` (datetime) or `queue` (`next` / `top`); `content_type` (`dynamic: 'content_type_list.id.name'`), `media_urls`, `label_ids`, the network fields, `meta_json`.
- `buildPostBody` sends only filled keys: `content`, `status`, `scheduled_at` as `new Date(x).toISOString()`, `queue`, `content_type`, `media: media_urls.map(url => ({ url }))`, `label_ids`, `meta: buildMeta(...)`. `schedule_mode` is never sent.

- [ ] **Step 1: Write failing tests:**
  - `creates a draft with only the channel and text` (body exactly `{ social_account_id, content, status: 'draft' }`).
  - `schedules at a time in UTC` (`scheduled_at: '2026-12-10T12:00:00-03:00'` → body `scheduled_at: '2026-12-10T15:00:00.000Z'`, no `queue`).
  - `adds to the queue` (`schedule_mode: 'queue'`, `queue: 'top'` → body `queue: 'top'`, no `scheduled_at`).
  - `sends media URLs and labels`.
  - `sends the Pinterest board in meta` (`board_id` field + `meta_json: '{"link":"https://x.com"}'` → `meta: { link, board_id }`).
  - `returns the normalized post`.
  - `shows the field errors of a 422` (ends in the Task 1 message).
  - `the field list adds the schedule fields only when scheduling` (call the dynamic input fields with `status: 'draft'` and `'scheduled'`).
- [ ] **Step 2:** Run `npx vitest run test/createPost.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `src/creates/post.ts`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `Add Create Post`.

### Task 7: Create Posts on Several Channels

**Files:**
- Create: `src/creates/postBatch.ts`, `test/createPostBatch.test.ts`

**Interfaces:**
- Consumes: `buildPostBody`, `buildMeta`.
- Produces: create key `create_posts_batch`. Fields as Create Post without the network dropdowns: `social_account_ids` (`list: true`, required, channel dropdown), and `meta_json`. Body: `{ status, content, media, scheduled_at, queue, label_ids, destinations: ids.map(id => ({ social_account_id: id, meta })) }`, the same `meta` on each destination: openapi `PlatformMeta` says every known key is validated whatever the network and only the destination's network's keys are used when publishing. Output: `{ posts: Post[], post_ids: string }`, read from the 201 response `{ posts: Post[] }`; `post_ids` joins the ids with commas.

- [ ] **Step 1: Write failing tests:** `sends one destination per channel with the shared meta`; `returns every created post normalized`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add Create Posts on Several Channels`.

### Task 8: Update, delete and attach media to a post

**Files:**
- Create: `src/creates/updatePost.ts`, `src/creates/deletePost.ts`, `src/creates/attachMedia.ts`, `test/postEdits.test.ts`

**Interfaces:**
- Produces creates `update_post` (`PUT /posts/{post_id}`, every field optional, body from `buildPostBody` without `social_account_id`, empty fields omitted), `delete_post` (`DELETE /posts/{post_id}` → `{ id, deleted: true }`), `attach_media` (`POST /posts/{post_id}/media/from-url` with `{ urls: media_urls.map(url => ({ url })) }`, at most 10, refused before the request when more, returns the normalized post). `post_id` is a text field with help "Use the ID from a TryPost trigger or Find Post".

- [ ] **Step 1: Write failing tests:** `update sends only the filled fields`; `delete returns the id`; `attach media sends the URLs as objects`; `attach media refuses more than 10`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add Update Post, Delete Post and Attach Media`.

### Task 9: Approvals and notes

**Files:**
- Create: `src/creates/approvePost.ts`, `src/creates/rejectPost.ts`, `src/creates/addNote.ts`, `test/approvals.test.ts`

**Interfaces:**
- Produces `approve_post` (`POST /posts/{post_id}/approve`; optional `publish_now` boolean or `scheduled_at` datetime, never both, and `publish_now` is sent only when true: when both are filled, throw `z.errors.Error('Choose publish now or a new time, not both.')` before calling the API), `reject_post` (`POST /posts/{post_id}/reject`, no body), `add_note` (`POST /posts/{post_id}/notes` with `{ body }`, returns `{ id, body, created_at }`).

- [ ] **Step 1: Write failing tests:** `approve without options sends an empty body`; `approve converts the new time to UTC`; `approve refuses publish now with a time`; `reject posts to the reject route`; `add note sends the body`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add Approve Post, Reject Post and Add Note`.

### Task 10: Ideas and labels

**Files:**
- Create: `src/creates/idea.ts`, `src/creates/updateIdea.ts`, `src/creates/moveIdea.ts`, `src/creates/deleteIdea.ts`, `src/creates/label.ts`, `test/ideas.test.ts`

**Interfaces:**
- Produces `create_idea` (`POST /ideas`: `title`, `body`, `idea_stage_id` via `idea_stage_list`, `label_ids`), `update_idea` (`PUT /ideas/{idea_id}`, filled fields only), `move_idea` (`PUT /ideas/{idea_id}` with `{ idea_stage_id }`; the `/move` endpoint needs the full order of the target stage, `idea_ids`, and answers 422 `stale_idea_order` otherwise), `delete_idea` (`DELETE /ideas/{idea_id}` → `{ id, deleted: true }`), `create_label` (`POST /labels` with `name` and `color`; `color` defaults to `#6366F1` and must match `^#[0-9A-Fa-f]{6}$`, checked before the request).

- [ ] **Step 1: Write failing tests:** one per action asserting path, body and normalized output; `create label refuses a color that is not #RRGGBB`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add the idea actions and Create Label`.

### Task 11: Metrics and analytics

**Files:**
- Create: `src/creates/postMetrics.ts`, `src/creates/workspaceAnalytics.ts`, `test/analytics.test.ts`

**Interfaces:**
- Produces `get_post_metrics` (`GET /posts/{post_id}/metrics`, response `{ post_id, platform, publish_status, platform_post_id, platform_url, metrics: { available, reason, publication, snapshot, metrics: { <name>: { value, … } } } }`). Output: `{ post_id, network ← platform, publish_status, permalink ← platform_url, available, reason, <name> ← metrics.metrics.<name>.value for each name, every snapshot `*_count` field with nulls kept }`.
- `get_workspace_analytics` (`GET /analytics` with `range` `7d` / `30d` (default) / `mtd` / `custom`; for `custom`, `start` and `end` converted to `YYYY-MM-DD`; optional `channels[]` and `labels[]`). Output: `start ← range.start`, `end ← range.end`, each `summary.<metric>` as `<metric>_value`, `<metric>_previous`, `<metric>_change`, and `top_posts` kept as the object keyed by metric.

- [ ] **Step 1: Write failing tests:** `post metrics take each value`; `post metrics keep null snapshot counts`; `analytics sends the range and channels`; `custom range sends start and end as dates`; `analytics names summary values, previous and change`. Use the `PostMetrics` and `WorkspaceAnalyticsReport` examples from `openapi.json` as fixtures.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add Get Post Metrics and Get Workspace Analytics`.

### Task 12: Searches

**Files:**
- Create: `src/searches/post.ts`, `src/searches/idea.ts`, `src/searches/socialAccount.ts`, `src/searches/label.ts`, `test/searches.test.ts`
- Modify: `src/index.ts` (searches and the `searchOrCreate` for labels)

**Interfaces:**
- Produces `find_post` (`GET /posts` with `search`, `status`, `channels[]`; first match or `[]`), `find_idea` (reads pages of `GET /ideas` up to page 5 or `meta.last_page`, first idea whose title contains the text ignoring case), `find_social_account` (all pages, match `display_name` or `username` ignoring case and a leading `@`), `find_label` (all pages of `GET /labels`, exact name ignoring case) paired with `create_label` as Find or Create.

- [ ] **Step 1: Write failing tests:** `find post sends the filters`; `find idea stops after five pages`; `find idea matches ignoring case`; `find social account matches @username`; `find label matches ignoring case and returns [] when missing`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add the searches and Find or Create Label`.

### Task 13: Release readiness

**Files:**
- Create: `README.md` (what it does, the list of triggers/actions/searches, local development with `TRYPOST_API_URL`, release steps), `.github/workflows/ci.yml` (Node 22: `npm ci`, `npm test`, `npx zapier-platform validate`), `test/app.test.ts`
- Modify: `src/index.ts` (app `description`), `package.json` (`name: trypost-zapier`, `license: MIT`, `engines.node: 22`)

- [ ] **Step 1: Write failing tests** in `test/app.test.ts`: `every trigger, create and search has sample data`; `every operation's sample has the keys of its normalizer's output`; `the description starts with "TryPost is a" and is at most 140 characters`; `no trigger is a static hook`.
- [ ] **Step 2:** Run. Expected: FAIL on the description at least.
- [ ] **Step 3:** Set the description to `TryPost is an agentic social media scheduler: plan, write and publish to every network with your AI agents.` (count ≤ 140) and fill any missing samples.
- [ ] **Step 4:** Run the whole suite and `validate`. Expected: PASS, no validation errors or warnings.
- [ ] **Step 5:** Commit `Prepare the app for Zapier review`.

---

## Owner steps (not for agents)

These need the owner's accounts and stay out of the tasks:

1. Create the Zapier developer account with a `@trypost.it` admin email; run `npx zapier-platform login` and `npx zapier-platform register "TryPost"`; set `ZAPIER_DEPLOY_KEY` in the repo's GitHub secrets.
2. Create the public GitHub repo `trypostit/trypost-zapier` and push.
3. Supply the logo (PNG 512×512, transparent, no name).
4. Create the TryPost account `integration-testing@zapier.com` with a subscription that does not expire, and an API key for it.
5. `npx zapier-platform push`, then run every trigger, action and search once live (T001) before submitting for review.
6. After review: 3 users with live Zaps (S001) to leave beta; then request the 10 templates from the spec.
