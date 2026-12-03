import { describe, expect, it } from 'vitest';

import { normalizePost } from '@/normalize.js';
import { restPost } from '@/test/fixtures/posts.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import { addNote, approvePost, rejectPost } from '@/creates/approvals.js';
import type { ApprovePostRequestBody } from '@/types/post.js';

describe('approvals and notes', () => {
  it('approve without options sends an empty body', async () => {
    api()
      .post('/posts/p2/approve', (body: ApprovePostRequestBody) => {
        expect(body).toEqual({});
        return true;
      })
      .reply(200, restPost);

    const result = await appTester(approvePost.operation.perform, bundleWith({ post_id: 'p2' }));

    expect(result).toEqual(normalizePost(restPost));
  });

  it('approve converts the new time to UTC', async () => {
    api()
      .post('/posts/p2/approve', (body: ApprovePostRequestBody) => {
        expect(body).toEqual({ scheduled_at: '2026-12-10T15:00:00.000Z' });
        return true;
      })
      .reply(200, restPost);

    await appTester(
      approvePost.operation.perform,
      bundleWith({ post_id: 'p2', publish_now: false, scheduled_at: '2026-12-10T12:00:00-03:00' }),
    );
  });

  it('approve can publish now', async () => {
    api()
      .post('/posts/p2/approve', (body: ApprovePostRequestBody) => {
        expect(body).toEqual({ publish_now: true });
        return true;
      })
      .reply(200, restPost);

    await appTester(approvePost.operation.perform, bundleWith({ post_id: 'p2', publish_now: true }));
  });

  it('approve refuses publish now with a time', async () => {
    await expect(
      appTester(
        approvePost.operation.perform,
        bundleWith({ post_id: 'p2', publish_now: true, scheduled_at: '2026-12-10T15:00:00Z' }),
      ),
    ).rejects.toThrow(/Choose publish now or a new time, not both\./);
  });

  it('reject posts to the reject route', async () => {
    const scope = api().post('/posts/p2/reject').reply(200, { ...restPost, status: 'draft' });

    const result = await appTester(rejectPost.operation.perform, bundleWith({ post_id: 'p2' }));

    expect(scope.isDone()).toBe(true);
    expect(result.status).toBe('draft');
  });

  it('add note sends the body', async () => {
    api()
      .post('/posts/p2/notes', { body: 'Looks good' })
      .reply(201, { id: 'n1', body: 'Looks good', created_at: '2026-12-03 10:00:00', author: { id: 'u1', name: 'Jane' } });

    const result = await appTester(addNote.operation.perform, bundleWith({ post_id: 'p2', body: 'Looks good' }));

    expect(result).toEqual({ id: 'n1', post_id: 'p2', body: 'Looks good', author_name: 'Jane', created_at: '2026-12-03T10:00:00.000Z' });
  });
});
