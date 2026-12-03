# TryPost for Zapier

A public [Zapier](https://zapier.com) integration for TryPost Cloud, built with the Zapier Platform CLI (`zapier-platform-core` / `zapier-platform-cli` 19.3, TypeScript, ES modules, Node 22). The design and the plan it was built from are in `docs/superpowers/`.

## Project structure

```
src/
  index.ts            app definition: auth, middleware, triggers, creates, searches
  constants.ts        apiUrl()
  authentication.ts   API key auth (custom), tested with GET /workspace
  middleware.ts       Bearer header; TryPost errors → Zapier errors (401, 402, 403, 422, 429)
  normalize.ts        one output shape per record (post, idea, account, label)
  fields.ts           shared input fields, fetchAllPages(), buildMeta(), filled()
  bundle.ts           withInput(): hands a perform its typed inputData
  samples.ts          sample data, built by the normalizers
  dropdowns/          hidden triggers behind dynamic dropdowns
  triggers/           instant (REST hook) and polling triggers
  creates/            actions
  searches/           searches and Find or Create
  types/              one file per module (api, post, idea, note, socialAccount, label, webhook, analytics, dropdown, workspace)
  test/               Vitest tests (*.test.ts), one file per area, fixtures in test/fixtures
```

## Rules

- **Imports go through the `@/` alias** (`import { filled } from '@/fields.js'`), never a relative path (`./`, `../`), even for a sibling file. `@/` is `src/` (`tsconfig.json` `paths`, `vitest.config.ts` `resolve.alias`); `tsc-alias` rewrites it in `dist` after `tsc`, so Zapier runs plain relative imports. Keep the `.js` extension (ES modules). The one exception is `package.json`, which sits outside `src`.
- **English only.** Code, comments, copy, commit messages, test data and sample names are English (sample people are `Jane Cooper`, never a Portuguese name or word). Nothing in the repository is in Portuguese.
- **Everything is typed, tests included.** No `any`, no implicit `any` (`strict`, `noImplicitAny`), no unused locals or parameters. `npm test` runs `tsc -p tsconfig.typecheck.json` over `src` and the tests before Vitest, so a type error fails the suite and CI.
  - API responses are read through their type (`response.data as ApiPost`, `Paginated<ApiIdea>`), never an inline shape. Request bodies are built as their type (`const body: ApprovePostRequestBody = …`) and the tests check them with the same type (`.post('/posts', (body: PostRequestBody) => …)`).
  - Every `perform` is wrapped in `withInput(...)` and takes `Bundle<XInput>`, the input type of that operation in `src/types`; Zapier types `bundle.inputData` loosely, and `withInput` is the one place it is narrowed. Hook data read from the bundle (`subscribeData`) goes through its own typed reader.
  - Field lists end with `satisfies InputField[]`, never `as InputField[]`; samples use `satisfies` or a typed normalizer.
  - Test fixtures are annotated with their API type (`restPost: ApiPost`), and tests call an operation through its export (`approvePost.operation.perform`), not `App.creates.approve_post`.
- **Types live in `src/types/`, one file per module** (`post.ts`, `idea.ts`, `socialAccount.ts`, …, and `api.ts` for what every request shares: `JsonObject`, `Paginated<T>`, `ErrorBody`, `TryPostRequest`). Each module holds the API shape (`ApiPost`), the output shape (`Post`), the operation inputs (`PostInput`) and the request bodies (`PostRequestBody`). Never declare a type in another file, and never cast a response to an inline shape (`as { data: … }`): name it in its module's file and import it with `import type … from '@/types/<module>.js'`. A new module gets its own file.
- **TDD.** Every behaviour change starts with a failing test in `src/test`, run and seen failing, then the code. HTTP is mocked with `nock` through `api()` in `src/test/helpers.ts`, which also fails any unmocked request.
- **The API contract is `openapi.json`** in [trypostit/trypost-docs](https://github.com/trypostit/trypost-docs) (docs.trypost.it/api-reference). Check paths, bodies and response shapes there before calling an endpoint; never guess them.
- **TryPost Cloud only.** Requests go to `apiUrl(path)`. `TRYPOST_API_URL` overrides the base for tests and `invoke` only; never add an auth field for it.
- **Lists:** paged lists return `{ data, links, meta }`. Page with `page` and stop at `meta.last_page` (`fetchAllPages`); never follow `links.next` (it drops the filters). Array params go as `'channels[]': ids`.
- **Output shape:** everything that returns a post, idea, account or label goes through its normalizer in `normalize.ts`, so webhooks and REST answers look the same. Dates are ISO 8601 UTC (`toIso`); times sent to TryPost go through `toUtc`.
- **Samples match live output.** A trigger, action or search's `sample` is built from its normalizer; `src/test/app.test.ts` checks every operation has one.
- **Instant triggers are REST hooks** (subscribe, unsubscribe, perform, performList), never static hooks. `perform` checks the `X-Webhook-Signature` HMAC over the raw body and the event `type` before returning anything.
- **Errors:** never throw a generic error from an HTTP status; `middleware.ts` owns that (a 401 is `ExpiredAuthError`, so Zapier asks the user to reconnect). A request that must accept a status passes `allowStatuses` (unsubscribe accepts 404). Input mistakes caught before a request throw `z.errors.Error(message, 'InvalidData', 400)`.
- **Empty input is unset.** `flags.cleanInputData` is off, so an empty field arrives as `''` and an empty list item as `['']`; check a value with `filled()`, read a list with `filledList()`, and send only filled values.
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
