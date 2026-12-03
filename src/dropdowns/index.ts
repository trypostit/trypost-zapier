import type { Bundle, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { fetchAllPages, findAccount } from '@/fields.js';
import { htmlToText } from '@/normalize.js';
import { makeDropdown, makePagedDropdown } from '@/dropdowns/makeDropdown.js';
import type { Paginated } from '@/types/api.js';
import type {
  ChannelInput,
  ContentTypesResponse,
  DiscordChannelsResponse,
  PinterestBoardsResponse,
  TikTokCreatorInfo,
} from '@/types/dropdown.js';
import type { ApiIdea, ApiIdeaStage } from '@/types/idea.js';
import type { ApiLabel } from '@/types/label.js';
import type { ApiPost } from '@/types/post.js';
import type { ApiSocialAccount } from '@/types/socialAccount.js';

const get = async <T>(z: ZObject, path: string): Promise<T> => (await z.request({ url: apiUrl(path) })).data as T;

const humanize = (value: string): string => {
  const words = value.toLowerCase().split('_').join(' ');

  return words.charAt(0).toUpperCase() + words.slice(1);
};

const accountPath = (bundle: Bundle<ChannelInput>, suffix: string): string => `/social-accounts/${bundle.inputData.social_account_id}/${suffix}`;

export const channelList = makeDropdown('channel_list', 'Channel', async (z) =>
  (await fetchAllPages<ApiSocialAccount>(z, '/social-accounts')).map((account) => ({
    id: account.id,
    name: `${account.platform} · ${account.display_name} (@${account.username})`,
  })),
);

export const labelList = makeDropdown('label_list', 'Label', async (z) =>
  (await fetchAllPages<ApiLabel>(z, '/labels')).map((label) => ({ id: label.id, name: label.name })),
);

export const ideaStageList = makeDropdown('idea_stage_list', 'Idea Stage', async (z) =>
  (await get<ApiIdeaStage[]>(z, '/idea-stages')).map((stage) => ({ id: stage.id, name: stage.name })),
);

export const contentTypeList = makeDropdown('content_type_list', 'Post Type', async (z, bundle) => {
  const account = await findAccount(z, bundle.inputData.social_account_id);

  if (!account) {
    return [];
  }

  const { platforms } = await get<ContentTypesResponse>(z, '/content-types');
  const network = platforms.find((entry) => entry.platform === account.platform);

  return (network?.content_types ?? []).map((type) => ({ id: type.value, name: type.label }));
});

export const pinterestBoardList = makeDropdown('pinterest_board_list', 'Pinterest Board', async (z, bundle) =>
  (await get<PinterestBoardsResponse>(z, accountPath(bundle, 'boards'))).boards.map((board) => ({ id: board.id, name: board.name })),
);

export const discordChannelList = makeDropdown('discord_channel_list', 'Discord Channel', async (z, bundle) =>
  (await get<DiscordChannelsResponse>(z, accountPath(bundle, 'channels'))).channels.map((channel) => ({
    id: channel.id,
    name: channel.name,
  })),
);

export const tiktokPrivacyList = makeDropdown('tiktok_privacy_list', 'TikTok Privacy Level', async (z, bundle) =>
  (await get<TikTokCreatorInfo>(z, accountPath(bundle, 'tiktok-creator-info'))).privacy_level_options.map((option) => ({
    id: option,
    name: humanize(option),
  })),
);

const PREVIEW_LENGTH = 40;

const preview = (html: string | null): string => {
  const text = htmlToText(html).replace(/\s+/g, ' ');

  return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}…` : text;
};

const pageOf = async <T>(z: ZObject, bundle: Bundle, path: string): Promise<T[]> => {
  const page = (bundle.meta?.page ?? 0) + 1;
  const response = await z.request({ url: apiUrl(path), params: { page } });

  return (response.data as Paginated<T>).data;
};

export const postList = makePagedDropdown('post_list', 'Post', async (z, bundle) =>
  (await pageOf<ApiPost>(z, bundle, '/posts')).map((post) => ({
    id: post.id,
    name: `${post.platform ?? 'draft'} · ${post.display_name ?? 'No channel'}: ${preview(post.content)}`,
  })),
);

export const ideaList = makePagedDropdown('idea_list', 'Idea', async (z, bundle) =>
  (await pageOf<ApiIdea>(z, bundle, '/ideas')).map((idea) => ({ id: idea.id, name: idea.title ?? idea.id })),
);

export const dropdowns = [
  postList,
  ideaList,
  channelList,
  labelList,
  ideaStageList,
  contentTypeList,
  pinterestBoardList,
  discordChannelList,
  tiktokPrivacyList,
];
