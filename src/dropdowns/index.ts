import type { Bundle, ZObject } from 'zapier-platform-core';

import { filled, findAccount } from '@/fields.js';
import { htmlToText } from '@/normalize.js';
import { fetchAllPages, fetchPage, request } from '@/request.js';
import { makeDropdown } from '@/dropdowns/makeDropdown.js';
import type { ContentTypesResponse, DiscordChannelsResponse, DropdownOption, PinterestBoardsResponse, TikTokCreatorInfo } from '@/types/dropdown.js';
import type { ApiIdea, ApiIdeaStage } from '@/types/idea.js';
import type { ApiLabel } from '@/types/label.js';
import type { ApiPost } from '@/types/post.js';
import type { ApiSocialAccount, ChannelInput, Platform } from '@/types/socialAccount.js';

const PREVIEW_LENGTH = 40;

export const NETWORK_NAMES: Record<Platform, string> = {
  linkedin: 'LinkedIn',
  'linkedin-page': 'LinkedIn Page',
  x: 'X',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  facebook: 'Facebook',
  instagram: 'Instagram',
  'instagram-facebook': 'Instagram',
  threads: 'Threads',
  pinterest: 'Pinterest',
  bluesky: 'Bluesky',
  mastodon: 'Mastodon',
  telegram: 'Telegram',
  discord: 'Discord',
  google_business: 'Google Business Profile',
};

const networkName = (platform: Platform | null, fallback: string): string => (filled(platform) ? NETWORK_NAMES[platform] : fallback);

const humanize = (value: string): string => {
  const words = value.toLowerCase().split('_').join(' ');

  return words.charAt(0).toUpperCase() + words.slice(1);
};

const preview = (html: string | null): string => {
  const text = htmlToText(html).replace(/\s+/g, ' ');

  return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}…` : text;
};

const channelName = (account: ApiSocialAccount): string => {
  const name = `${networkName(account.platform, 'Channel')} · ${account.display_name ?? account.id}`;

  if (!filled(account.username)) {
    return name;
  }

  return `${name} (@${account.username})`;
};

const accountPath = (bundle: Bundle<ChannelInput>, suffix: string): string => `/social-accounts/${bundle.inputData.social_account_id}/${suffix}`;

const nextPage = <T>(z: ZObject, bundle: Bundle, path: string): Promise<T[]> =>
  fetchPage<T>(z, path, { page: (bundle.meta?.page ?? 0) + 1 }).then((body) => body.data);

const withChannel =
  (perform: (z: ZObject, bundle: Bundle<ChannelInput>) => Promise<DropdownOption[]>) =>
  async (z: ZObject, bundle: Bundle<ChannelInput>): Promise<DropdownOption[]> => {
    if (!filled(bundle.inputData.social_account_id)) {
      return [];
    }

    return perform(z, bundle);
  };

export const channelList = makeDropdown('channel_list', 'Channel', async (z) =>
  (await fetchAllPages<ApiSocialAccount>(z, '/social-accounts')).map((account) => ({ id: account.id, name: channelName(account) })),
);

export const labelList = makeDropdown('label_list', 'Label', async (z) =>
  (await fetchAllPages<ApiLabel>(z, '/labels')).map((label) => ({ id: label.id, name: label.name })),
);

export const ideaStageList = makeDropdown('idea_stage_list', 'Idea Stage', async (z) =>
  (await request<ApiIdeaStage[]>(z, '/idea-stages')).map((stage) => ({ id: stage.id, name: stage.name })),
);

export const contentTypeList = makeDropdown('content_type_list', 'Post Type', async (z, bundle) => {
  const account = await findAccount(z, bundle.inputData.social_account_id);

  if (!filled(account)) {
    return [];
  }

  const { platforms } = await request<ContentTypesResponse>(z, '/content-types');
  const network = platforms.find((entry) => entry.platform === account.platform);

  return (network?.content_types ?? []).map((type) => ({ id: type.value, name: type.label }));
});

export const pinterestBoardList = makeDropdown(
  'pinterest_board_list',
  'Pinterest Board',
  withChannel(async (z, bundle) => (await request<PinterestBoardsResponse>(z, accountPath(bundle, 'boards'))).boards),
);

export const discordChannelList = makeDropdown(
  'discord_channel_list',
  'Discord Channel',
  withChannel(async (z, bundle) => (await request<DiscordChannelsResponse>(z, accountPath(bundle, 'channels'))).channels),
);

export const tiktokPrivacyList = makeDropdown(
  'tiktok_privacy_list',
  'TikTok Privacy Level',
  withChannel(async (z, bundle) =>
    (await request<TikTokCreatorInfo>(z, accountPath(bundle, 'tiktok-creator-info'))).privacy_level_options.map((option) => ({
      id: option,
      name: humanize(option),
    })),
  ),
);

export const postList = makeDropdown(
  'post_list',
  'Post',
  async (z, bundle) =>
    (await nextPage<ApiPost>(z, bundle, '/posts')).map((post) => ({
      id: post.id,
      name: `${networkName(post.platform, 'Draft')} · ${post.display_name ?? 'No channel'}: ${preview(post.content)}`,
    })),
  { canPaginate: true },
);

export const ideaList = makeDropdown(
  'idea_list',
  'Idea',
  async (z, bundle) => (await nextPage<ApiIdea>(z, bundle, '/ideas')).map((idea) => ({ id: idea.id, name: idea.title ?? idea.id })),
  { canPaginate: true },
);

export const dropdowns = [postList, ideaList, channelList, labelList, ideaStageList, contentTypeList, pinterestBoardList, discordChannelList, tiktokPrivacyList];
