# TryPost for Zapier

A public [Zapier](https://zapier.com) integration for TryPost Cloud, built with the Zapier Platform CLI (`zapier-platform-core` / `zapier-platform-cli` 19.3, TypeScript, ES modules, Node 22). The design and the plan it was built from are in `docs/superpowers/`.

## Project structure

```
src/
  index.ts            app definition: auth, middleware, triggers, creates, searches
  request.ts          apiUrl(), request(), fetchPage(), fetchList(), fetchAllPages(), deleteRecord()
  authentication.ts   API key auth (custom), tested with GET /workspace
  middleware.ts       Bearer header; TryPost errors → Zapier errors
  normalize.ts        one output shape per record (post, idea, account, label, note, metrics, analytics)
  fields.ts           shared input fields, filled() / present() / found(), toUtc(), channelId(), buildPostBody()
  bundle.ts           withInput(): hands a perform its typed inputData
  samples.ts          every sample, built by the normalizers
  dropdowns/          hidden triggers behind dynamic dropdowns
  triggers/           instant (REST hook) and polling triggers
  creates/            actions, one file per subject; index.ts lists them
  searches/           searches and Find or Create
  types/              one file per module (api, post, idea, note, socialAccount, label, webhook, analytics, dropdown, workspace, test)
  test/               Vitest tests (*.test.ts), one file per area, typed fixtures in test/fixtures
```

## Rules

- **Imports go through the `@/` alias** (`import { filled } from '@/fields.js'`), never a relative path (`./`, `../`), even for a sibling file. `@/` is `src/` (`tsconfig.json` `paths`, `vitest.config.ts` `resolve.alias`); `tsc-alias` rewrites it in `dist` after `tsc`, so Zapier runs plain relative imports. Keep the `.js` extension (ES modules). The one exception is `package.json`, which sits outside `src`.
- **English only.** Code, comments, copy, commit messages, test data and sample names are English (sample people are `Jane Cooper`, never a Portuguese name or word). Nothing in the repository is in Portuguese.
- **Everything is typed, tests included.** No `any`, no implicit `any` (`strict`, `noImplicitAny`), no unused locals or parameters. `npm test` runs `tsc -p tsconfig.typecheck.json` over `src` and the tests before Vitest, so a type error fails the suite and CI.
  - Every API call goes through `request<T>()`, `fetchPage<T>()` or `fetchAllPages<T>()` in `request.ts`, the one place a response gets its type; never `z.request(...).data as X` in an operation. Request bodies are built as their type (`const body: ApprovePostRequestBody = …`, or a function returning it), and the tests match them with the same type (`.post('/posts', { … } satisfies PostRequestBody)`).
  - Types say what the API really sends: a field TryPost leaves out of some answers is optional (`labels?`), a field it always sends is not, and the normalizer reads it without `??`. An input that Zapier can send empty is `Blankable<T>`.
  - Every `perform` that reads `inputData` is wrapped in `withInput(...)` and takes `Bundle<XInput>`, the input type of that operation in `src/types`; Zapier types `bundle.inputData` loosely, and `withInput` is the one place it is narrowed. Hook data read from the bundle (`subscribeData`, the raw delivery) goes through its own typed reader.
  - Field lists end with `satisfies InputField[]`, never `as InputField[]`; samples use `satisfies` or a typed normalizer.
  - Test fixtures are annotated with their API type (`restPost: ApiPost`), lists are built with `page()` from `src/test/helpers.ts`, and tests call an operation through its export (`approvePost.operation.perform`), not `App.creates.approve_post`.
  - Every mocked request must be made: `helpers.ts` fails a test that leaves one unused, so a test never needs its own `scope.isDone()`. A paged list is mocked with `mockPage()`, and an error's JSON body read with `appErrorOf()`.
- **Types live in `src/types/`, one file per module** (`post.ts`, `idea.ts`, `socialAccount.ts`, …, and `api.ts` for what every request shares: `JsonObject`, `Paginated<T>`, `ErrorBody`, `TryPostRequest`). Each module holds the API shape (`ApiPost`), the output shape (`Post`), the operation inputs (`PostInput`) and the request bodies (`PostRequestBody`). Never declare a type in another file, and never cast a response to an inline shape (`as { data: … }`): name it in its module's file and import it with `import type … from '@/types/<module>.js'`. A new module gets its own file.
- **TDD.** Every behaviour change starts with a failing test in `src/test`, run and seen failing, then the code. HTTP is mocked with `nock` through `api()` in `src/test/helpers.ts`, which also fails any unmocked request.
- **The API contract is `openapi.json`** in [trypostit/trypost-docs](https://github.com/trypostit/trypost-docs) (docs.trypost.it/api-reference). Check paths, bodies and response shapes there before calling an endpoint; never guess them.
- **TryPost Cloud only.** Requests go to `apiUrl(path)`. `TRYPOST_API_URL` overrides the base for tests and `invoke` only; never add an auth field for it.
- **Lists:** paged lists return `{ data, links, meta }`. Page with `page` and stop at `meta.last_page` (`fetchAllPages`); never follow `links.next` (it drops the filters). Array params go as `'channels[]': ids`.
- **Output shape:** everything an operation returns from TryPost goes through its normalizer in `normalize.ts`, so webhooks and REST answers look the same. Dates are ISO 8601 UTC (`toIso`); times sent to TryPost go through `toUtc(z, value)`, which refuses a date it cannot read with `InvalidData`.
- **Samples match live output.** Every `sample` lives in `samples.ts`, built from an API-shaped record by the operation's normalizer; `src/test/app.test.ts` checks every operation has one.
- **Polling dedupe:** a polling trigger whose records can come back as new (a post sent for approval again) keeps the real `id` and names its dedupe key with `primary` `outputFields`, never a composite `id`: actions take that id.
- **Instant triggers are REST hooks** (subscribe, unsubscribe, perform, performList), never static hooks. `perform` checks the `X-Webhook-Signature` HMAC over the raw body and the event `type` before returning anything.
- **Errors:** never throw a generic error from an HTTP status; `middleware.ts` owns that (`flags.skipThrowForStatus` hands it every status). A 401 is `ExpiredAuthError`, so Zapier asks the user to reconnect; other errors show TryPost's own message, with each field for a 422. A 429 is Zapier's own `ThrottledError` (it runs before `afterResponse`) and waits for `Retry-After`. A request that must accept a status passes `allowStatuses` (unsubscribe accepts 404). Input mistakes caught before a request throw `invalidData(z, message)`.
- **Empty input is unset.** `flags.cleanInputData` is off, so an empty field arrives as `''` and an empty list item as `['']`. Check a value with `filled()`; build a body or query with `present()` / `presentList()`, which turn an empty value into `undefined` (JSON leaves it out, and `request()` drops it from the query). A search whose input is empty finds nothing.
- **A channel used as a filter is checked first.** TryPost drops any channel filter that is not a UUID and then reads every channel, so Find Post, analytics and the trigger test pull pass the value through `channelId()` / `channelIds()`, which refuse it with `InvalidData`.
- **ID fields have a dropdown** (`dynamic`) and a `search` link, as Zapier's checks ask.
- **Copy** (labels, descriptions, help text) is English, written for the person building the Zap, and uses the names TryPost shows on screen.

## Commands

```bash
npm test                          # typecheck (src + tests), tsc + tsc-alias, every Vitest test
npm run typecheck                 # the typecheck alone
npx zapier-platform validate      # Zapier's structural and integration checks; must report no issues
TRYPOST_API_URL=https://trypost.test/api npx zapier-platform invoke auth test
```

CI (`.github/workflows/ci.yml`) runs `npm test` and `zapier-platform validate` on every push and pull request.

## Git

- Never add `Co-Authored-By` or any AI attribution to commits or pull requests.
- Commit or push only when asked.
