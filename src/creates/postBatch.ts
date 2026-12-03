import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { channelField, labelsField, mediaUrlsField, metaJsonField } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { postSample } from '@/samples.js';
import { buildPostBody, scheduleFields, statusField } from '@/creates/post.js';
import type { ApiRecord } from '@/types/api.js';
import type { PostBatchResponse } from '@/types/post.js';


export const createPostsBatch = {
  key: 'create_posts_batch',
  noun: 'Post',
  display: {
    label: 'Create Posts on Several Channels',
    description: 'Creates the same post on several channels at once: drafts, scheduled at a time or in the queue, or published now.',
  },
  operation: {
    inputFields: [
      {
        ...channelField,
        key: 'social_account_ids',
        label: 'Channels',
        list: true,
        altersDynamicFields: false,
        helpText: 'One post is created on each channel.',
      },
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
    ] as InputField[],
    perform: async (z: ZObject, bundle: Bundle) => {
      const { meta, ...shared } = buildPostBody(z, bundle.inputData);
      const accountIds = (bundle.inputData.social_account_ids ?? []) as string[];
      const destinations = accountIds.map((id) => (meta ? { social_account_id: id, meta } : { social_account_id: id }));

      const response = await z.request({
        url: apiUrl('/posts/batch'),
        method: 'POST',
        body: { ...shared, destinations },
      });
      const posts = ((response.data as PostBatchResponse).posts ?? []).map(normalizePost);

      return { posts, post_ids: posts.map((post) => post.id).join(', ') };
    },
    sample: { posts: [postSample], post_ids: postSample.id },
  },
};
