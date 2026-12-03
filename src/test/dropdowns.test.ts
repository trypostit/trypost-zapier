import type { Bundle, ZObject } from 'zapier-platform-core';
import { describe, expect, it } from 'vitest';

import { buildMeta, networkFields } from '@/fields.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import { channelList, contentTypeList, ideaList, ideaStageList, pinterestBoardList, postList, tiktokPrivacyList } from '@/dropdowns/index.js';
import type { PostInput } from '@/types/post.js';

const page = (data: unknown[], current: number, last: number) => ({
  data,
  links: {},
  meta: { current_page: current, last_page: last, per_page: 25, total: 0 },
});

const accounts = [
  { id: 'a1', platform: 'pinterest', display_name: 'Acme Pins', username: 'acmepins' },
  { id: 'a2', platform: 'bluesky', display_name: 'Acme', username: 'acme.bsky.social' },
];

describe('dropdowns', () => {
  it('channel_list reads every page', async () => {
    api().get('/social-accounts').query({ page: '1' }).reply(200, page([accounts[0]], 1, 2));
    api().get('/social-accounts').query({ page: '2' }).reply(200, page([accounts[1]], 2, 2));

    const result = await appTester(channelList.operation.perform, bundleWith({}));

    expect(result).toEqual([
      { id: 'a1', name: 'pinterest · Acme Pins (@acmepins)' },
      { id: 'a2', name: 'bluesky · Acme (@acme.bsky.social)' },
    ]);
  });

  it("content_type_list keeps the chosen channel's network", async () => {
    api().get('/social-accounts').query({ page: '1' }).reply(200, page(accounts, 1, 1));
    api()
      .get('/content-types')
      .reply(200, {
        platforms: [
          { platform: 'x', content_types: [{ value: 'x_post', label: 'Post' }] },
          { platform: 'pinterest', content_types: [{ value: 'pinterest_pin', label: 'Pin' }] },
        ],
      });

    const result = await appTester(
      contentTypeList.operation.perform,
      bundleWith({ social_account_id: 'a1' }),
    );

    expect(result).toEqual([{ id: 'pinterest_pin', name: 'Pin' }]);
  });

  it("pinterest_board_list calls the chosen account", async () => {
    api()
      .get('/social-accounts/a1/boards')
      .reply(200, { boards: [{ id: 'b1', name: 'Product updates' }], truncated: false });

    const result = await appTester(
      pinterestBoardList.operation.perform,
      bundleWith({ social_account_id: 'a1' }),
    );

    expect(result).toEqual([{ id: 'b1', name: 'Product updates' }]);
  });

  it('tiktok_privacy_list humanizes the options', async () => {
    api()
      .get('/social-accounts/a3/tiktok-creator-info')
      .reply(200, { can_post: true, privacy_level_options: ['PUBLIC_TO_EVERYONE', 'SELF_ONLY'] });

    const result = await appTester(
      tiktokPrivacyList.operation.perform,
      bundleWith({ social_account_id: 'a3' }),
    );

    expect(result).toEqual([
      { id: 'PUBLIC_TO_EVERYONE', name: 'Public to everyone' },
      { id: 'SELF_ONLY', name: 'Self only' },
    ]);
  });

  it('idea_stage_list reads the plain list', async () => {
    api().get('/idea-stages').reply(200, [{ id: 's1', name: 'Backlog' }]);

    const result = await appTester(ideaStageList.operation.perform, bundleWith({}));

    expect(result).toEqual([{ id: 's1', name: 'Backlog' }]);
  });
});

describe('network fields', () => {
  it('returns the board field for Pinterest and nothing for Bluesky', async () => {
    api().get('/social-accounts').query({ page: '1' }).times(2).reply(200, page(accounts, 1, 1));

    const pinterest = await appTester(networkFields, bundleWith({ social_account_id: 'a1' }));
    const bluesky = await appTester(networkFields, bundleWith({ social_account_id: 'a2' }));

    expect(pinterest).toEqual([
      expect.objectContaining({ key: 'board_id', required: true, dynamic: 'pinterest_board_list.id.name' }),
    ]);
    expect(bluesky).toEqual([]);
  });

  it('returns nothing before a channel is chosen', async () => {
    expect(await appTester(networkFields, bundleWith({}))).toEqual([]);
  });
});

describe('buildMeta', () => {
  it('merges JSON and dynamic fields', async () => {
    const meta = await appTester(
      (z: ZObject, bundle: Bundle<PostInput>) => buildMeta(z, bundle.inputData),
      bundleWith({ meta_json: '{"link":"https://x.com"}', board_id: 'b1' }),
    );

    expect(meta).toEqual({ link: 'https://x.com', board_id: 'b1' });
  });

  it('is undefined when nothing is set', async () => {
    expect(await appTester((z: ZObject, bundle: Bundle<PostInput>) => buildMeta(z, bundle.inputData), bundleWith({}))).toBeUndefined();
  });

  it('rejects a JSON array', async () => {
    await expect(
      appTester((z: ZObject, bundle: Bundle<PostInput>) => buildMeta(z, bundle.inputData), bundleWith({ meta_json: '[1]' })),
    ).rejects.toThrow(/Network settings must be a JSON object/);
  });
});

describe('record dropdowns', () => {
  it('post_list names posts by channel and text', async () => {
    api()
      .get('/posts')
      .query({ page: '1' })
      .reply(200, page([{ id: 'p1', content: '<p>Launch day is here, with a long text that goes on</p>', display_name: 'Acme', platform: 'x' }], 1, 1));

    const result = await appTester(postList.operation.perform, bundleWith({}, { meta: { page: 0 } }));

    expect(result).toEqual([{ id: 'p1', name: 'x · Acme: Launch day is here, with a long text tha…' }]);
  });

  it('idea_list names ideas by title', async () => {
    api().get('/ideas').query({ page: '2' }).reply(200, page([{ id: 'i1', title: 'Holiday campaign' }], 2, 3));

    const result = await appTester(ideaList.operation.perform, bundleWith({}, { meta: { page: 1 } }));

    expect(result).toEqual([{ id: 'i1', name: 'Holiday campaign' }]);
  });
});
