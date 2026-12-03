import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { channelField, filledList, labelsField, mediaUrlsField, metaJsonField } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { postSample } from '@/samples.js';
import { buildPostBody, scheduleFields, statusField } from '@/creates/post.js';
import { withInput } from '@/bundle.js';
import type { PostBatch, PostBatchInput, PostBatchRequestBody, PostBatchResponse, PostDestination } from '@/types/post.js';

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
    ] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<PostBatchInput>): Promise<PostBatch> => {
      const { social_account_ids: selectedAccountIds, ...input } = bundle.inputData;
      const accountIds = filledList(selectedAccountIds);
      const { meta, ...shared } = buildPostBody(z, input);
      const destinations = accountIds.map((id): PostDestination => (meta ? { social_account_id: id, meta } : { social_account_id: id }));
      const body: PostBatchRequestBody = { ...shared, destinations };

      const response = await z.request({ url: apiUrl('/posts/batch'), method: 'POST', body });
      const posts = (response.data as PostBatchResponse).posts.map(normalizePost);

      return { posts, post_ids: posts.map((post) => post.id).join(', ') };
    }),
    sample: { posts: [postSample], post_ids: postSample.id },
  },
};
