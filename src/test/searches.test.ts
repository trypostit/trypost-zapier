import { describe, expect, it } from 'vitest';

import { normalizeAccount, normalizeIdea, normalizeLabel, normalizePost } from '@/normalize.js';
import { restAccount, restIdea, restLabel, restPost } from '@/test/fixtures/posts.js';
import { App, api, appTester, bundleWith } from '@/test/helpers.js';

const page = (data: unknown[], current = 1, last = 1) => ({ data, links: {}, meta: { current_page: current, last_page: last } });

describe('searches', () => {
  it('find post sends the filters', async () => {
    api()
      .get('/posts')
      .query({ search: 'launch', status: 'scheduled', 'channels[]': 'a2' })
      .reply(200, page([restPost, { ...restPost, id: 'p3' }]));

    const result = await appTester(
      App.searches.find_post.operation.perform,
      bundleWith({ search: 'launch', status: 'scheduled', social_account_id: 'a2' }),
    );

    expect(result).toEqual([normalizePost(restPost)]);
  });

  it('find post returns nothing when no post matches', async () => {
    api().get('/posts').query({ search: 'none' }).reply(200, page([]));

    expect(await appTester(App.searches.find_post.operation.perform, bundleWith({ search: 'none' }))).toEqual([]);
  });

  it('find idea matches ignoring case', async () => {
    api().get('/ideas').query({ page: '1' }).reply(200, page([restIdea]));

    const result = await appTester(App.searches.find_idea.operation.perform, bundleWith({ title: 'HOLIDAY' }));

    expect(result).toEqual([normalizeIdea(restIdea)]);
  });

  it('find idea stops after five pages', async () => {
    for (let number = 1; number <= 5; number += 1) {
      api().get('/ideas').query({ page: String(number) }).reply(200, page([{ ...restIdea, title: 'Other' }], number, 9));
    }

    expect(await appTester(App.searches.find_idea.operation.perform, bundleWith({ title: 'Holiday' }))).toEqual([]);
  });

  it('find social account matches @username', async () => {
    api().get('/social-accounts').query({ page: '1' }).reply(200, page([restAccount]));

    const result = await appTester(App.searches.find_social_account.operation.perform, bundleWith({ name: '@ACME' }));

    expect(result).toEqual([normalizeAccount(restAccount)]);
  });

  it('find label matches ignoring case', async () => {
    api().get('/labels').query({ page: '1' }).reply(200, page([restLabel]));

    const result = await appTester(App.searches.find_label.operation.perform, bundleWith({ name: 'launch' }));

    expect(result).toEqual([normalizeLabel(restLabel)]);
  });

  it('find label returns [] when missing', async () => {
    api().get('/labels').query({ page: '1' }).reply(200, page([restLabel]));

    expect(await appTester(App.searches.find_label.operation.perform, bundleWith({ name: 'Blog' }))).toEqual([]);
  });

  it('find label is paired with create label', () => {
    expect(App.searchOrCreates?.find_label).toMatchObject({ search: 'find_label', create: 'create_label' });
  });
});
