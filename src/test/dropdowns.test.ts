import { describe, expect, it } from 'vitest';

import { channelList, contentTypeList, discordChannelList, ideaList, ideaStageList, labelList, pinterestBoardList, postList, tiktokPrivacyList } from '@/dropdowns/index.js';
import { restAccount, restIdea, restLabel, restPost } from '@/test/fixtures/api.js';
import { api, appErrorOf, appTester, bundleWith, mockPage, page } from '@/test/helpers.js';
import type { ContentTypesResponse, DiscordChannelsResponse, PinterestBoardsResponse, TikTokCreatorInfo } from '@/types/dropdown.js';
import type { ApiIdeaStage } from '@/types/idea.js';
import type { ApiSocialAccount } from '@/types/socialAccount.js';

const pinterest: ApiSocialAccount = { id: 'a1', platform: 'pinterest', display_name: 'Acme Pins', username: 'acmepins', status: 'connected' };
const telegram: ApiSocialAccount = { id: 'a3', platform: 'telegram', display_name: null, username: null, status: 'connected' };

const contentTypes: ContentTypesResponse = {
  platforms: [
    { platform: 'x', content_types: [{ value: 'x_post', label: 'Post' }] },
    { platform: 'pinterest', content_types: [{ value: 'pinterest_pin', label: 'Pin' }] },
  ],
};

describe('channel and label dropdowns', () => {
  it('channel_list reads every page and names each channel', async () => {
    mockPage('/social-accounts', [pinterest], {}, 1, 2);
    mockPage('/social-accounts', [restAccount, telegram], {}, 2, 2);

    expect(await appTester(channelList.operation.perform, bundleWith({}))).toEqual([
      { id: 'a1', name: 'Pinterest · Acme Pins (@acmepins)' },
      { id: 'a2', name: 'X · Acme (@acme)' },
      { id: 'a3', name: 'Telegram · a3' },
    ]);
  });

  it('label_list reads every page', async () => {
    mockPage('/labels', [restLabel]);

    expect(await appTester(labelList.operation.perform, bundleWith({}))).toEqual([{ id: 'l1', name: 'Launch' }]);
  });

  it('idea_stage_list reads the plain list', async () => {
    api()
      .get('/idea-stages')
      .reply(200, [{ id: 's1', name: 'Backlog' }] satisfies ApiIdeaStage[]);

    expect(await appTester(ideaStageList.operation.perform, bundleWith({}))).toEqual([{ id: 's1', name: 'Backlog' }]);
  });
});

describe('Post Type dropdown', () => {
  it("lists the chosen channel's post types", async () => {
    mockPage('/social-accounts', [pinterest]);
    api().get('/content-types').reply(200, contentTypes);

    expect(await appTester(contentTypeList.operation.perform, bundleWith({ social_account_id: 'a1' }))).toEqual([{ id: 'pinterest_pin', name: 'Pin' }]);
  });

  it('is empty for a network without post types', async () => {
    mockPage('/social-accounts', [telegram]);
    api().get('/content-types').reply(200, contentTypes);

    expect(await appTester(contentTypeList.operation.perform, bundleWith({ social_account_id: 'a3' }))).toEqual([]);
  });

  it('is empty before a channel is chosen', async () => {
    expect(await appTester(contentTypeList.operation.perform, bundleWith({}))).toEqual([]);
  });

  it('is empty for a channel that is gone, without reading the post types', async () => {
    mockPage('/social-accounts', [pinterest]);

    expect(await appTester(contentTypeList.operation.perform, bundleWith({ social_account_id: 'gone' }))).toEqual([]);
  });
});

describe('network setting dropdowns', () => {
  it('pinterest_board_list lists the boards of the chosen account', async () => {
    api()
      .get('/social-accounts/a1/boards')
      .reply(200, { boards: [{ id: 'b1', name: 'Product updates' }] } satisfies PinterestBoardsResponse);

    expect(await appTester(pinterestBoardList.operation.perform, bundleWith({ social_account_id: 'a1' }))).toEqual([{ id: 'b1', name: 'Product updates' }]);
  });

  it('pinterest_board_list asks to reconnect the channel, not the API key, when its Pinterest login expired', async () => {
    api().get('/social-accounts/a1/boards').reply(401, { message: 'Access token has expired or been revoked' });

    const error = await appErrorOf(appTester(pinterestBoardList.operation.perform, bundleWith({ social_account_id: 'a1' })));

    expect(error).toEqual({
      name: 'AppError',
      body: { message: expect.stringContaining('Reconnect the channel in TryPost'), code: 'ChannelLoginExpired', status: 401 },
    });
  });

  it('discord_channel_list lists the channels of the chosen account', async () => {
    api()
      .get('/social-accounts/a4/channels')
      .reply(200, { channels: [{ id: 'c1', name: 'announcements' }] } satisfies DiscordChannelsResponse);

    expect(await appTester(discordChannelList.operation.perform, bundleWith({ social_account_id: 'a4' }))).toEqual([{ id: 'c1', name: 'announcements' }]);
  });

  it('tiktok_privacy_list humanizes the options', async () => {
    api()
      .get('/social-accounts/a5/tiktok-creator-info')
      .reply(200, { privacy_level_options: ['PUBLIC_TO_EVERYONE', 'SELF_ONLY'] } satisfies TikTokCreatorInfo);

    expect(await appTester(tiktokPrivacyList.operation.perform, bundleWith({ social_account_id: 'a5' }))).toEqual([
      { id: 'PUBLIC_TO_EVERYONE', name: 'Public to everyone' },
      { id: 'SELF_ONLY', name: 'Self only' },
    ]);
  });

  it.each([pinterestBoardList, discordChannelList, tiktokPrivacyList])('$key is empty before a channel is chosen', async (dropdown) => {
    expect(await appTester(dropdown.operation.perform, bundleWith({ social_account_id: '' }))).toEqual([]);
  });
});

describe('record dropdowns', () => {
  it('post_list reads the next page and names posts by network, channel and text', async () => {
    api()
      .get('/posts')
      .query({ page: '2' })
      .reply(
        200,
        page(
          [
            { ...restPost, content: '<p>Launch day is here, with a long text that goes on</p>' },
            { ...restPost, id: 'p3', platform: null, display_name: null, content: '<p>Short</p>' },
          ],
          2,
          3,
        ),
      );

    expect(await appTester(postList.operation.perform, bundleWith({}, { meta: { page: 1 } }))).toEqual([
      { id: 'p2', name: 'X · Acme: Launch day is here, with a long text tha…' },
      { id: 'p3', name: 'Draft · No channel: Short' },
    ]);
    expect(postList.operation.canPaginate).toBe(true);
  });

  it('idea_list names ideas by title, or by id without one', async () => {
    api()
      .get('/ideas')
      .query({ page: '1' })
      .reply(200, page([restIdea, { ...restIdea, id: 'i2', title: null }]));

    expect(await appTester(ideaList.operation.perform, bundleWith({}))).toEqual([
      { id: 'i1', name: 'Holiday campaign' },
      { id: 'i2', name: 'i2' },
    ]);
  });
});
