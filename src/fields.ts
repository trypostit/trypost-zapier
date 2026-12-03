import type { Bundle, PlainInputField, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import type { JsonObject, Paginated } from '@/types/api.js';
import type { ChannelInput } from '@/types/dropdown.js';
import type { PostInput } from '@/types/post.js';
import type { ApiSocialAccount, Platform } from '@/types/socialAccount.js';

export const filled = <T>(value: T | null | undefined): value is T => {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return value !== undefined && value !== null && value !== '';
};

export const filledList = (values: readonly string[] | undefined): string[] => (values ?? []).filter((value) => filled(value));

export const fetchAllPages = async <T>(z: ZObject, path: string, params: Record<string, string> = {}): Promise<T[]> => {
  const items: T[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const response = await z.request({ url: apiUrl(path), params: { ...params, page } });
    const body = response.data as Paginated<T>;

    items.push(...body.data);
    lastPage = body.meta.last_page;
    page += 1;
  } while (page <= lastPage);

  return items;
};

export const findAccount = async (z: ZObject, accountId: string | undefined): Promise<ApiSocialAccount | undefined> => {
  if (!accountId) {
    return undefined;
  }

  const accounts = await fetchAllPages<ApiSocialAccount>(z, '/social-accounts');

  return accounts.find((account) => account.id === accountId);
};

export const channelField: PlainInputField = {
  key: 'social_account_id',
  label: 'Channel',
  required: true,
  dynamic: 'channel_list.id.name',
  altersDynamicFields: true,
  helpText: 'The connected social account to post on.',
};

export const labelsField: PlainInputField = {
  key: 'label_ids',
  label: 'Labels',
  list: true,
  dynamic: 'label_list.id.name',
};

export const mediaUrlsField: PlainInputField = {
  key: 'media_urls',
  label: 'Media URLs',
  list: true,
  helpText: 'Public URLs of images, videos or PDFs, in order. TryPost downloads them.',
};

export const metaJsonField: PlainInputField = {
  key: 'meta_json',
  label: 'Network Settings (JSON)',
  type: 'text',
  helpText:
    'Advanced. A JSON object with settings for the channel network, such as polls, thread replies or a first comment. See [network settings](https://docs.trypost.it/api-reference/posts/create-post).',
};

const NETWORK_FIELDS: Partial<Record<Platform, PlainInputField>> = {
  pinterest: {
    key: 'board_id',
    label: 'Pinterest Board',
    required: true,
    dynamic: 'pinterest_board_list.id.name',
  },
  discord: {
    key: 'channel_id',
    label: 'Discord Channel',
    required: true,
    dynamic: 'discord_channel_list.id.name',
  },
  tiktok: {
    key: 'privacy_level',
    label: 'TikTok Privacy',
    required: true,
    dynamic: 'tiktok_privacy_list.id.name',
  },
  youtube: {
    key: 'title',
    label: 'YouTube Title',
    helpText: 'Defaults to the first line of the text.',
  },
};

const META_KEYS = ['board_id', 'channel_id', 'privacy_level', 'title'] as const;

export const networkFields = async (z: ZObject, bundle: Bundle<ChannelInput>): Promise<PlainInputField[]> => {
  const account = await findAccount(z, bundle.inputData.social_account_id);
  const field = account?.platform ? NETWORK_FIELDS[account.platform] : undefined;

  return field ? [field] : [];
};

const parseMetaJson = (z: ZObject, json: string | undefined): JsonObject => {
  if (!json) {
    return {};
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(json);
  } catch {
    throw new z.errors.Error('Network settings must be a JSON object.', 'InvalidData', 400);
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new z.errors.Error('Network settings must be a JSON object.', 'InvalidData', 400);
  }

  return parsed as JsonObject;
};

export const buildMeta = (z: ZObject, inputData: PostInput): JsonObject | undefined => {
  const meta = parseMetaJson(z, inputData.meta_json);

  for (const key of META_KEYS) {
    if (inputData[key]) {
      meta[key] = inputData[key];
    }
  }

  return Object.keys(meta).length > 0 ? meta : undefined;
};
