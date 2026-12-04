import type { PlainOutputField, ZObject } from 'zapier-platform-core';

import { normalizeAccount, normalizeAwaitingApproval, normalizeIdea } from '@/normalize.js';
import { fetchAllPages, fetchPage } from '@/request.js';
import { accountSample, ideaSample, postAwaitingApprovalSample } from '@/samples.js';
import type { ApiIdea, Idea } from '@/types/idea.js';
import type { ApiPost, PostAwaitingApproval } from '@/types/post.js';
import type { ApiSocialAccount, SocialAccount } from '@/types/socialAccount.js';

export const newIdea = {
  key: 'new_idea',
  noun: 'Idea',
  display: { label: 'New Idea', description: 'Triggers when an idea is added in TryPost.' },
  operation: {
    perform: async (z: ZObject): Promise<Idea[]> => (await fetchPage<ApiIdea>(z, '/ideas', { page: 1 })).data.map(normalizeIdea),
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
      (await fetchAllPages<ApiPost>(z, '/posts', { status: 'pending_approval' })).map(normalizeAwaitingApproval),
    outputFields: [
      { key: 'id', label: 'Post ID', primary: true },
      { key: 'approval_requested_at', label: 'Approval Requested At', type: 'datetime', primary: true },
    ] satisfies PlainOutputField[],
    sample: postAwaitingApprovalSample,
  },
};

export const newSocialAccount = {
  key: 'new_social_account',
  noun: 'Social Account',
  display: { label: 'New Social Account', description: 'Triggers when a social account is connected in TryPost.' },
  operation: {
    perform: async (z: ZObject): Promise<SocialAccount[]> => (await fetchAllPages<ApiSocialAccount>(z, '/social-accounts')).map(normalizeAccount),
    sample: accountSample,
  },
};

export const pollingTriggers = [newIdea, postAwaitingApproval, newSocialAccount];
