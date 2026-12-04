import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { buildPostBody, channelField, labelsField, mediaUrlsField, metaJsonField, networkFields, scheduleFields, statusField } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { request } from '@/request.js';
import { postSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { ApiPost, Post, PostInput } from '@/types/post.js';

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
