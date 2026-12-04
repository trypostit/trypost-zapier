import type { ApiIdea } from '@/types/idea.js';
import type { ApiLabel } from '@/types/label.js';
import type { ApiPostNote } from '@/types/note.js';
import type { ApiPost } from '@/types/post.js';
import type { ApiSocialAccount } from '@/types/socialAccount.js';

export const CHANNEL_ID = '9c1d2e3f-4a5b-4c6d-8e7f-0a1b2c3d4e5f';

export const OTHER_CHANNEL_ID = '9c1d2e3f-4a5b-4c6d-8e7f-0a1b2c3d4e60';

export const restLabel: ApiLabel = { id: 'l1', name: 'Launch', color: '#FF0000', created_at: '2026-12-01 10:00:00', updated_at: '2026-12-01 10:00:00' };

export const restAccount: ApiSocialAccount = {
  id: 'a2',
  platform: 'x',
  display_name: 'Acme',
  username: 'acme',
  status: 'connected',
  has_posting_schedule: true,
  timezone: 'America/New_York',
};

export const webhookPost: ApiPost = {
  id: 'p1',
  workspace_id: 'w1',
  user_id: 'u1',
  status: 'scheduled',
  created_via: 'api',
  content: '<p>Launch day &amp; more</p><p>See you</p>',
  scheduled_at: '2026-12-10T15:00:00+00:00',
  published_at: null,
  created_at: '2026-12-03T10:00:00+00:00',
  updated_at: '2026-12-03T10:05:00+00:00',
  author: { id: 'u1', name: 'Jane Cooper' },
  workspace: { id: 'w1', name: 'Acme' },
  labels: [
    { id: 'l1', name: 'Launch', color: '#FF0000' },
    { id: 'l2', name: 'Blog', color: '#00FF00' },
  ],
  media: [],
  publish_status: 'pending',
  social_account_id: 'a1',
  platform: 'linkedin',
  content_type: 'linkedin_post',
  platform_post_id: null,
  platform_url: 'https://linkedin.com/p/1',
  error_message: null,
  display_name: 'Acme Inc',
  display_username: 'acme',
  display_avatar: null,
  meta: {},
  social_account: { id: 'a1', platform: 'linkedin', display_name: 'Acme Inc', username: 'acme', status: 'connected' },
};

export const restPost: ApiPost = {
  id: 'p2',
  post_group_id: 'g1',
  author: { id: 'u1', name: 'Jane Cooper' },
  content: '<p>Hello</p>',
  media: [],
  status: 'published',
  schedule_mode: 'custom',
  scheduled_at: '2026-12-10 15:00:00',
  published_at: '2026-12-10 15:00:05',
  approval_requested_by: null,
  approval_requested_at: null,
  approved_by: null,
  approved_at: null,
  recurrence: null,
  origin: 'trypost',
  publish_status: 'published',
  platform: 'x',
  content_type: 'x_post',
  meta: {},
  platform_url: 'https://x.com/acme/status/1',
  error_message: null,
  display_name: 'Acme',
  display_username: 'acme',
  display_avatar: null,
  social_account: restAccount,
  labels: [restLabel],
  created_at: '2026-12-03 10:00:00',
  updated_at: '2026-12-03 10:05:00',
};

export const restIdea: ApiIdea = {
  id: 'i1',
  idea_stage_id: 's1',
  title: 'Holiday campaign',
  body: '<p>Ideas</p>',
  position: 0,
  media: [],
  labels: [{ id: 'l1', name: 'Launch', color: '#FF0000' }],
  created_at: '2026-12-03 10:00:00',
  updated_at: '2026-12-03 10:00:00',
};

export const restNote: ApiPostNote = {
  id: 'n1',
  post_id: 'p2',
  body: 'Looks good',
  author: { id: 'u1', name: 'Jane Cooper' },
  created_at: '2026-12-03 10:00:00',
};

export const pendingPost: ApiPost = { ...restPost, id: 'p5', status: 'pending_approval', approval_requested_at: '2026-12-04 09:00:00' };
