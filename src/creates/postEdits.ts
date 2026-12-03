import type { Bundle, InputField, PlainInputField, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { labelsField, mediaUrlsField, metaJsonField } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { postSample } from '@/samples.js';
import { buildPostBody, scheduleFields, statusField } from '@/creates/post.js';
import type { ApiRecord } from '@/types/api.js';

const MAX_MEDIA_URLS = 10;

export const postIdField: PlainInputField = {
  key: 'post_id',
  label: 'Post ID',
  required: true,
  dynamic: 'post_list.id.name',
  search: 'find_post.id',
  helpText: 'Pick a post, or use the ID from a TryPost trigger or the Find Post search.',
};

export const updatePost = {
  key: 'update_post',
  noun: 'Post',
  display: { label: 'Update Post', description: 'Changes the text, time, media, labels or settings of a post. Empty fields are left as they are.' },
  operation: {
    inputFields: [
      postIdField,
      { key: 'content', label: 'Text', type: 'text' },
      { ...statusField, required: false, default: undefined },
      scheduleFields,
      { key: 'content_type', label: 'Post Type', helpText: 'A post type of the post\'s network, such as `instagram_reel`.' },
      { ...mediaUrlsField, helpText: 'Replaces the media of the post.' },
      { ...labelsField, helpText: 'Replaces the labels of the post.' },
      metaJsonField,
    ] as InputField[],
    perform: async (z: ZObject, bundle: Bundle) => {
      const { post_id: postId, ...fields } = bundle.inputData as ApiRecord;
      const response = await z.request({ url: apiUrl(`/posts/${postId}`), method: 'PUT', body: buildPostBody(z, fields) });

      return normalizePost(response.data as ApiRecord);
    },
    sample: postSample,
  },
};

export const deletePost = {
  key: 'delete_post',
  noun: 'Post',
  display: { label: 'Delete Post', description: 'Deletes a post from TryPost.' },
  operation: {
    inputFields: [postIdField],
    perform: async (z: ZObject, bundle: Bundle) => {
      await z.request({ url: apiUrl(`/posts/${bundle.inputData.post_id}`), method: 'DELETE' });

      return { id: bundle.inputData.post_id, deleted: true };
    },
    sample: { id: postSample.id, deleted: true },
  },
};

export const attachMedia = {
  key: 'attach_media',
  noun: 'Post',
  display: { label: 'Attach Media to Post', description: 'Adds images, videos or PDFs from public URLs to a post.' },
  operation: {
    inputFields: [postIdField, { ...mediaUrlsField, required: true, helpText: 'Up to 10 public URLs, added after the media the post already has.' }],
    perform: async (z: ZObject, bundle: Bundle) => {
      const urls = (bundle.inputData.media_urls ?? []) as string[];

      if (urls.length > MAX_MEDIA_URLS) {
        throw new z.errors.Error(`Attach at most ${MAX_MEDIA_URLS} media URLs at once.`, 'InvalidData', 400);
      }

      const response = await z.request({
        url: apiUrl(`/posts/${bundle.inputData.post_id}/media/from-url`),
        method: 'POST',
        body: { urls: urls.map((url) => ({ url })) },
      });
      const { post, attached_count: attachedCount } = response.data as ApiRecord;

      return { ...normalizePost(post), attached_count: attachedCount };
    },
    sample: { ...postSample, attached_count: 1 },
  },
};
