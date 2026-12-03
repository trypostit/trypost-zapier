import type { Bundle, InputField, PlainInputField, ZObject } from 'zapier-platform-core';

import { apiUrl } from '../constants.js';
import { buildMeta, channelField, labelsField, mediaUrlsField, metaJsonField, networkFields } from '../fields.js';
import { normalizePost } from '../normalize.js';
import { postSample } from '../samples.js';

type Raw = Record<string, any>;

const filled = (value: unknown): boolean => {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return value !== undefined && value !== null && value !== '';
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

export const scheduleFields = (_z: ZObject, bundle: Bundle): PlainInputField[] => {
  if (bundle.inputData.status !== 'scheduled') {
    return [];
  }

  const mode: PlainInputField = {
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

  if (bundle.inputData.schedule_mode === 'queue') {
    return [
      mode,
      {
        key: 'queue',
        label: 'Queue Position',
        required: true,
        default: 'next',
        choices: [
          { value: 'next', label: 'Next free posting time', sample: 'next' },
          { value: 'top', label: 'Top of the queue', sample: 'top' },
        ],
        helpText: 'The channel needs posting times set in TryPost.',
      },
    ];
  }

  return [mode, { key: 'scheduled_at', label: 'Scheduled At', type: 'datetime', required: true }];
};

export const toUtc = (value: unknown): string => new Date(String(value)).toISOString();

export const buildPostBody = (z: ZObject, inputData: Raw): Raw => {
  const body: Raw = {};
  const queued = inputData.status === 'scheduled' && inputData.schedule_mode === 'queue';

  for (const key of ['social_account_id', 'content', 'status', 'content_type', 'label_ids']) {
    if (filled(inputData[key])) {
      body[key] = inputData[key];
    }
  }

  if (queued && filled(inputData.queue)) {
    body.queue = inputData.queue;
  }

  if (!queued && filled(inputData.scheduled_at)) {
    body.scheduled_at = toUtc(inputData.scheduled_at);
  }

  if (filled(inputData.media_urls)) {
    body.media = (inputData.media_urls as string[]).map((url) => ({ url }));
  }

  const meta = buildMeta(z, inputData);

  if (meta) {
    body.meta = meta;
  }

  return body;
};

export const postInputFields: InputField[] = [
  channelField,
  { key: 'content', label: 'Text', type: 'text', helpText: 'The post text. It must fit the channel limit to be scheduled or published.' },
  statusField,
  scheduleFields,
  { key: 'content_type', label: 'Post Type', dynamic: 'content_type_list.id.name', helpText: 'Leave empty to choose from the media.' },
  mediaUrlsField,
  labelsField,
  networkFields,
  metaJsonField,
];

export const createPost = {
  key: 'create_post',
  noun: 'Post',
  display: {
    label: 'Create Post',
    description: 'Creates a post on one channel: a draft, scheduled at a time or in the queue, or published now.',
  },
  operation: {
    inputFields: postInputFields,
    perform: async (z: ZObject, bundle: Bundle) => {
      const response = await z.request({ url: apiUrl('/posts'), method: 'POST', body: buildPostBody(z, bundle.inputData) });

      return normalizePost(response.data as Raw);
    },
    sample: postSample,
  },
};
