import { describe, expect, it } from 'vitest';

import { createPostsBatch } from '@/creates/postBatch.js';
import { normalizePost } from '@/normalize.js';
import { restPost } from '@/test/fixtures/api.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import type { PostBatchRequestBody } from '@/types/post.js';
import type { BodyMatcher } from '@/types/test.js';

const { perform } = createPostsBatch.operation;

const expectBody = (body: BodyMatcher) => api().post('/posts/batch', body).reply(201, { posts: [restPost] });

describe('Create Posts on Several Channels', () => {
  it('sends one destination per channel with the shared meta', async () => {
    expectBody({
      content: 'Hello',
      status: 'scheduled',
      queue: 'next',
      destinations: [
        { social_account_id: 'a1', meta: { link: 'https://x.com' } },
        { social_account_id: 'a2', meta: { link: 'https://x.com' } },
      ],
    } satisfies PostBatchRequestBody);

    await appTester(
      perform,
      bundleWith({ social_account_ids: ['a1', '', 'a2'], content: 'Hello', status: 'scheduled', schedule_mode: 'queue', queue: 'next', meta_json: '{"link":"https://x.com"}' }),
    );
  });

  it('schedules every channel at a time in UTC, without meta when none is set', async () => {
    expectBody({ status: 'scheduled', scheduled_at: '2026-12-10T15:00:00.000Z', destinations: [{ social_account_id: 'a1' }] } satisfies PostBatchRequestBody);

    await appTester(perform, bundleWith({ social_account_ids: ['a1'], status: 'scheduled', schedule_mode: 'date', scheduled_at: '2026-12-10T12:00:00-03:00' }));
  });

  it.each<string[]>([[], ['']])('refuses no channels before calling TryPost (%j)', async (...channels) => {
    await expect(appTester(perform, bundleWith({ social_account_ids: channels, content: 'Hello' }))).rejects.toThrow(/Pick at least one channel/);
  });

  it('returns every created post normalized', async () => {
    api()
      .post('/posts/batch')
      .reply(201, { posts: [restPost, { ...restPost, id: 'p3' }] });

    expect(await appTester(perform, bundleWith({ social_account_ids: ['a1', 'a2'], status: 'draft' }))).toEqual({
      posts: [normalizePost(restPost), normalizePost({ ...restPost, id: 'p3' })],
      post_ids: 'p2, p3',
    });
  });

  it("shows a destination's field errors", async () => {
    api()
      .post('/posts/batch')
      .reply(422, { message: 'The board is required.', errors: { 'destinations.0.meta.board_id': ['The board is required.'] } });

    await expect(appTester(perform, bundleWith({ social_account_ids: ['a1'], status: 'draft' }))).rejects.toThrow(
      /destinations\.0\.meta\.board_id: The board is required\./,
    );
  });
});
