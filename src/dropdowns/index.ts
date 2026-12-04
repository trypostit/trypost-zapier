import type { Bundle, ZObject } from 'zapier-platform-core';

import { withInput } from '@/bundle.js';
import { filled, findAccount } from '@/fields.js';
import { htmlToText } from '@/normalize.js';
import { fetchAllPages, fetchList, request } from '@/request.js';
import { dropdownSample } from '@/samples.js';
import type { ErrorBody } from '@/types/api.js';
import type {
  ContentTypesResponse,
  DiscordChannelsResponse,
  DropdownOption,
  DropdownOptions,
  PinterestBoardsResponse,
  TikTokCreatorInfo,
} from '@/types/dropdown.js';
import type { ApiIdea, ApiIdeaStage } from '@/types/idea.js';
import type { ApiLabel } from '@/types/label.js';
import type { ApiPost } from '@/types/post.js';
import type { ApiSocialAccount, ChannelInput, Platform } from '@/types/socialAccount.js';

const PREVIEW_LENGTH = 40;

const CHANNEL_LOGIN_EXPIRED = 'The Pinterest login of this channel expired. Reconnect the channel in TryPost, then try again.';

const NETWORK_NAMES: Record<Platform, string> = {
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

const nextPage = <T>(z: ZObject, bundle: Bundle, path: string): Promise<T[]> => fetchList<T>(z, path, { page: (bundle.meta?.page ?? 0) + 1 });

const makeDropdown = (
  key: string,
  noun: string,
  perform: (z: ZObject, bundle: Bundle<ChannelInput>) => Promise<DropdownOption[]>,
  { canPaginate = false }: DropdownOptions = {},
) => ({
  key,
  noun,
  display: { label: `List ${noun}s`, description: `Lists ${noun}s for dropdowns.`, hidden: true },
  operation: { perform: withInput(perform), canPaginate, sample: dropdownSample(noun) },
});

const channelDropdown = (key: string, noun: string, read: (z: ZObject, accountPath: string) => Promise<DropdownOption[]>) =>
  makeDropdown(key, noun, async (z, bundle) => {
    const accountId = bundle.inputData.social_account_id;

    if (!filled(accountId)) {
      return [];
    }

    return read(z, `/social-accounts/${accountId}`);
  });

const readPinterestBoards = async (z: ZObject, accountPath: string): Promise<DropdownOption[]> => {
  const body = await request<PinterestBoardsResponse | ErrorBody>(z, `${accountPath}/boards`, { allowStatuses: [401] });

  if (!('boards' in body)) {
    throw new z.errors.Error(CHANNEL_LOGIN_EXPIRED, 'ChannelLoginExpired', 401);
  }

  return body.boards;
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

export const pinterestBoardList = channelDropdown('pinterest_board_list', 'Pinterest Board', readPinterestBoards);

export const discordChannelList = channelDropdown(
  'discord_channel_list',
  'Discord Channel',
  async (z, accountPath) => (await request<DiscordChannelsResponse>(z, `${accountPath}/channels`)).channels,
);

export const tiktokPrivacyList = channelDropdown('tiktok_privacy_list', 'TikTok Privacy Level', async (z, accountPath) =>
  (await request<TikTokCreatorInfo>(z, `${accountPath}/tiktok-creator-info`)).privacy_level_options.map((option) => ({
    id: option,
    name: humanize(option),
  })),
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
