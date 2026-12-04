import { describe, expect, it } from 'vitest';

import { attachMedia, deletePost, updatePost } from '@/creates/postEdits.js';
import { normalizePost } from '@/normalize.js';
import { restPost } from '@/test/fixtures/api.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import type { AttachMediaRequestBody, AttachMediaResponse, MediaFailure, PostRequestBody } from '@/types/post.js';

const failure: MediaFailure = { url: 'https://cdn.example.com/b.png', reason: 'download_failed', message: 'The file could not be downloaded.' };

const attachReply = (attachedCount: number, failures: MediaFailure[]): AttachMediaResponse => ({
  post: restPost,
  attached_count: attachedCount,
  failed_urls: failures.map((item) => item.url),
  failures,
});

describe('Update Post', () => {
  const { perform } = updatePost.operation;

  it('sends only the filled fields and returns the post', async () => {
    api()
      .put('/posts/p2', { content: 'New text', label_ids: ['l1'] } satisfies PostRequestBody)
      .reply(200, restPost);

    const result = await appTester(perform, bundleWith({ post_id: 'p2', content: 'New text', label_ids: ['l1'], media_urls: [], meta_json: '' }));

    expect(result).toEqual(normalizePost(restPost));
  });

  it('reschedules in UTC', async () => {
    api()
      .put('/posts/p2', { status: 'scheduled', scheduled_at: '2026-12-10T15:00:00.000Z' } satisfies PostRequestBody)
      .reply(200, restPost);

    await appTester(perform, bundleWith({ post_id: 'p2', status: 'scheduled', schedule_mode: 'date', scheduled_at: '2026-12-10T12:00:00-03:00' }));
  });

  it.each([
    [{ status: '', schedule_mode: 'queue', queue: 'top', scheduled_at: '2026-12-10T12:00:00Z' }, {}],
    [{ status: 'publishing' }, { status: 'publishing' }],
    [{ status: 'draft', schedule_mode: 'date', scheduled_at: '2026-12-10T12:00:00Z' }, { status: 'draft' }],
  ] as const)('sends no time or queue unless it schedules (%j)', async (input, body) => {
    api().put('/posts/p2', body satisfies PostRequestBody).reply(200, restPost);

    await appTester(perform, bundleWith({ post_id: 'p2', ...input }));
  });

  it('moves into the queue with its network settings', async () => {
    api()
      .put('/posts/p2', { status: 'scheduled', queue: 'next', meta: { link: 'https://x.com' } } satisfies PostRequestBody)
      .reply(200, restPost);

    await appTester(perform, bundleWith({ post_id: 'p2', status: 'scheduled', schedule_mode: 'queue', queue: 'next', meta_json: '{"link":"https://x.com"}' }));
  });
});

describe('Delete Post', () => {
  it('returns the id', async () => {
    api().delete('/posts/p2').reply(204);

    expect(await appTester(deletePost.operation.perform, bundleWith({ post_id: 'p2' }))).toEqual({ id: 'p2', deleted: true });
  });
});

describe('Attach Media to Post', () => {
  const { perform } = attachMedia.operation;

  it('sends the filled URLs as objects', async () => {
    api()
      .post('/posts/p2/media/from-url', { urls: [{ url: 'https://cdn.example.com/a.png' }] } satisfies AttachMediaRequestBody)
      .reply(200, attachReply(1, []));

    const result = await appTester(perform, bundleWith({ post_id: 'p2', media_urls: ['', 'https://cdn.example.com/a.png'] }));

    expect(result).toEqual({ ...normalizePost(restPost), attached_count: 1, failed_urls: [], failures: [] });
  });

  it('lists the URLs it could not add', async () => {
    api().post('/posts/p2/media/from-url').reply(200, attachReply(1, [failure]));

    const result = await appTester(perform, bundleWith({ post_id: 'p2', media_urls: ['https://cdn.example.com/a.png', failure.url] }));

    expect(result).toMatchObject({ attached_count: 1, failed_urls: [failure.url], failures: [failure] });
  });

  it('fails when no URL could be added', async () => {
    api().post('/posts/p2/media/from-url').reply(200, attachReply(0, [failure]));

    await expect(appTester(perform, bundleWith({ post_id: 'p2', media_urls: [failure.url] }))).rejects.toThrow(
      /https:\/\/cdn\.example\.com\/b\.png: The file could not be downloaded\./,
    );
  });

  it('refuses an empty list', async () => {
    await expect(appTester(perform, bundleWith({ post_id: 'p2', media_urls: [''] }))).rejects.toThrow(/at least one media URL/);
  });

  it('accepts exactly 10', async () => {
    const urls = Array.from({ length: 10 }, (_, index) => `https://cdn.example.com/${index}.png`);

    api()
      .post('/posts/p2/media/from-url', { urls: urls.map((url) => ({ url })) } satisfies AttachMediaRequestBody)
      .reply(200, attachReply(10, []));

    await appTester(perform, bundleWith({ post_id: 'p2', media_urls: urls }));
  });

  it('refuses more than 10', async () => {
    const urls = Array.from({ length: 11 }, (_, index) => `https://cdn.example.com/${index}.png`);

    await expect(appTester(perform, bundleWith({ post_id: 'p2', media_urls: urls }))).rejects.toThrow(/at most 10/);
  });
});
