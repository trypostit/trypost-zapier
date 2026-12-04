import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { filled, filledList, invalidData, labelsField, mediaUrlsField, metaJsonField, postIdField, scheduleFields, statusField } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { request } from '@/request.js';
import { deletedPostSample, postSample } from '@/samples.js';
import { buildPostBody } from '@/creates/post.js';
import { withInput } from '@/bundle.js';
import type { Deleted } from '@/types/api.js';
import type {
  ApiPost,
  AttachedMedia,
  AttachMediaInput,
  AttachMediaRequestBody,
  AttachMediaResponse,
  MediaFailure,
  Post,
  PostIdInput,
  UpdatePostInput,
} from '@/types/post.js';

const MAX_MEDIA_URLS = 10;

const failureList = (failures: MediaFailure[]): string => failures.map((failure) => `${failure.url}: ${failure.message}`).join('\n');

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
      { key: 'content_type', label: 'Post Type', helpText: "A post type of the post's network, such as `instagram_reel`." },
      { ...mediaUrlsField, helpText: 'Replaces the media of the post.' },
      { ...labelsField, helpText: 'Replaces the labels of the post.' },
      metaJsonField,
    ] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<UpdatePostInput>): Promise<Post> => {
      const { post_id: postId, ...input } = bundle.inputData;

      return normalizePost(await request<ApiPost>(z, `/posts/${postId}`, { method: 'PUT', body: buildPostBody(z, input) }));
    }),
    sample: postSample,
  },
};

export const deletePost = {
  key: 'delete_post',
  noun: 'Post',
  display: { label: 'Delete Post', description: 'Deletes a post from TryPost.' },
  operation: {
    inputFields: [postIdField],
    perform: withInput(async (z: ZObject, bundle: Bundle<PostIdInput>): Promise<Deleted> => {
      await request<unknown>(z, `/posts/${bundle.inputData.post_id}`, { method: 'DELETE' });

      return { id: bundle.inputData.post_id, deleted: true };
    }),
    sample: deletedPostSample,
  },
};

export const attachMedia = {
  key: 'attach_media',
  noun: 'Post',
  display: { label: 'Attach Media to Post', description: 'Adds images, videos or PDFs from public URLs to a post.' },
  operation: {
    inputFields: [
      postIdField,
      { ...mediaUrlsField, required: true, helpText: 'Up to 10 public URLs, added after the media the post already has.' },
    ] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<AttachMediaInput>): Promise<AttachedMedia> => {
      const urls = filledList(bundle.inputData.media_urls);

      if (!filled(urls)) {
        throw invalidData(z, 'Add at least one media URL.');
      }

      if (urls.length > MAX_MEDIA_URLS) {
        throw invalidData(z, `Attach at most ${MAX_MEDIA_URLS} media URLs at once.`);
      }

      const body: AttachMediaRequestBody = { urls: urls.map((url) => ({ url })) };
      const response = await request<AttachMediaResponse>(z, `/posts/${bundle.inputData.post_id}/media/from-url`, { method: 'POST', body });

      if (response.attached_count === 0 && filled(response.failures)) {
        throw new z.errors.Error(failureList(response.failures), 'MediaFailed', 422);
      }

      return { ...normalizePost(response.post), attached_count: response.attached_count, failed_urls: response.failed_urls, failures: response.failures };
    }),
    sample: { ...postSample, attached_count: 1, failed_urls: [], failures: [] } satisfies AttachedMedia,
  },
};
