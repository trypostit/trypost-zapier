import { describe, expect, it } from 'vitest';

import { normalizeAccount, normalizeIdea, normalizeLabel, normalizePost } from '@/normalize.js';
import { findIdea, findLabel, findPost, findSocialAccount } from '@/searches/index.js';
import { CHANNEL_ID, restAccount, restIdea, restLabel, restPost } from '@/test/fixtures/api.js';
import { App, api, appTester, bundleWith, mockPage, page } from '@/test/helpers.js';

const otherIdea = { ...restIdea, id: 'i2', title: 'Other' };

describe('Find Post', () => {
  const { perform } = findPost.operation;

  it('sends the filters and returns the first post', async () => {
    api()
      .get('/posts')
      .query({ search: 'launch', status: 'scheduled', 'channels[]': CHANNEL_ID })
      .reply(200, page([restPost, { ...restPost, id: 'p3' }]));

    expect(await appTester(perform, bundleWith({ search: 'launch', status: 'scheduled', social_account_id: CHANNEL_ID }))).toEqual([normalizePost(restPost)]);
  });

  it('finds by status alone', async () => {
    api().get('/posts').query({ status: 'failed' }).reply(200, page([restPost]));

    expect(await appTester(perform, bundleWith({ status: 'failed' }))).toEqual([normalizePost(restPost)]);
  });

  it('refuses a channel that is not a TryPost channel ID, so it never finds a post on another channel', async () => {
    await expect(appTester(perform, bundleWith({ status: 'failed', social_account_id: 'LinkedIn' }))).rejects.toThrow(/LinkedIn.. is not a TryPost channel ID/);
  });

  it('sends only the filled filters', async () => {
    api().get('/posts').query({ search: 'none' }).reply(200, page([]));

    expect(await appTester(perform, bundleWith({ search: 'none', social_account_id: '' }))).toEqual([]);
  });

  it('finds nothing without any filter', async () => {
    expect(await appTester(perform, bundleWith({ search: '', social_account_id: '' }))).toEqual([]);
  });
});

describe('Find Idea', () => {
  const { perform } = findIdea.operation;

  it('matches part of the title ignoring case, on a later page', async () => {
    mockPage('/ideas', [otherIdea], {}, 1, 2);
    mockPage('/ideas', [restIdea], {}, 2, 2);

    expect(await appTester(perform, bundleWith({ title: 'HOLIDAY' }))).toEqual([normalizeIdea(restIdea)]);
  });

  it('skips ideas without a title on the way to a match', async () => {
    mockPage('/ideas', [{ ...otherIdea, title: null }, restIdea]);

    expect(await appTester(perform, bundleWith({ title: 'holiday' }))).toEqual([normalizeIdea(restIdea)]);
  });

  it('stops at the last page', async () => {
    mockPage('/ideas', [otherIdea], {}, 1, 1);

    expect(await appTester(perform, bundleWith({ title: 'Holiday' }))).toEqual([]);
  });

  it('stops after five pages', async () => {
    for (let number = 1; number <= 5; number += 1) {
      api().get('/ideas').query({ page: String(number) }).reply(200, page([otherIdea], number, 9));
    }

    expect(await appTester(perform, bundleWith({ title: 'Holiday' }))).toEqual([]);
  });

  it('finds nothing for an empty title', async () => {
    expect(await appTester(perform, bundleWith({ title: ' ' }))).toEqual([]);
  });
});

describe('Find Social Account', () => {
  const { perform } = findSocialAccount.operation;
  const unnamed = { ...restAccount, id: 'a1', display_name: 'Acme Pins', username: null };
  const accounts = () => mockPage('/social-accounts', [unnamed, restAccount]);

  it('matches @username ignoring case', async () => {
    accounts();

    expect(await appTester(perform, bundleWith({ name: '@ACME' }))).toEqual([normalizeAccount(restAccount)]);
  });

  it('matches the display name', async () => {
    accounts();

    expect(await appTester(perform, bundleWith({ name: 'acme pins' }))).toEqual([normalizeAccount(unnamed)]);
  });

  it('finds nothing for an unknown name', async () => {
    accounts();

    expect(await appTester(perform, bundleWith({ name: 'Globex' }))).toEqual([]);
  });

  it('finds nothing for an empty name, even on an account without a username', async () => {
    expect(await appTester(perform, bundleWith({ name: '@' }))).toEqual([]);
  });
});

describe('Find Label', () => {
  const { perform } = findLabel.operation;

  it('matches ignoring case', async () => {
    mockPage('/labels', [restLabel]);

    expect(await appTester(perform, bundleWith({ name: 'launch' }))).toEqual([normalizeLabel(restLabel)]);
  });

  it('finds nothing when missing', async () => {
    mockPage('/labels', [restLabel]);

    expect(await appTester(perform, bundleWith({ name: 'Blog' }))).toEqual([]);
  });

  it('finds nothing for an empty name', async () => {
    expect(await appTester(perform, bundleWith({ name: '' }))).toEqual([]);
  });

  it('is paired with Create Label', () => {
    expect(App.searchOrCreates?.find_label).toMatchObject({ search: 'find_label', create: 'create_label' });
  });
});
