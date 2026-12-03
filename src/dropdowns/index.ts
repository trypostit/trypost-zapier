import type { Bundle, ZObject } from 'zapier-platform-core';

import { apiUrl } from '../constants.js';
import { fetchAllPages, findAccount } from '../fields.js';
import { makeDropdown } from './makeDropdown.js';

type Raw = Record<string, any>;

const get = async (z: ZObject, path: string): Promise<any> => (await z.request({ url: apiUrl(path) })).data;

const humanize = (value: string): string => {
  const words = value.toLowerCase().split('_').join(' ');

  return words.charAt(0).toUpperCase() + words.slice(1);
};

const accountPath = (bundle: Bundle, suffix: string) => `/social-accounts/${bundle.inputData.social_account_id}/${suffix}`;

export const channelList = makeDropdown('channel_list', 'Channel', async (z) =>
  (await fetchAllPages(z, '/social-accounts')).map((account) => ({
    id: account.id,
    name: `${account.platform} · ${account.display_name} (@${account.username})`,
  })),
);

export const labelList = makeDropdown('label_list', 'Label', async (z) =>
  (await fetchAllPages(z, '/labels')).map((label) => ({ id: label.id, name: label.name })),
);

export const ideaStageList = makeDropdown('idea_stage_list', 'Idea Stage', async (z) =>
  ((await get(z, '/idea-stages')) as Raw[]).map((stage) => ({ id: stage.id, name: stage.name })),
);

export const contentTypeList = makeDropdown('content_type_list', 'Post Type', async (z, bundle) => {
  const account = await findAccount(z, bundle.inputData.social_account_id);

  if (!account) {
    return [];
  }

  const { platforms } = (await get(z, '/content-types')) as { platforms: Raw[] };
  const network = platforms.find((entry) => entry.platform === account.platform);

  return (network?.content_types ?? []).map((type: Raw) => ({ id: type.value, name: type.label }));
});

export const pinterestBoardList = makeDropdown('pinterest_board_list', 'Pinterest Board', async (z, bundle) =>
  ((await get(z, accountPath(bundle, 'boards'))).boards as Raw[]).map((board) => ({ id: board.id, name: board.name })),
);

export const discordChannelList = makeDropdown('discord_channel_list', 'Discord Channel', async (z, bundle) =>
  ((await get(z, accountPath(bundle, 'channels'))).channels as Raw[]).map((channel) => ({
    id: channel.id,
    name: channel.name,
  })),
);

export const tiktokPrivacyList = makeDropdown('tiktok_privacy_list', 'TikTok Privacy Level', async (z, bundle) =>
  ((await get(z, accountPath(bundle, 'tiktok-creator-info'))).privacy_level_options as string[]).map((option) => ({
    id: option,
    name: humanize(option),
  })),
);

export const dropdowns = [
  channelList,
  labelList,
  ideaStageList,
  contentTypeList,
  pinterestBoardList,
  discordChannelList,
  tiktokPrivacyList,
];
