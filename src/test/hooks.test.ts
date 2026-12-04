import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { normalizePost } from '@/normalize.js';
import { CHANNEL_ID, restPost, webhookPost } from '@/test/fixtures/api.js';
import { api, appTester, bundleWith, page } from '@/test/helpers.js';
import { hookTriggers, postDeleted, postFailed, postHookTriggers, postPublished, postScheduled } from '@/triggers/hooks.js';
import type { JsonObject } from '@/types/api.js';
import type { ApiWebhook, WebhookDelivery, WebhookEvent, WebhookRequestBody } from '@/types/webhook.js';
import type { Workspace } from '@/types/workspace.js';

const SECRET = 's3cret';

const sign = (content: string): string => createHmac('sha256', SECRET).update(content).digest('hex');

const deliveryOf = <T>(type: WebhookDelivery<T>['type'], data: T): string => JSON.stringify({ id: 'evt1', type, data, created_at: '2026-12-10T15:00:05+00:00' });

const delivery = (content: string, signature: string | null, inputData: JsonObject = {}, secret: string | null = SECRET) =>
  bundleWith(inputData, {
    subscribeData: secret === null ? { id: 'wh1' } : { id: 'wh1', signing_secret: secret },
    rawRequest: { content, headers: signature === null ? {} : { 'Http-X-Webhook-Signature': signature } },
  });

const webhook = (event: WebhookEvent): ApiWebhook => ({ id: 'wh1', endpoint: 'https://hooks.zapier.com/abc', events: [event], status: 'active', signing_secret: SECRET });

const POST_EVENTS: WebhookEvent[] = ['post.created', 'post.scheduled', 'post.unscheduled', 'post.published', 'post.failed', 'post.deleted_on_network', 'post.restored'];

const HOOK_EVENTS: WebhookEvent[] = [...POST_EVENTS, 'post.deleted'];

const triggerKey = (event: WebhookEvent): string => event.replace('.', '_');

const published = postPublished.operation;

const publishedContent = deliveryOf('post.published', webhookPost);

describe('every instant trigger', () => {
  it('has one trigger per post event', () => {
    expect(Object.fromEntries(hookTriggers.map((trigger) => [trigger.key, trigger.operation.type]))).toEqual(
      Object.fromEntries(HOOK_EVENTS.map((event) => [triggerKey(event), 'hook'])),
    );
  });

  it.each(POST_EVENTS)('the %s trigger subscribes to its own event and accepts only it', async (event) => {
    const trigger = postHookTriggers.find((candidate) => candidate.key === triggerKey(event));

    if (trigger === undefined) {
      throw new Error(`No trigger for ${event}.`);
    }
    const other: WebhookEvent = event === 'post.failed' ? 'post.created' : 'post.failed';

    api()
      .post('/webhooks', { endpoint: 'https://hooks.zapier.com/abc', events: [event] } satisfies WebhookRequestBody)
      .reply(201, webhook(event));

    expect(await appTester(trigger.operation.performSubscribe, bundleWith({}, { targetUrl: 'https://hooks.zapier.com/abc' }))).toEqual(webhook(event));

    const own = deliveryOf(event, webhookPost);
    const foreign = deliveryOf(other, webhookPost);

    expect(await appTester(trigger.operation.perform, delivery(own, sign(own)))).toHaveLength(1);
    expect(await appTester(trigger.operation.perform, delivery(foreign, sign(foreign)))).toEqual([]);
  });
});

describe('unsubscribe', () => {
  it('deletes the webhook', async () => {
    api().delete('/webhooks/wh1').reply(204);

    expect(await appTester(published.performUnsubscribe, bundleWith({}, { subscribeData: { id: 'wh1' } }))).toEqual({ id: 'wh1' });
  });

  it('treats a webhook already gone as done', async () => {
    api().delete('/webhooks/wh1').reply(404, { message: 'Not found.' });

    expect(await appTester(published.performUnsubscribe, bundleWith({}, { subscribeData: { id: 'wh1' } }))).toEqual({ id: 'wh1' });
  });

  it('asks to reconnect when TryPost refuses the API key', async () => {
    api().delete('/webhooks/wh1').reply(401, { message: 'Unauthenticated.' });

    await expect(appTester(published.performUnsubscribe, bundleWith({}, { subscribeData: { id: 'wh1' } }))).rejects.toThrow(/refused the API key/);
  });

  it('reports any other failure', async () => {
    api().delete('/webhooks/wh1').reply(500, { message: 'Server Error' });

    await expect(appTester(published.performUnsubscribe, bundleWith({}, { subscribeData: { id: 'wh1' } }))).rejects.toThrow(/Server Error/);
  });
});

describe('a delivery', () => {
  it('returns the normalized post when the signature matches', async () => {
    expect(await appTester(published.perform, delivery(publishedContent, sign(publishedContent)))).toEqual([normalizePost(webhookPost)]);
  });

  it('verifies the raw bytes', async () => {
    const content = publishedContent.replace('Launch day &amp; more', 'R\\u00e9sum\\u00e9');

    const [post] = await appTester(published.perform, delivery(content, sign(content)));

    expect(post?.content).toBe('<p>Résumé</p><p>See you</p>');
  });

  it.each([
    ['a wrong signature', sign('other')],
    ['a signature of another length', 'abc'],
    ['no signature', null],
  ])('is dropped with %s', async (_case, signature) => {
    expect(await appTester(published.perform, delivery(publishedContent, signature))).toEqual([]);
  });

  it('is dropped when the subscription has no secret', async () => {
    expect(await appTester(published.perform, delivery(publishedContent, sign(publishedContent), {}, null))).toEqual([]);
  });

  it('is dropped when the signed body is not JSON', async () => {
    expect(await appTester(published.perform, delivery('not json', sign('not json')))).toEqual([]);
  });

  it("is dropped when it is TryPost's test ping", async () => {
    const content = deliveryOf('webhook.test', {});

    expect(await appTester(published.perform, delivery(content, sign(content)))).toEqual([]);
  });

  it('is dropped when it is from another channel than the one chosen', async () => {
    expect(await appTester(published.perform, delivery(publishedContent, sign(publishedContent), { social_account_id: 'other' }))).toEqual([]);
  });

  it('is kept when it is from the channel chosen', async () => {
    expect(await appTester(published.perform, delivery(publishedContent, sign(publishedContent), { social_account_id: 'a1' }))).toEqual([
      normalizePost(webhookPost),
    ]);
  });
});

describe('the test pull', () => {
  it("lists the latest posts of the trigger's status", async () => {
    api().get('/posts').query({ status: 'published' }).reply(200, page([restPost]));

    expect(await appTester(published.performList, bundleWith({}))).toEqual([normalizePost(restPost)]);
  });

  it('keeps to the channel chosen', async () => {
    api().get('/posts').query({ status: 'published', 'channels[]': CHANNEL_ID }).reply(200, page([restPost]));

    expect(await appTester(published.performList, bundleWith({ social_account_id: CHANNEL_ID }))).toEqual([normalizePost(restPost)]);
  });

  it('refuses a channel that is not a TryPost channel ID', async () => {
    await expect(appTester(published.performList, bundleWith({ social_account_id: '@acme' }))).rejects.toThrow(/@acme.. is not a TryPost channel ID/);
  });

  it.each(postHookTriggers.filter((trigger) => trigger !== postScheduled && trigger !== postPublished && trigger !== postFailed))(
    '$key pulls the latest posts of every status',
    async (trigger) => {
      api().get('/posts').reply(200, page([restPost]));

      expect(await appTester(trigger.operation.performList, bundleWith({ social_account_id: '' }))).toEqual([normalizePost(restPost)]);
    },
  );
});

describe('Post Deleted', () => {
  it('subscribes to post.deleted', async () => {
    api()
      .post('/webhooks', { endpoint: 'https://hooks.zapier.com/abc', events: ['post.deleted'] } satisfies WebhookRequestBody)
      .reply(201, webhook('post.deleted'));

    expect(await appTester(postDeleted.operation.performSubscribe, bundleWith({}, { targetUrl: 'https://hooks.zapier.com/abc' }))).toEqual(webhook('post.deleted'));
  });

  it('drops a delivery of another event', async () => {
    const content = deliveryOf('post.published', { id: 'p1', workspace_id: 'w1' });

    expect(await appTester(postDeleted.operation.perform, delivery(content, sign(content)))).toEqual([]);
  });

  it('returns the id and workspace of a delivery', async () => {
    const content = deliveryOf('post.deleted', { id: 'p1', workspace_id: 'w1' });

    expect(await appTester(postDeleted.operation.perform, delivery(content, sign(content)))).toEqual([{ id: 'p1', workspace_id: 'w1' }]);
  });

  it('pulls the latest posts with the real workspace id', async () => {
    api().get('/posts').reply(200, page([restPost]));
    api()
      .get('/workspace')
      .reply(200, { id: 'w9', name: 'Acme' } satisfies Workspace);

    expect(await appTester(postDeleted.operation.performList, bundleWith({}))).toEqual([{ id: 'p2', workspace_id: 'w9' }]);
  });
});
