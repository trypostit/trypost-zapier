import type { SNAPSHOT_COUNTS } from '@/normalize.js';
import type { Blankable, JsonObject } from '@/types/api.js';
import type { PublishStatus } from '@/types/post.js';
import type { Platform } from '@/types/socialAccount.js';

export type ApiMetric = { value: number | null };

export type SnapshotCount = (typeof SNAPSHOT_COUNTS)[number];

export type MetricsSnapshot = Partial<Record<SnapshotCount, number | null>>;

export type AvailableMetrics = {
  available: true;
  reason: null;
  snapshot: MetricsSnapshot | null;
  metrics: Record<string, ApiMetric> | ApiMetric[];
};

export type UnavailableMetrics = { unsupported: true; reason: string | null };

/** TryPost answers `{ unsupported, reason }` in place of the metrics of a post it has none for. */
export type ApiPublicationAnalytics = AvailableMetrics | UnavailableMetrics;

export type ApiPostMetrics = {
  post_id: string;
  platform: Platform | null;
  publish_status: PublishStatus;
  platform_url: string | null;
  metrics: ApiPublicationAnalytics;
};

export type MetricValue = string | number | boolean | null;

export type PostMetrics = Record<string, MetricValue>;

export type MetricComparison = { value: number | null; previous: number | null; change: number | null };

export type DateRange = { start: string; end: string };

export type ApiWorkspaceAnalytics = {
  range: DateRange;
  summary: Record<string, MetricComparison>;
  top_posts: JsonObject;
};

export type WorkspaceAnalytics = Record<string, MetricValue | JsonObject>;

export type AnalyticsRange = '7d' | '30d' | 'mtd' | 'custom';

export type WorkspaceAnalyticsInput = {
  range?: Blankable<AnalyticsRange>;
  start?: string;
  end?: string;
  channel_ids?: readonly string[];
  label_ids?: readonly string[];
};

export type AnalyticsParams = {
  range: AnalyticsRange;
  start?: string;
  end?: string;
  'channels[]'?: readonly string[];
  'labels[]'?: readonly string[];
};
