import { describe, expect, it } from 'vitest';

import { normalizeAccount, normalizeIdea } from '@/normalize.js';
import { restAccount, restIdea, restPost } from '@/test/fixtures/posts.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import { newIdea, newSocialAccount, postAwaitingApproval } from '@/triggers/polling.js';

const page = (data: unknown[], current = 1, last = 1) => ({ data, links: {}, meta: { current_page: current, last_page: last } });

const pending = { ...restPost, id: 'p5', status: 'pending_approval', approval_requested_at: '2026-12-04 09:00:00' };

describe('polling triggers', () => {
  it('new_idea lists the newest ideas', async () => {
    api().get('/ideas').query({ page: '1' }).reply(200, page([restIdea]));

    const result = await appTester(newIdea.operation.perform, bundleWith({}));

    expect(result).toEqual([normalizeIdea(restIdea)]);
  });

  it('post_awaiting_approval asks for pending approval posts', async () => {
    api().get('/posts').query({ status: 'pending_approval', page: '1' }).reply(200, page([pending]));

    const [post] = await appTester(postAwaitingApproval.operation.perform, bundleWith({}));

    expect(post).toMatchObject({ post_id: 'p5', status: 'pending_approval', approval_requested_at: '2026-12-04T09:00:00.000Z' });
  });

  it('post_awaiting_approval ids combine the post and the request time', async () => {
    api().get('/posts').query({ status: 'pending_approval', page: '1' }).reply(200, page([pending]));

    const result = await appTester(postAwaitingApproval.operation.perform, bundleWith({}));

    expect(result.map((post) => post.id)).toEqual(['p5:2026-12-04T09:00:00.000Z']);
  });

  it('post_awaiting_approval reads every page', async () => {
    api().get('/posts').query({ status: 'pending_approval', page: '1' }).reply(200, page([pending], 1, 2));
    api()
      .get('/posts')
      .query({ status: 'pending_approval', page: '2' })
      .reply(200, page([{ ...pending, id: 'p6' }], 2, 2));

    const result = await appTester(postAwaitingApproval.operation.perform, bundleWith({}));

    expect(result.map((post) => post.post_id)).toEqual(['p5', 'p6']);
  });

  it('post_awaiting_approval returns nothing when no post waits', async () => {
    api().get('/posts').query({ status: 'pending_approval', page: '1' }).reply(200, page([]));

    expect(await appTester(postAwaitingApproval.operation.perform, bundleWith({}))).toEqual([]);
  });

  it('new_social_account reads every page', async () => {
    api().get('/social-accounts').query({ page: '1' }).reply(200, page([restAccount], 1, 2));
    api().get('/social-accounts').query({ page: '2' }).reply(200, page([{ ...restAccount, id: 'a9' }], 2, 2));

    const result = await appTester(newSocialAccount.operation.perform, bundleWith({}));

    expect(result).toEqual([normalizeAccount(restAccount), normalizeAccount({ ...restAccount, id: 'a9' })]);
  });
});
