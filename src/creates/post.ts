import type { Bundle, InputField, PlainInputField, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { buildMeta, channelField, filled, filledList, labelsField, mediaUrlsField, metaJsonField, networkFields } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { postSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { ChannelInput } from '@/types/dropdown.js';
import type { ApiPost, Post, PostInput, PostRequestBody } from '@/types/post.js';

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

export const scheduleFields = (_z: ZObject, bundle: Bundle<PostInput>): PlainInputField[] => {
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

export const toUtc = (value: string): string => new Date(value).toISOString();

export const buildPostBody = (z: ZObject, inputData: PostInput): PostRequestBody => {
  const body: PostRequestBody = {};
  const queued = inputData.status === 'scheduled' && inputData.schedule_mode === 'queue';

  if (filled(inputData.social_account_id)) {
    body.social_account_id = inputData.social_account_id;
  }

  if (filled(inputData.content)) {
    body.content = inputData.content;
  }

  if (filled(inputData.status)) {
    body.status = inputData.status;
  }

  if (filled(inputData.content_type)) {
    body.content_type = inputData.content_type;
  }

  const labelIds = filledList(inputData.label_ids);

  if (filled(labelIds)) {
    body.label_ids = labelIds;
  }

  if (queued && filled(inputData.queue)) {
    body.queue = inputData.queue;
  }

  if (!queued && filled(inputData.scheduled_at)) {
    body.scheduled_at = toUtc(inputData.scheduled_at);
  }

  const mediaUrls = filledList(inputData.media_urls);

  if (filled(mediaUrls)) {
    body.media = mediaUrls.map((url) => ({ url }));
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
    perform: withInput(async (z: ZObject, bundle: Bundle<PostInput & ChannelInput>): Promise<Post> => {
      const response = await z.request({ url: apiUrl('/posts'), method: 'POST', body: buildPostBody(z, bundle.inputData) });

      return normalizePost(response.data as ApiPost);
    }),
    sample: postSample,
  },
};
