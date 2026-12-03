import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { normalizePost } from '@/normalize.js';
import { webhookPost } from '@/test/fixtures/posts.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import { hookTriggers, postDeleted, postPublished, postUnscheduled } from '@/triggers/hooks.js';

const SECRET = 's3cret';
const sign = (content: string) => createHmac('sha256', SECRET).update(content).digest('hex');

const delivery = (content: string, signature: string | null, inputData: Record<string, unknown> = {}) =>
  bundleWith(inputData, {
    subscribeData: { id: 'wh1', signing_secret: SECRET },
    cleanedRequest: JSON.parse(content),
    rawRequest: {
      content,
      headers: signature === null ? {} : { 'Http-X-Webhook-Signature': signature },
    },
  });

const publishedContent = JSON.stringify({
  id: 'evt1',
  type: 'post.published',
  data: webhookPost,
  created_at: '2026-12-10T15:00:05+00:00',
});

const published = () => postPublished.operation;

const listPage = (data: unknown[]) => ({ data, links: {}, meta: { current_page: 1, last_page: 1 } });

describe('instant triggers', () => {
  it('subscribe creates a webhook for the one event', async () => {
    api()
      .post('/webhooks', { endpoint: 'https://hooks.zapier.com/abc', events: ['post.published'] })
      .reply(201, { id: 'wh1', signing_secret: SECRET });

    const result = await appTester(published().performSubscribe, bundleWith({}, { targetUrl: 'https://hooks.zapier.com/abc' }));

    expect(result).toMatchObject({ id: 'wh1', signing_secret: SECRET });
  });

  it('unsubscribe deletes the webhook', async () => {
    const scope = api().delete('/webhooks/wh1').reply(204);

    await appTester(published().performUnsubscribe, bundleWith({}, { subscribeData: { id: 'wh1' } }));

    expect(scope.isDone()).toBe(true);
  });

  it('unsubscribe treats 404 as done', async () => {
    api().delete('/webhooks/wh1').reply(404, { message: 'Not found.' });

    await expect(
      appTester(published().performUnsubscribe, bundleWith({}, { subscribeData: { id: 'wh1' } })),
    ).resolves.toBeDefined();
  });

  it('perform returns the normalized post when the signature matches', async () => {
    const result = await appTester(published().perform, delivery(publishedContent, sign(publishedContent)));

    expect(result).toEqual([normalizePost(webhookPost)]);
  });

  it('perform drops a delivery with a wrong signature', async () => {
    expect(await appTester(published().perform, delivery(publishedContent, sign('other')))).toEqual([]);
  });

  it('perform drops a delivery without a signature', async () => {
    expect(await appTester(published().perform, delivery(publishedContent, null))).toEqual([]);
  });

  it('perform verifies the raw bytes', async () => {
    const content =
      '{"id":"evt2","type":"post.published","data":{"id":"p9","content":"R\\u00e9sum\\u00e9 https:\\/\\/x.com","labels":[]},"created_at":"2026-12-10T15:00:05+00:00"}';

    const result = await appTester(published().perform, delivery(content, sign(content)));

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 'p9', content: 'Résumé https://x.com' });
  });

  it("perform drops TryPost's test ping", async () => {
    const content = JSON.stringify({ type: 'webhook.test', data: {}, created_at: '2026-12-10T15:00:05+00:00' });

    expect(await appTester(published().perform, delivery(content, sign(content)))).toEqual([]);
  });

  it('perform drops a post from another channel when a channel is chosen', async () => {
    const result = await appTester(
      published().perform,
      delivery(publishedContent, sign(publishedContent), { social_account_id: 'other' }),
    );

    expect(result).toEqual([]);
  });

  it('perform keeps a post from the chosen channel', async () => {
    const result = await appTester(
      published().perform,
      delivery(publishedContent, sign(publishedContent), { social_account_id: 'a1' }),
    );

    expect(result).toHaveLength(1);
  });

  it('performList lists published posts', async () => {
    api().get('/posts').query({ status: 'published' }).reply(200, listPage([webhookPost]));

    const result = await appTester(published().performList, bundleWith({}));

    expect(result).toEqual([normalizePost(webhookPost)]);
  });

  it('post_unscheduled performList lists the latest posts', async () => {
    api().get('/posts').reply(200, listPage([webhookPost]));

    const result = await appTester(postUnscheduled.operation.performList, bundleWith({}));

    expect(result).toHaveLength(1);
  });

  it('post_deleted returns id and workspace_id', async () => {
    const content = JSON.stringify({ id: 'evt3', type: 'post.deleted', data: { id: 'p1', workspace_id: 'w1' } });

    const result = await appTester(postDeleted.operation.perform, delivery(content, sign(content)));

    expect(result).toEqual([{ id: 'p1', workspace_id: 'w1' }]);
    expect(postDeleted.operation.sample).toEqual({ id: expect.any(String), workspace_id: expect.any(String) });
  });

  it('every post event has its trigger', () => {
    expect(hookTriggers.map((trigger) => trigger.key).sort()).toEqual(
      [
        'post_created',
        'post_scheduled',
        'post_unscheduled',
        'post_published',
        'post_failed',
        'post_deleted',
        'post_deleted_on_network',
        'post_restored',
      ].sort(),
    );
    expect(hookTriggers.every((trigger) => trigger.operation.type === 'hook')).toBe(true);
  });
});
