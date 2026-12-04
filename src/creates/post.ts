import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import {
  buildMeta,
  channelField,
  isQueued,
  isScheduled,
  labelsField,
  mediaUrlsField,
  metaJsonField,
  networkFields,
  present,
  presentList,
  scheduleFields,
  statusField,
  toUtc,
} from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { request } from '@/request.js';
import { postSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { ApiPost, Post, PostInput, PostRequestBody } from '@/types/post.js';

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

export const createPost = {
  key: 'create_post',
  noun: 'Post',
  display: {
    label: 'Create Post',
    description: 'Creates a post on one channel: a draft, scheduled at a time or in the queue, or published now.',
  },
  operation: {
    inputFields: [
      channelField,
      { key: 'content', label: 'Text', type: 'text', helpText: 'The post text. It must fit the channel limit to be scheduled or published.' },
      statusField,
      scheduleFields,
      { key: 'content_type', label: 'Post Type', dynamic: 'content_type_list.id.name', helpText: 'Leave empty to choose from the media.' },
      mediaUrlsField,
      labelsField,
      networkFields,
      metaJsonField,
    ] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<PostInput>): Promise<Post> =>
      normalizePost(await request<ApiPost>(z, '/posts', { method: 'POST', body: buildPostBody(z, bundle.inputData) })),
    ),
    sample: postSample,
  },
};
