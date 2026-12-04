import { describe, expect, it } from 'vitest';

import { normalizeAccount, normalizeAwaitingApproval, normalizeIdea } from '@/normalize.js';
import { pendingPost, restAccount, restIdea } from '@/test/fixtures/api.js';
import { api, appTester, bundleWith, page } from '@/test/helpers.js';
import { newIdea, newSocialAccount, postAwaitingApproval } from '@/triggers/polling.js';

const pendingPage = (posts: typeof pendingPost[], current = 1, last = 1) =>
  api().get('/posts').query({ status: 'pending_approval', page: String(current) }).reply(200, page(posts, current, last));

describe('New Idea', () => {
  it('lists the newest ideas', async () => {
    api().get('/ideas').query({ page: '1' }).reply(200, page([restIdea]));

    expect(await appTester(newIdea.operation.perform, bundleWith({}))).toEqual([normalizeIdea(restIdea)]);
  });
});

describe('New Post Awaiting Approval', () => {
  it('keeps the post id, so actions can use it, and adds the request time', async () => {
    pendingPage([pendingPost]);

    const [post] = await appTester(postAwaitingApproval.operation.perform, bundleWith({}));

    expect(post).toEqual(normalizeAwaitingApproval(pendingPost));
    expect(post).toMatchObject({ id: 'p5', status: 'pending_approval', approval_requested_at: '2026-12-04T09:00:00.000Z' });
  });

  it('dedupes on the post and its request time, so a post sent again triggers again', () => {
    const primary = postAwaitingApproval.operation.outputFields.filter((field) => field.primary).map((field) => field.key);

    expect(primary).toEqual(['id', 'approval_requested_at']);
  });

  it('reads every page', async () => {
    pendingPage([pendingPost], 1, 2);
    pendingPage([{ ...pendingPost, id: 'p6', approval_requested_at: null }], 2, 2);

    const result = await appTester(postAwaitingApproval.operation.perform, bundleWith({}));

    expect(result.map((post) => [post.id, post.approval_requested_at])).toEqual([
      ['p5', '2026-12-04T09:00:00.000Z'],
      ['p6', null],
    ]);
  });

  it('returns nothing when no post waits', async () => {
    pendingPage([]);

    expect(await appTester(postAwaitingApproval.operation.perform, bundleWith({}))).toEqual([]);
  });
});

describe('New Social Account', () => {
  it('reads every page', async () => {
    api().get('/social-accounts').query({ page: '1' }).reply(200, page([restAccount], 1, 2));
    api().get('/social-accounts').query({ page: '2' }).reply(200, page([{ ...restAccount, id: 'a9' }], 2, 2));

    expect(await appTester(newSocialAccount.operation.perform, bundleWith({}))).toEqual([
      normalizeAccount(restAccount),
      normalizeAccount({ ...restAccount, id: 'a9' }),
    ]);
  });
});
