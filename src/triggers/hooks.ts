import type { Bundle, ZObject } from 'zapier-platform-core';

import { latestPosts, makePostHookTrigger, subscribeHook, unsubscribeHook, verifiedBody } from '@/triggers/postHook.js';
import { withInput } from '@/bundle.js';
import type { DeletedPost } from '@/types/post.js';
import type { ChannelFilterInput } from '@/types/webhook.js';

export const postCreated = makePostHookTrigger({
  key: 'post_created',
  event: 'post.created',
  label: 'New Post',
  description: 'Triggers when a post is created in TryPost.',
});

export const postScheduled = makePostHookTrigger({
  key: 'post_scheduled',
  event: 'post.scheduled',
  label: 'Post Scheduled',
  description: 'Triggers when a post is scheduled, and again each time it is rescheduled.',
  sampleStatus: 'scheduled',
});

export const postUnscheduled = makePostHookTrigger({
  key: 'post_unscheduled',
  event: 'post.unscheduled',
  label: 'Post Unscheduled',
  description: 'Triggers when a scheduled post goes back to draft.',
});

export const postPublished = makePostHookTrigger({
  key: 'post_published',
  event: 'post.published',
  label: 'Post Published',
  description: 'Triggers when a post is published on its network.',
  sampleStatus: 'published',
});

export const postFailed = makePostHookTrigger({
  key: 'post_failed',
  event: 'post.failed',
  label: 'Post Failed',
  description: 'Triggers when a post fails to publish.',
  sampleStatus: 'failed',
});

export const postDeletedOnNetwork = makePostHookTrigger({
  key: 'post_deleted_on_network',
  event: 'post.deleted_on_network',
  label: 'Post Deleted on Network',
  description: 'Triggers when a published post is deleted on its network.',
});

export const postRestored = makePostHookTrigger({
  key: 'post_restored',
  event: 'post.restored',
  label: 'Post Restored',
  description: 'Triggers when a post marked deleted on its network is seen there again.',
});

const deletedSample: DeletedPost = { id: '9d3c1f2a-6b4e-4c8a-9f1e-2a7b5c8d0e41', workspace_id: '9a0b1c2d-3e4f-4a5b-8c6d-7e8f9a0b1c2d' };

export const postDeleted = {
  key: 'post_deleted',
  noun: 'Post',
  display: {
    label: 'Post Deleted',
    description:
      'Triggers when a post is deleted in TryPost. Only the post ID is sent. If TryPost pauses the webhook after repeated failed deliveries, turn the Zap off and on again.',
  },
  operation: {
    type: 'hook' as const,
    performSubscribe: subscribeHook('post.deleted'),
    performUnsubscribe: unsubscribeHook,
    perform: withInput(async (_z: ZObject, bundle: Bundle<ChannelFilterInput>): Promise<DeletedPost[]> => {
      const body = verifiedBody<DeletedPost>(bundle);

      if (!body || body.type !== 'post.deleted') {
        return [];
      }

      return [{ id: body.data.id, workspace_id: body.data.workspace_id }];
    }),
    performList: async (z: ZObject): Promise<DeletedPost[]> =>
      (await latestPosts(z)).map((post) => ({ id: post.id, workspace_id: post.workspace_id ?? deletedSample.workspace_id })),
    sample: deletedSample,
  },
};

export const hookTriggers = [
  postCreated,
  postScheduled,
  postUnscheduled,
  postPublished,
  postFailed,
  postDeleted,
  postDeletedOnNetwork,
  postRestored,
];
