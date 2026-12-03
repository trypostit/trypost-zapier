import { describe, expect, it } from 'vitest';

import { normalizePost } from '@/normalize.js';
import { restPost } from '@/test/fixtures/posts.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import { attachMedia, deletePost, updatePost } from '@/creates/postEdits.js';
import type { AttachMediaRequestBody, PostRequestBody } from '@/types/post.js';

describe('post edits', () => {
  it('update sends only the filled fields', async () => {
    const scope = api()
      .put('/posts/p2', (body: PostRequestBody) => {
        expect(body).toEqual({ content: 'New text', label_ids: ['l1'] });
        return true;
      })
      .reply(200, restPost);

    const result = await appTester(
      updatePost.operation.perform,
      bundleWith({ post_id: 'p2', content: 'New text', label_ids: ['l1'], media_urls: [], meta_json: '' }),
    );

    expect(scope.isDone()).toBe(true);
    expect(result).toEqual(normalizePost(restPost));
  });

  it('update reschedules in UTC', async () => {
    api()
      .put('/posts/p2', (body: PostRequestBody) => {
        expect(body).toEqual({ status: 'scheduled', scheduled_at: '2026-12-10T15:00:00.000Z' });
        return true;
      })
      .reply(200, restPost);

    await appTester(
      updatePost.operation.perform,
      bundleWith({ post_id: 'p2', status: 'scheduled', schedule_mode: 'date', scheduled_at: '2026-12-10T12:00:00-03:00' }),
    );
  });

  it('delete returns the id', async () => {
    api().delete('/posts/p2').reply(204);

    const result = await appTester(deletePost.operation.perform, bundleWith({ post_id: 'p2' }));

    expect(result).toEqual({ id: 'p2', deleted: true });
  });

  it('attach media sends the URLs as objects', async () => {
    api()
      .post('/posts/p2/media/from-url', (body: AttachMediaRequestBody) => {
        expect(body).toEqual({ urls: [{ url: 'https://cdn.example.com/a.png' }] });
        return true;
      })
      .reply(200, { post: restPost, attached_count: 1 });

    const result = await appTester(
      attachMedia.operation.perform,
      bundleWith({ post_id: 'p2', media_urls: ['https://cdn.example.com/a.png'] }),
    );

    expect(result).toEqual({ ...normalizePost(restPost), attached_count: 1 });
  });

  it('attach media refuses more than 10', async () => {
    const urls = Array.from({ length: 11 }, (_, index) => `https://cdn.example.com/${index}.png`);

    await expect(
      appTester(attachMedia.operation.perform, bundleWith({ post_id: 'p2', media_urls: urls })),
    ).rejects.toThrow(/at most 10/);
  });
});
