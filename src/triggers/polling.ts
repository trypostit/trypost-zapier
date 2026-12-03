import type { ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { fetchAllPages } from '@/fields.js';
import { normalizeAccount, normalizeIdea, normalizePost, toIso } from '@/normalize.js';
import { accountSample, ideaSample, postSample } from '@/samples.js';
import type { Paginated } from '@/types/api.js';
import type { ApiIdea, Idea } from '@/types/idea.js';
import type { ApiPost, PostAwaitingApproval } from '@/types/post.js';
import type { ApiSocialAccount, SocialAccount } from '@/types/socialAccount.js';

export const awaitingApproval = (raw: ApiPost): PostAwaitingApproval => {
  const requestedAt = toIso(raw.approval_requested_at);

  return { ...normalizePost(raw), id: `${raw.id}:${requestedAt ?? ''}`, post_id: raw.id, approval_requested_at: requestedAt };
};

export const newIdea = {
  key: 'new_idea',
  noun: 'Idea',
  display: { label: 'New Idea', description: 'Triggers when an idea is added in TryPost.' },
  operation: {
    perform: async (z: ZObject): Promise<Idea[]> => {
      const response = await z.request({ url: apiUrl('/ideas'), params: { page: 1 } });

      return (response.data as Paginated<ApiIdea>).data.map(normalizeIdea);
    },
    sample: ideaSample,
  },
};

export const postAwaitingApproval = {
  key: 'post_awaiting_approval',
  noun: 'Post',
  display: {
    label: 'New Post Awaiting Approval',
    description: 'Triggers when a post is sent for approval, including a post sent for approval again.',
  },
  operation: {
    perform: async (z: ZObject): Promise<PostAwaitingApproval[]> =>
      (await fetchAllPages<ApiPost>(z, '/posts', { status: 'pending_approval' })).map(awaitingApproval),
    sample: { ...postSample, id: `${postSample.id}:2026-12-04T09:00:00.000Z`, post_id: postSample.id, status: 'pending_approval', approval_requested_at: '2026-12-04T09:00:00.000Z' },
  },
};

export const newSocialAccount = {
  key: 'new_social_account',
  noun: 'Social Account',
  display: { label: 'New Social Account', description: 'Triggers when a social account is connected in TryPost.' },
  operation: {
    perform: async (z: ZObject): Promise<SocialAccount[]> =>
      (await fetchAllPages<ApiSocialAccount>(z, '/social-accounts')).map(normalizeAccount),
    sample: accountSample,
  },
};

export const pollingTriggers = [newIdea, postAwaitingApproval, newSocialAccount];
