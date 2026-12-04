import type { Bundle, PlainInputField, ZObject } from 'zapier-platform-core';

import { fetchAllPages } from '@/request.js';
import type { JsonObject } from '@/types/api.js';
import type { NetworkField, PostInput, PostRequestBody } from '@/types/post.js';
import type { ApiSocialAccount, ChannelInput, Platform } from '@/types/socialAccount.js';

export const filled = <T>(value: T | null | undefined): value is Exclude<T, ''> => {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return value !== undefined && value !== null && value !== '';
};

export const filledList = (values: readonly string[] | undefined): string[] => (values ?? []).filter(filled);

export const present = <T>(value: T | null | undefined): Exclude<T, ''> | undefined => (filled(value) ? value : undefined);

export const presentList = (values: readonly string[] | undefined): string[] | undefined => present(filledList(values));

export const found = <T, R>(match: T | null | undefined, normalize: (value: T) => R): R[] => (filled(match) ? [normalize(match)] : []);

export const invalidData = (z: ZObject, message: string): Error => new z.errors.Error(message, 'InvalidData', 400);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const checkedChannelId = (z: ZObject, value: string): string => {
  if (!UUID.test(value)) {
    throw invalidData(z, `"${value}" is not a TryPost channel ID. Pick a channel from the list, or use the ID from Find Social Account.`);
  }

  return value;
};

export const channelId = (z: ZObject, value: string | undefined): string | undefined => (filled(value) ? checkedChannelId(z, value) : undefined);

export const channelIds = (z: ZObject, values: readonly string[] | undefined): string[] | undefined =>
  presentList(values)?.map((value) => checkedChannelId(z, value));

export const toUtc = (z: ZObject, value: string | undefined): string | undefined => {
  if (!filled(value)) {
    return undefined;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw invalidData(z, `"${value}" is not a date and time TryPost can read. Use a format like 2026-12-10T15:00:00Z.`);
  }

  return date.toISOString();
};

export const findAccount = async (z: ZObject, accountId: string | undefined): Promise<ApiSocialAccount | undefined> => {
  if (!filled(accountId)) {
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

export const channelFilterField: PlainInputField = {
  ...channelField,
  required: false,
  altersDynamicFields: false,
  helpText: 'Only posts on this channel. Leave empty for every channel.',
};

export const channelsField: PlainInputField = {
  ...channelField,
  key: 'social_account_ids',
  label: 'Channels',
  list: true,
  altersDynamicFields: false,
};

export const postIdField: PlainInputField = {
  key: 'post_id',
  label: 'Post ID',
  required: true,
  dynamic: 'post_list.id.name',
  search: 'find_post.id',
  helpText: 'Pick a post, or use the ID from a TryPost trigger or the Find Post search.',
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

export const statusField: PlainInputField = {
  key: 'status',
  label: 'Action',
  required: true,
  default: 'draft',
  choices: [
    { value: 'draft', label: 'Save as draft', sample: 'draft' },
    { value: 'scheduled', label: 'Schedule', sample: 'scheduled' },
    { value: 'publishing', label: 'Publish now', sample: 'publishing' },
  ],
  altersDynamicFields: true,
};

const scheduleModeField: PlainInputField = {
  key: 'schedule_mode',
  label: 'When',
  required: true,
  default: 'date',
  choices: [
    { value: 'date', label: 'At a date and time', sample: 'date' },
    { value: 'queue', label: "Add to the channel's queue", sample: 'queue' },
  ],
  altersDynamicFields: true,
};

const queueField: PlainInputField = {
  key: 'queue',
  label: 'Queue Position',
  required: true,
  default: 'next',
  choices: [
    { value: 'next', label: 'Next free posting time', sample: 'next' },
    { value: 'top', label: 'Top of the queue', sample: 'top' },
  ],
  helpText: 'The channel needs posting times set in TryPost.',
};

const scheduledAtField: PlainInputField = { key: 'scheduled_at', label: 'Scheduled At', type: 'datetime', required: true };

export const isScheduled = (input: PostInput): boolean => input.status === 'scheduled';

export const isQueued = (input: PostInput): boolean => isScheduled(input) && input.schedule_mode === 'queue';

export const scheduleFields = (_z: ZObject, bundle: Bundle<PostInput>): PlainInputField[] => {
  if (!isScheduled(bundle.inputData)) {
    return [];
  }

  if (isQueued(bundle.inputData)) {
    return [scheduleModeField, queueField];
  }

  return [scheduleModeField, scheduledAtField];
};

const NETWORK_FIELDS: Partial<Record<Platform, NetworkField>> = {
  pinterest: { key: 'board_id', label: 'Pinterest Board', required: true, dynamic: 'pinterest_board_list.id.name' },
  discord: { key: 'channel_id', label: 'Discord Channel', required: true, dynamic: 'discord_channel_list.id.name' },
  tiktok: { key: 'privacy_level', label: 'TikTok Privacy', required: true, dynamic: 'tiktok_privacy_list.id.name' },
  youtube: { key: 'title', label: 'YouTube Title', helpText: 'Defaults to the first line of the text.' },
};

const NETWORK_META_KEYS = Object.values(NETWORK_FIELDS).map((field) => field.key);

export const networkFields = async (z: ZObject, bundle: Bundle<ChannelInput>): Promise<PlainInputField[]> => {
  const platform = (await findAccount(z, bundle.inputData.social_account_id))?.platform;
  const field = filled(platform) ? NETWORK_FIELDS[platform] : undefined;

  return filled(field) ? [field] : [];
};

const isJsonObject = (value: unknown): value is JsonObject => typeof value === 'object' && value !== null && !Array.isArray(value);

const parseJson = (json: string): unknown => {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
};

const parseMetaJson = (z: ZObject, json: string | undefined): JsonObject => {
  if (!filled(json)) {
    return {};
  }

  const parsed = parseJson(json);

  if (!isJsonObject(parsed)) {
    throw invalidData(z, 'Network settings must be a JSON object.');
  }

  return parsed;
};

export const buildMeta = (z: ZObject, input: PostInput): JsonObject | undefined => {
  const meta = parseMetaJson(z, input.meta_json);

  for (const key of NETWORK_META_KEYS) {
    if (filled(input[key])) {
      meta[key] = input[key];
    }
  }

  return filled(Object.keys(meta)) ? meta : undefined;
};

const scheduledAt = (z: ZObject, input: PostInput): string | undefined => {
  if (!isScheduled(input) || isQueued(input)) {
    return undefined;
  }

  return toUtc(z, input.scheduled_at);
};

const queuePosition = (input: PostInput): PostRequestBody['queue'] => {
  if (!isQueued(input)) {
    return undefined;
  }

  return present(input.queue);
};

export const buildPostBody = (z: ZObject, input: PostInput): PostRequestBody => ({
  social_account_id: present(input.social_account_id),
  content: present(input.content),
  status: present(input.status),
  content_type: present(input.content_type),
  label_ids: presentList(input.label_ids),
  queue: queuePosition(input),
  scheduled_at: scheduledAt(z, input),
  media: presentList(input.media_urls)?.map((url) => ({ url })),
  meta: buildMeta(z, input),
});
