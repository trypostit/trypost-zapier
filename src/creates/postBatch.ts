import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { buildPostBody, channelsField, filled, filledList, invalidData, labelsField, mediaUrlsField, metaJsonField, scheduleFields, statusField } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { request } from '@/request.js';
import { postBatchSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { PostBatch, PostBatchInput, PostBatchRequestBody, PostBatchResponse } from '@/types/post.js';

const batchBody = (z: ZObject, input: PostBatchInput): PostBatchRequestBody => {
  const { social_account_ids: accountIds, ...post } = input;
  const channels = filledList(accountIds);

  if (!filled(channels)) {
    throw invalidData(z, 'Pick at least one channel in Channels.');
  }

  const { meta, social_account_id: _channel, ...shared } = buildPostBody(z, post);

  return { ...shared, destinations: channels.map((id) => ({ social_account_id: id, meta })) };
};

export const createPostsBatch = {
  key: 'create_posts_batch',
  noun: 'Post',
  display: {
    label: 'Create Posts on Several Channels',
    description: 'Creates the same post on several channels at once: drafts, scheduled at a time or in the queue, or published now.',
  },
  operation: {
    inputFields: [
      { ...channelsField, helpText: 'One post is created on each channel.' },
      { key: 'content', label: 'Text', type: 'text', helpText: 'The same text goes to every channel.' },
      statusField,
      scheduleFields,
      mediaUrlsField,
      labelsField,
      {
        ...metaJsonField,
        helpText:
          'Advanced. One JSON object of network settings sent to every channel; each channel uses only the settings of its network. See [network settings](https://docs.trypost.it/api-reference/posts/create-posts-in-batch).',
      },
    ] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<PostBatchInput>): Promise<PostBatch> => {
      const body = batchBody(z, bundle.inputData);
      const posts = (await request<PostBatchResponse>(z, '/posts/batch', { method: 'POST', body })).posts.map(normalizePost);

      return { posts, post_ids: posts.map((post) => post.id).join(', ') };
    }),
    sample: postBatchSample,
  },
};
