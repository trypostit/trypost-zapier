import {
  normalizeAccount,
  normalizeAnalytics,
  normalizeAwaitingApproval,
  normalizeIdea,
  normalizeLabel,
  normalizeNote,
  normalizePost,
  normalizePostMetrics,
} from '@/normalize.js';
import type { Deleted } from '@/types/api.js';
import type { MetricComparison } from '@/types/analytics.js';
import type { DropdownOption } from '@/types/dropdown.js';
import type { ApiLabel } from '@/types/label.js';
import type { ApiPost, AttachedMedia, PostBatch, PostDeletedEvent } from '@/types/post.js';
import type { ApiSocialAccount } from '@/types/socialAccount.js';

const SUMMARY_METRICS = [
  'posts',
  'followers',
  'net_followers',
  'reactions',
  'comments',
  'engagement_rate',
  'views',
  'impressions',
  'clicks',
  'reposts',
  'quotes',
  'reach',
  'shares',
  'saves',
  'watch_time_minutes',
  'average_watch_time_seconds',
  'follows_gained',
];

const account: ApiSocialAccount = {
  id: '9c1d2e3f-4a5b-4c6d-8e7f-0a1b2c3d4e5f',
  platform: 'linkedin',
  display_name: 'Acme Inc',
  username: 'acme',
  status: 'connected',
  has_posting_schedule: true,
  timezone: 'America/New_York',
};

const label: ApiLabel = { id: '9d0e1f2a-3b4c-4d5e-8f6a-7b8c9d0e1f2a', name: 'Launch', color: '#6366F1' };

const post: ApiPost = {
  id: '9d3c1f2a-6b4e-4c8a-9f1e-2a7b5c8d0e41',
  status: 'published',
  publish_status: 'published',
  content: '<p>We just shipped our new scheduler.</p>',
  content_type: 'linkedin_post',
  media: [],
  meta: {},
  platform: 'linkedin',
  social_account: account,
  scheduled_at: '2026-12-10T15:00:00+00:00',
  published_at: '2026-12-10T15:00:04+00:00',
  display_name: 'Acme Inc',
  display_username: 'acme',
  display_avatar: null,
  platform_url: 'https://www.linkedin.com/feed/update/urn:li:share:7000000000000000000',
  error_message: null,
  labels: [label],
  author: { id: '9b1e2d3c-4f5a-4b6c-8d7e-9f0a1b2c3d4e', name: 'Jane Cooper' },
  created_at: '2026-12-03T10:00:00+00:00',
  updated_at: '2026-12-10T15:00:04+00:00',
};

export const postSample = normalizePost(post);

export const rejectedPostSample = normalizePost({ ...post, status: 'draft', publish_status: 'pending', published_at: null, platform_url: null });

export const postBatchSample: PostBatch = { posts: [postSample], post_ids: postSample.id };

export const attachedMediaSample: AttachedMedia = { ...postSample, attached_count: 1, failed_urls: [], failures: [] };

export const postAwaitingApprovalSample = normalizeAwaitingApproval({
  ...post,
  status: 'pending_approval',
  publish_status: 'pending',
  published_at: null,
  platform_url: null,
  approval_requested_at: '2026-12-04 09:00:00',
});

export const postDeletedSample: PostDeletedEvent = { id: post.id, workspace_id: '9a0b1c2d-3e4f-4a5b-8c6d-7e8f9a0b1c2d' };

export const deletedPostSample: Deleted = { id: post.id, deleted: true };

export const ideaSample = normalizeIdea({
  id: '9e2f3a4b-5c6d-4e7f-8a9b-0c1d2e3f4a5b',
  idea_stage_id: '9f3a4b5c-6d7e-4f8a-9b0c-1d2e3f4a5b6c',
  title: 'Holiday campaign',
  body: '<p>Three posts for the week before the holidays.</p>',
  position: 0,
  media: [],
  labels: [label],
  created_at: '2026-12-03 10:00:00',
  updated_at: '2026-12-03 10:00:00',
});

export const deletedIdeaSample: Deleted = { id: ideaSample.id, deleted: true };

export const accountSample = normalizeAccount(account);

export const labelSample = normalizeLabel(label);

export const noteSample = normalizeNote({
  id: '9a1b2c3d-4e5f-4a6b-8c7d-8e9f0a1b2c3d',
  post_id: post.id,
  body: 'Looks good to me.',
  author: { id: '9b1e2d3c-4f5a-4b6c-8d7e-9f0a1b2c3d4e', name: 'Jane Cooper' },
  created_at: '2026-12-03 10:00:00',
});

export const postMetricsSample = normalizePostMetrics({
  post_id: post.id,
  platform: 'linkedin',
  publish_status: 'published',
  platform_url: post.platform_url,
  metrics: {
    available: true,
    reason: null,
    snapshot: { reactions_count: 42, comments_count: 5, impressions_count: 3120 },
    metrics: { impressions: { value: 3120 } },
  },
});

const emptyComparison: MetricComparison = { value: 0, previous: 0, change: 0 };

export const analyticsSample = normalizeAnalytics({
  range: { start: '2026-10-02', end: '2026-10-08' },
  summary: Object.fromEntries(SUMMARY_METRICS.map((name) => [name, emptyComparison])),
  top_posts: {},
});

export const dropdownSample = (noun: string): DropdownOption => ({ id: '1', name: noun });
