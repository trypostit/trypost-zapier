import { describe, expect, it } from 'vitest';

import { createPost } from '@/creates/post.js';
import { scheduleFields } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { restPost } from '@/test/fixtures/api.js';
import { api, appErrorOf, appTester, bundleWith } from '@/test/helpers.js';
import type { PostInput, PostRequestBody } from '@/types/post.js';
import type { BodyMatcher } from '@/types/test.js';

const { perform } = createPost.operation;

const expectBody = (body: BodyMatcher) => api().post('/posts', body).reply(201, restPost);

describe('Create Post', () => {
  it('creates a draft with only the channel and text', async () => {
    expectBody({ social_account_id: 'a2', content: 'Hello', status: 'draft' } satisfies PostRequestBody);

    await appTester(perform, bundleWith({ social_account_id: 'a2', content: 'Hello', status: 'draft' }));
  });

  it('schedules at a time in UTC', async () => {
    expectBody({ social_account_id: 'a2', status: 'scheduled', scheduled_at: '2026-12-10T15:00:00.000Z' } satisfies PostRequestBody);

    await appTester(
      perform,
      bundleWith({ social_account_id: 'a2', status: 'scheduled', schedule_mode: 'date', queue: 'top', scheduled_at: '2026-12-10T12:00:00-03:00' }),
    );
  });

  it('schedules at a time when no mode was picked', async () => {
    expectBody({ social_account_id: 'a2', status: 'scheduled', scheduled_at: '2026-12-10T15:00:00.000Z' } satisfies PostRequestBody);

    await appTester(perform, bundleWith({ social_account_id: 'a2', status: 'scheduled', schedule_mode: '', scheduled_at: '2026-12-10T15:00:00Z' }));
  });

  it('adds to the queue without a left-over time', async () => {
    expectBody({ social_account_id: 'a2', status: 'scheduled', queue: 'top' } satisfies PostRequestBody);

    await appTester(
      perform,
      bundleWith({ social_account_id: 'a2', status: 'scheduled', schedule_mode: 'queue', queue: 'top', scheduled_at: '2026-12-10T12:00:00Z' }),
    );
  });

  it('publishes now with the post type, without a left-over time', async () => {
    expectBody({ social_account_id: 'a2', content: 'Hello', status: 'publishing', content_type: 'x_post' } satisfies PostRequestBody);

    await appTester(
      perform,
      bundleWith({ social_account_id: 'a2', content: 'Hello', status: 'publishing', content_type: 'x_post', schedule_mode: 'date', scheduled_at: '2020-01-01T00:00:00Z' }),
    );
  });

  it('saves a draft without a left-over time or queue', async () => {
    expectBody({ social_account_id: 'a2', status: 'draft' } satisfies PostRequestBody);

    await appTester(perform, bundleWith({ social_account_id: 'a2', status: 'draft', schedule_mode: 'queue', queue: 'next', scheduled_at: '2026-12-10T12:00:00Z' }));
  });

  it('leaves an empty time out, so TryPost names the missing field', async () => {
    expectBody({ social_account_id: 'a2', status: 'scheduled' } satisfies PostRequestBody);

    await appTester(perform, bundleWith({ social_account_id: 'a2', status: 'scheduled', schedule_mode: 'date', scheduled_at: '' }));
  });

  it('refuses a time it cannot read', async () => {
    const error = await appErrorOf(appTester(perform, bundleWith({ social_account_id: 'a2', status: 'scheduled', scheduled_at: 'next tuesday-ish' })));

    expect(error).toMatchObject({ name: 'AppError', body: { code: 'InvalidData', message: expect.stringContaining('"next tuesday-ish" is not a date and time') } });
  });

  it('sends media URLs, labels and network settings', async () => {
    expectBody({
      social_account_id: 'a1',
      label_ids: ['l1'],
      media: [{ url: 'https://cdn.example.com/a.png' }, { url: 'https://cdn.example.com/b.mp4' }],
      meta: { link: 'https://x.com', board_id: 'b1' },
    } satisfies PostRequestBody);

    await appTester(
      perform,
      bundleWith({
        social_account_id: 'a1',
        media_urls: ['https://cdn.example.com/a.png', '', 'https://cdn.example.com/b.mp4'],
        label_ids: ['', 'l1'],
        board_id: 'b1',
        meta_json: '{"link":"https://x.com"}',
      }),
    );
  });

  it('skips list fields with only empty entries', async () => {
    expectBody({ social_account_id: 'a2' } satisfies PostRequestBody);

    await appTester(perform, bundleWith({ social_account_id: 'a2', media_urls: [''], label_ids: [''] }));
  });

  it('returns the normalized post', async () => {
    api().post('/posts').reply(201, restPost);

    expect(await appTester(perform, bundleWith({ social_account_id: 'a2', content: 'Hello' }))).toEqual(normalizePost(restPost));
  });

  it('shows the field errors of a 422', async () => {
    api()
      .post('/posts')
      .reply(422, { message: 'The given data was invalid.', errors: { queue: ['This channel has no posting times.'] } });

    await expect(
      appTester(perform, bundleWith({ social_account_id: 'a2', status: 'scheduled', schedule_mode: 'queue', queue: 'next' })),
    ).rejects.toThrow(/queue: This channel has no posting times\./);
  });

  it('adds the schedule fields only when scheduling', async () => {
    const keysFor = async (input: PostInput): Promise<string[]> => (await appTester(scheduleFields, bundleWith(input))).map((field) => field.key);

    expect(await keysFor({ status: 'draft' })).toEqual([]);
    expect(await keysFor({ status: 'scheduled' })).toEqual(['schedule_mode', 'scheduled_at']);
    expect(await keysFor({ status: 'scheduled', schedule_mode: 'queue' })).toEqual(['schedule_mode', 'queue']);
  });
});
