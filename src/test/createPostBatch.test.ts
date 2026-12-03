import { describe, expect, it } from 'vitest';

import { normalizePost } from '@/normalize.js';
import { restPost } from '@/test/fixtures/posts.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import { createPostsBatch } from '@/creates/postBatch.js';
import type { PostBatchRequestBody } from '@/types/post.js';

const perform = () => createPostsBatch.operation.perform;

describe('Create Posts on Several Channels', () => {
  it('sends one destination per channel with the shared meta', async () => {
    const scope = api()
      .post('/posts/batch', (body: PostBatchRequestBody) => {
        expect(body).toEqual({
          status: 'scheduled',
          content: 'Hello',
          queue: 'next',
          destinations: [
            { social_account_id: 'a1', meta: { link: 'https://x.com' } },
            { social_account_id: 'a2', meta: { link: 'https://x.com' } },
          ],
        });
        return true;
      })
      .reply(201, { posts: [restPost] });

    await appTester(
      perform(),
      bundleWith({
        social_account_ids: ['a1', 'a2'],
        content: 'Hello',
        status: 'scheduled',
        schedule_mode: 'queue',
        queue: 'next',
        meta_json: '{"link":"https://x.com"}',
      }),
    );

    expect(scope.isDone()).toBe(true);
  });

  it('sends destinations without meta when none is set', async () => {
    api()
      .post('/posts/batch', (body: PostBatchRequestBody) => {
        expect(body.destinations).toEqual([{ social_account_id: 'a1' }]);
        return true;
      })
      .reply(201, { posts: [restPost] });

    await appTester(perform(), bundleWith({ social_account_ids: ['a1'], content: 'Hello', status: 'draft' }));
  });

  it('returns every created post normalized', async () => {
    api()
      .post('/posts/batch')
      .reply(201, { posts: [restPost, { ...restPost, id: 'p3' }] });

    const result = await appTester(perform(), bundleWith({ social_account_ids: ['a1', 'a2'], status: 'draft' }));

    expect(result).toEqual({
      posts: [normalizePost(restPost), normalizePost({ ...restPost, id: 'p3' })],
      post_ids: 'p2, p3',
    });
  });
});
