import type { Bundle, ZObject } from 'zapier-platform-core';

import { found } from '@/fields.js';
import { request } from '@/request.js';
import { postDeletedSample } from '@/samples.js';
import { deliveredData, latestPosts, makePostHookTrigger, PAUSED_WEBHOOK_NOTE, subscribeHook, unsubscribeHook } from '@/triggers/postHook.js';
import type { PostDeletedEvent } from '@/types/post.js';
import type { Workspace } from '@/types/workspace.js';

export const postCreated = makePostHookTrigger({
  event: 'post.created',
  label: 'New Post',
  description: 'Triggers when a post is created in TryPost, including a post created already scheduled.',
});

export const postScheduled = makePostHookTrigger({
  event: 'post.scheduled',
  label: 'Post Scheduled',
  description:
    'Triggers when a post moves to scheduled, such as a draft being scheduled or a post being approved. A post created already scheduled triggers New Post instead, and changing the time of a scheduled post does not trigger.',
  listStatus: 'scheduled',
});

export const postUnscheduled = makePostHookTrigger({
  event: 'post.unscheduled',
  label: 'Post Unscheduled',
  description: 'Triggers when a scheduled post goes back to draft or is sent for approval.',
});

export const postPublished = makePostHookTrigger({
  event: 'post.published',
  label: 'Post Published',
  description: 'Triggers when a post is published on its network.',
  listStatus: 'published',
});

export const postFailed = makePostHookTrigger({
  event: 'post.failed',
  label: 'Post Failed',
  description: 'Triggers when a post fails to publish.',
  listStatus: 'failed',
});

export const postDeletedOnNetwork = makePostHookTrigger({
  event: 'post.deleted_on_network',
  label: 'Post Deleted on Network',
  description: 'Triggers when a published post is deleted on its network.',
});

export const postRestored = makePostHookTrigger({
  event: 'post.restored',
  label: 'Post Restored',
  description: 'Triggers when a post marked deleted on its network is seen there again.',
});

export const postDeleted = {
  key: 'post_deleted',
  noun: 'Post',
  display: {
    label: 'Post Deleted',
    description: `Triggers when a post is deleted in TryPost. Only the post ID is sent, so this trigger cannot be limited to one channel. ${PAUSED_WEBHOOK_NOTE}`,
  },
  operation: {
    type: 'hook' as const,
    performSubscribe: subscribeHook('post.deleted'),
    performUnsubscribe: unsubscribeHook,
    perform: async (_z: ZObject, bundle: Bundle): Promise<PostDeletedEvent[]> => {
      const data = deliveredData<PostDeletedEvent>(bundle, 'post.deleted');

      return found(data, (event) => ({ id: event.id, workspace_id: event.workspace_id }));
    },
    performList: async (z: ZObject): Promise<PostDeletedEvent[]> => {
      const [posts, workspace] = await Promise.all([latestPosts(z), request<Workspace>(z, '/workspace')]);

      return posts.map((post) => ({ id: post.id, workspace_id: workspace.id }));
    },
    sample: postDeletedSample,
  },
};

export const postHookTriggers = [postCreated, postScheduled, postUnscheduled, postPublished, postFailed, postDeletedOnNetwork, postRestored];

export const hookTriggers = [...postHookTriggers, postDeleted];
