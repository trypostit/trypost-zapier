<p align="center">
  <a href="https://trypost.it">
    <img src="https://raw.githubusercontent.com/trypostit/n8n-nodes-trypost/main/nodes/Trypost/trypost.svg" alt="TryPost" width="96" height="96">
  </a>
</p>

<h1 align="center">TryPost for Zapier</h1>

<p align="center">
  Schedule and publish social media posts from your Zaps, and act on what happens to them.
</p>

<p align="center">
  <a href="https://github.com/trypostit/trypost-zapier/actions/workflows/ci.yml"><img src="https://github.com/trypostit/trypost-zapier/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license"></a>
  <a href="https://zapier.com/apps"><img src="https://img.shields.io/badge/Zapier-integration-ff4f00.svg" alt="Zapier integration"></a>
</p>

<p align="center">
  <a href="https://trypost.it">Website</a> ·
  <a href="https://docs.trypost.it">Documentation</a> ·
  <a href="https://docs.trypost.it/api-reference/introduction">API reference</a>
</p>

---

[TryPost](https://trypost.it) is an agentic social media scheduler for planning, writing, and publishing on autopilot with your favorite AI agents. This integration connects it to [Zapier](https://zapier.com), so any of Zapier's apps can create posts and ideas in TryPost, and anything TryPost does (a post published, failed or waiting for approval) can start a Zap.

Post to **Instagram, TikTok, LinkedIn, X, Threads, Bluesky, Mastodon, Facebook, YouTube, Pinterest, Telegram, Discord and Google Business Profile**.

## What you can build

- **Blog to social:** a new RSS item or WordPress post goes to a channel's queue.
- **Content calendar:** each new Google Sheets row becomes a post scheduled at its date.
- **New video, new post:** a new YouTube video is shared on LinkedIn and X.
- **Team alerts:** a published post goes to Slack; a failed one sends an alert.
- **Approvals in Slack:** a post waiting for approval is announced to the approvers.
- **Ideas from anywhere:** a Trello card or Notion page becomes an idea on the TryPost board.
- **Weekly report:** every Monday, the workspace analytics go into a spreadsheet row.

## Triggers

Instant triggers use TryPost webhooks, so they fire as soon as the event happens. Each one except Post Deleted can be limited to one channel.

| Trigger | Fires when |
| --- | --- |
| New Post | A post is created, including a post created already scheduled. |
| Post Scheduled | A post moves to scheduled, such as a draft being scheduled or a post being approved. Changing the time of a scheduled post does not trigger it. |
| Post Unscheduled | A scheduled post goes back to draft or is sent for approval. |
| Post Published | A post is published on its network. |
| Post Failed | A post fails to publish. |
| Post Deleted | A post is deleted in TryPost (only its ID is sent). |
| Post Deleted on Network | A published post is deleted on its network. |
| Post Restored | A post marked deleted on its network is seen there again. |
| New Post Awaiting Approval | A post is sent for approval, including again after a rejection. Checked every few minutes. |
| New Idea | An idea is added. Checked every few minutes. |
| New Social Account | A social account is connected. Checked every few minutes. |

## Actions

| Action | What it does |
| --- | --- |
| Create Post | Creates a post on one channel: a draft, scheduled at a date and time, added to the channel's queue, or published now. Media from URLs, labels, post type and network settings. |
| Create Posts on Several Channels | Creates the same post on several channels at once. |
| Update Post | Changes the text, time, media, labels or settings of a post. |
| Delete Post | Deletes a post. |
| Attach Media to Post | Adds up to 10 images, videos or PDFs from public URLs, and lists any URL TryPost could not add. |
| Approve Post | Approves a post waiting for approval, at its requested time, a new time, or now. |
| Reject Post | Rejects a post waiting for approval; it goes back to draft. |
| Add Note to Post | Adds a note for the team to a post. |
| Create Idea | Adds an idea to the ideas board. |
| Update Idea | Changes the title, body, stage or labels of an idea. |
| Move Idea to Stage | Moves an idea to another stage. |
| Delete Idea | Deletes an idea. |
| Create Label | Creates a label. |
| Get Post Metrics | Gets the latest metrics of a published post (impressions, reactions, comments…). |
| Get Workspace Analytics | Gets the analytics of the workspace for a period, compared with the period before. |

## Searches

| Search | Finds |
| --- | --- |
| Find Post | A post matching a text, status or channel: posts without a date first, then the latest by date. |
| Find Idea | An idea whose title contains a text (looks at the 5 newest pages of ideas). |
| Find Social Account | A connected account by its name or username. |
| Find or Create Label | A label by name, created when it does not exist. |

## Connecting your account

The integration signs in with a TryPost API key and works with TryPost Cloud (`app.trypost.it`).

1. In TryPost, open **Settings > Integrations > API** and create an API key. Only a workspace admin can create one, and the workspace needs an active subscription.
2. In Zapier, add a TryPost connection and paste the key. The connection is named after your workspace.

An API key belongs to one workspace. To work with several workspaces, add one connection per workspace.

## Usage notes

- **Scheduling:** **At a date and time** uses the time zone of your Zapier account and is sent to TryPost as the same instant. **Add to the channel's queue** uses the posting times set for the channel in TryPost: the next free time, or the top of the queue.
- **Network settings:** when you pick a Pinterest, Discord, TikTok or YouTube channel, Create Post asks for the board, channel, privacy level or title. Anything else a network takes (polls, thread replies, a first comment, Google Business events) goes in **Network Settings (JSON)**; the [API reference](https://docs.trypost.it/api-reference/posts/create-post) lists every setting.
- **Errors:** when TryPost refuses a request, the Zap shows TryPost's own message, with each field for a validation error, for example `queue: This channel has no posting times.` A date Zapier cannot read, or a channel filter that is not a TryPost channel ID, is refused before anything is sent. If the API key is revoked, Zapier asks you to reconnect with a new one.
- **Rate limit:** TryPost accepts 60 requests a minute per workspace. Zapier waits and retries when it is reached.
- **Webhooks:** each instant trigger creates its own webhook in TryPost (you will see it under **Settings > Integrations > Webhooks**) and deletes it when the Zap is turned off. If TryPost pauses that webhook after repeated failed deliveries, turn the Zap off and on again.

## Development

Requires Node.js 22.

```bash
npm install
npm test                          # builds (tsc + tsc-alias) and runs every test against a mocked TryPost API
npx zapier-platform validate      # checks the app the way Zapier does
```

The tests call each trigger, action and search through Zapier's own app tester, with the TryPost API mocked by [nock](https://github.com/nock/nock). They check every request the app sends and every item it returns, the webhook signature check, and how TryPost errors reach the user.

To try the app against a local TryPost, point it at your install:

```bash
TRYPOST_API_URL=https://trypost.test/api npx zapier-platform invoke auth test
```

`TRYPOST_API_URL` is for development only; the published app always uses TryPost Cloud.

### Releasing

1. `npx zapier-platform login` with the TryPost developer account.
2. Bump `version` in `package.json` and run `npx zapier-platform push`.
3. Test the new version in a private Zap, then promote it with `npx zapier-platform promote <version>`.

## Resources

- [TryPost](https://trypost.it)
- [TryPost documentation](https://docs.trypost.it)
- [TryPost API reference](https://docs.trypost.it/api-reference/introduction)
- [Zapier Platform documentation](https://docs.zapier.com/platform)

## License

[MIT](LICENSE)
