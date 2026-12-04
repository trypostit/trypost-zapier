import { describe, expect, it } from 'vitest';

import { addNote, approvePost, rejectPost } from '@/creates/approvals.js';
import { normalizeNote, normalizePost } from '@/normalize.js';
import { restNote, restPost } from '@/test/fixtures/api.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import type { NoteRequestBody } from '@/types/note.js';
import type { ApprovePostRequestBody } from '@/types/post.js';

const approve = (body: ApprovePostRequestBody) => api().post('/posts/p2/approve', body).reply(200, restPost);

describe('Approve Post', () => {
  const { perform } = approvePost.operation;

  it('keeps the requested time without options', async () => {
    approve({});

    expect(await appTester(perform, bundleWith({ post_id: 'p2' }))).toEqual(normalizePost(restPost));
  });

  it.each([false, 'false'])('converts a new time to UTC when publish now is %j', async (publishNow) => {
    approve({ scheduled_at: '2026-12-10T15:00:00.000Z' });

    await appTester(perform, bundleWith({ post_id: 'p2', publish_now: publishNow, scheduled_at: '2026-12-10T12:00:00-03:00' }));
  });

  it('refuses a new time it cannot read', async () => {
    await expect(appTester(perform, bundleWith({ post_id: 'p2', scheduled_at: 'after lunch' }))).rejects.toThrow(/after lunch.. is not a date and time/);
  });

  it.each([true, 'true', 'True', 'yes', '1'])('publishes now for %s', async (publishNow) => {
    approve({ publish_now: true });

    await appTester(perform, bundleWith({ post_id: 'p2', publish_now: publishNow }));
  });

  it('refuses publish now with a time', async () => {
    await expect(appTester(perform, bundleWith({ post_id: 'p2', publish_now: 'true', scheduled_at: '2026-12-10T15:00:00Z' }))).rejects.toThrow(
      /Choose publish now or a new time, not both\./,
    );
  });
});

describe('Reject Post', () => {
  it('posts to the reject route', async () => {
    api().post('/posts/p2/reject').reply(200, { ...restPost, status: 'draft' });

    expect(await appTester(rejectPost.operation.perform, bundleWith({ post_id: 'p2' }))).toEqual(normalizePost({ ...restPost, status: 'draft' }));
  });
});

describe('Add Note to Post', () => {
  it('sends the body and returns the note', async () => {
    api()
      .post('/posts/p2/notes', { body: 'Looks good' } satisfies NoteRequestBody)
      .reply(201, restNote);

    const result = await appTester(addNote.operation.perform, bundleWith({ post_id: 'p2', body: 'Looks good' }));

    expect(result).toEqual(normalizeNote(restNote));
    expect(result).toEqual({ id: 'n1', post_id: 'p2', body: 'Looks good', author_name: 'Jane Cooper', created_at: '2026-12-03T10:00:00.000Z' });
  });
});
