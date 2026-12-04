import type { ApiPostMetrics, ApiWorkspaceAnalytics, PostMetrics, WorkspaceAnalytics } from '@/types/analytics.js';
import type { ApiIdea, Idea } from '@/types/idea.js';
import type { ApiLabel, Label, LabelRef } from '@/types/label.js';
import type { ApiPostNote, Note } from '@/types/note.js';
import type { ApiPost, Post, PostAwaitingApproval } from '@/types/post.js';
import type { ApiSocialAccount, SocialAccount } from '@/types/socialAccount.js';

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

const ENTITY = /&(?:([a-z]+)|#(\d+)|#x([0-9a-f]+));/gi;

const API_DATE_TIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

export const SNAPSHOT_COUNTS = [
  'reactions_count',
  'comments_count',
  'shares_count',
  'saves_count',
  'views_count',
  'impressions_count',
  'reach_count',
  'engagement_count',
  'exposure_count',
] as const;

const decodeEntity = (entity: string, name?: string, decimal?: string, hex?: string): string => {
  if (decimal !== undefined) {
    return String.fromCodePoint(Number(decimal));
  }

  if (hex !== undefined) {
    return String.fromCodePoint(Number.parseInt(hex, 16));
  }

  return NAMED_ENTITIES[name?.toLowerCase() ?? ''] ?? entity;
};

export const toIso = (value: string | null | undefined): string | null => {
  if (!value) {
    return null;
  }

  const withZone = API_DATE_TIME.test(value) ? `${value.replace(' ', 'T')}Z` : value;

  return new Date(withZone).toISOString();
};

export const htmlToText = (html: string | null | undefined): string => {
  if (!html) {
    return '';
  }

  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(ENTITY, decodeEntity)
    .trim();
};

const labelRefs = (labels: ApiLabel[] | undefined): LabelRef[] => (labels ?? []).map((label) => ({ id: label.id, name: label.name }));

const labelNames = (labels: LabelRef[]): string => labels.map((label) => label.name).join(', ');

const metricNumber = (value: unknown): number | null => (typeof value === 'number' ? value : null);

export const normalizePost = (raw: ApiPost): Post => {
  const account = raw.social_account ?? null;
  const labels = labelRefs(raw.labels);

  return {
    id: raw.id,
    status: raw.status,
    publish_status: raw.publish_status,
    content: raw.content ?? '',
    content_text: htmlToText(raw.content),
    content_type: raw.content_type,
    channel_id: account?.id ?? raw.social_account_id ?? null,
    network: account?.platform ?? raw.platform,
    channel_name: account?.display_name ?? raw.display_name,
    channel_username: account?.username ?? raw.display_username,
    scheduled_at: toIso(raw.scheduled_at),
    published_at: toIso(raw.published_at),
    permalink: raw.platform_url,
    error_message: raw.error_message,
    labels,
    label_names: labelNames(labels),
    author_name: raw.author?.name ?? null,
    created_at: toIso(raw.created_at),
    updated_at: toIso(raw.updated_at),
  };
};

export const normalizeAwaitingApproval = (raw: ApiPost): PostAwaitingApproval => ({
  ...normalizePost(raw),
  approval_requested_at: toIso(raw.approval_requested_at),
});

export const normalizeIdea = (raw: ApiIdea): Idea => {
  const labels = labelRefs(raw.labels);

  return {
    id: raw.id,
    title: raw.title,
    body: raw.body,
    idea_stage_id: raw.idea_stage_id,
    labels,
    label_names: labelNames(labels),
    created_at: toIso(raw.created_at),
    updated_at: toIso(raw.updated_at),
  };
};

export const normalizeAccount = (raw: ApiSocialAccount): SocialAccount => ({
  id: raw.id,
  network: raw.platform,
  name: raw.display_name,
  username: raw.username,
  status: raw.status,
  has_posting_schedule: raw.has_posting_schedule ?? null,
  timezone: raw.timezone ?? null,
});

export const normalizeLabel = (raw: ApiLabel): Label => ({ id: raw.id, name: raw.name, color: raw.color });

export const normalizeNote = (raw: ApiPostNote): Note => ({
  id: raw.id,
  post_id: raw.post_id,
  body: raw.body,
  author_name: raw.author?.name ?? null,
  created_at: toIso(raw.created_at),
});

const emptySnapshotCounts = (): PostMetrics => Object.fromEntries(SNAPSHOT_COUNTS.map((key) => [key, null]));

export const normalizePostMetrics = (raw: ApiPostMetrics): PostMetrics => {
  const { metrics } = raw;
  const post: PostMetrics = { post_id: raw.post_id, network: raw.platform, publish_status: raw.publish_status, permalink: raw.platform_url };

  if ('unsupported' in metrics) {
    return { ...post, available: false, reason: metrics.reason, ...emptySnapshotCounts() };
  }

  const output: PostMetrics = { ...post, available: true, reason: null };
  const snapshot = metrics.snapshot ?? {};

  for (const key of SNAPSHOT_COUNTS) {
    output[key] = metricNumber(snapshot[key]);
  }

  for (const [name, metric] of Object.entries(metrics.metrics)) {
    output[name] = metricNumber(metric.value);
  }

  return output;
};

export const normalizeAnalytics = (raw: ApiWorkspaceAnalytics): WorkspaceAnalytics => {
  const output: WorkspaceAnalytics = { start: raw.range.start, end: raw.range.end };

  for (const [name, entry] of Object.entries(raw.summary)) {
    output[`${name}_value`] = entry.value;
    output[`${name}_previous`] = entry.previous;
    output[`${name}_change`] = entry.change;
  }

  output.top_posts = raw.top_posts;

  return output;
};
