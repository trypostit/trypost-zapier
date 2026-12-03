import { describe, expect, it } from 'vitest';

import { scheduleFields } from '@/creates/post.js';
import { normalizePost } from '@/normalize.js';
import { restPost } from '@/test/fixtures/posts.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import { createPost } from '@/creates/post.js';
import type { PostInput, PostRequestBody } from '@/types/post.js';

const perform = () => createPost.operation.perform;

describe('Create Post', () => {
  it('creates a draft with only the channel and text', async () => {
    const scope = api()
      .post('/posts', (body: PostRequestBody) => {
        expect(body).toEqual({ social_account_id: 'a2', content: 'Hello', status: 'draft' });
        return true;
      })
      .reply(201, restPost);

    await appTester(perform(), bundleWith({ social_account_id: 'a2', content: 'Hello', status: 'draft' }));

    expect(scope.isDone()).toBe(true);
  });

  it('schedules at a time in UTC', async () => {
    api()
      .post('/posts', (body: PostRequestBody) => {
        expect(body.scheduled_at).toBe('2026-12-10T15:00:00.000Z');
        expect(body).not.toHaveProperty('queue');
        expect(body).not.toHaveProperty('schedule_mode');
        return true;
      })
      .reply(201, restPost);

    await appTester(
      perform(),
      bundleWith({
        social_account_id: 'a2',
        content: 'Hello',
        status: 'scheduled',
        schedule_mode: 'date',
        scheduled_at: '2026-12-10T12:00:00-03:00',
      }),
    );
  });

  it('adds to the queue', async () => {
    api()
      .post('/posts', (body: PostRequestBody) => {
        expect(body.queue).toBe('top');
        expect(body).not.toHaveProperty('scheduled_at');
        return true;
      })
      .reply(201, restPost);

    await appTester(
      perform(),
      bundleWith({ social_account_id: 'a2', status: 'scheduled', schedule_mode: 'queue', queue: 'top', scheduled_at: '2026-12-10T12:00:00Z' }),
    );
  });

  it('sends media URLs and labels', async () => {
    api()
      .post('/posts', (body: PostRequestBody) => {
        expect(body.media).toEqual([{ url: 'https://cdn.example.com/a.png' }, { url: 'https://cdn.example.com/b.mp4' }]);
        expect(body.label_ids).toEqual(['l1']);
        return true;
      })
      .reply(201, restPost);

    await appTester(
      perform(),
      bundleWith({
        social_account_id: 'a2',
        media_urls: ['https://cdn.example.com/a.png', 'https://cdn.example.com/b.mp4'],
        label_ids: ['l1'],
      }),
    );
  });

  it('sends the Pinterest board in meta', async () => {
    api()
      .post('/posts', (body: PostRequestBody) => {
        expect(body.meta).toEqual({ link: 'https://x.com', board_id: 'b1' });
        return true;
      })
      .reply(201, restPost);

    await appTester(
      perform(),
      bundleWith({ social_account_id: 'a1', board_id: 'b1', meta_json: '{"link":"https://x.com"}' }),
    );
  });

  it('returns the normalized post', async () => {
    api().post('/posts').reply(201, restPost);

    const result = await appTester(perform(), bundleWith({ social_account_id: 'a2', content: 'Hello' }));

    expect(result).toEqual(normalizePost(restPost));
  });

  it('shows the field errors of a 422', async () => {
    api()
      .post('/posts')
      .reply(422, { message: 'The given data was invalid.', errors: { queue: ['This channel has no posting times.'] } });

    await expect(
      appTester(perform(), bundleWith({ social_account_id: 'a2', status: 'scheduled', schedule_mode: 'queue', queue: 'next' })),
    ).rejects.toThrow(/queue: This channel has no posting times\./);
  });

  it('skips empty entries of list fields', async () => {
    api()
      .post('/posts', (body: PostRequestBody) => {
        expect(body).toEqual({ social_account_id: 'a2', label_ids: ['l1'] });
        return true;
      })
      .reply(201, restPost);

    await appTester(perform(), bundleWith({ social_account_id: 'a2', media_urls: [''], label_ids: ['', 'l1'] }));
  });

  it('the field list adds the schedule fields only when scheduling', async () => {
    const keysFor = async (input: PostInput): Promise<string[]> =>
      (await appTester(scheduleFields, bundleWith(input))).map((field) => field.key);

    expect(await keysFor({ status: 'draft' })).toEqual([]);

    const atTime = await keysFor({ status: 'scheduled' });
    const inQueue = await keysFor({ status: 'scheduled', schedule_mode: 'queue' });

    expect(atTime).toEqual(['schedule_mode', 'scheduled_at']);
    expect(inQueue).toEqual(['schedule_mode', 'queue']);
  });
});
