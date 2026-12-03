import type { JsonObject } from '@/types/api.js';
import type { Platform } from '@/types/socialAccount.js';

export type ApiMetric = { value: number | null };

export type ApiPublicationAnalytics = {
  available: boolean;
  reason: string | null;
  snapshot: Record<string, unknown> | null;
  metrics: Record<string, ApiMetric> | ApiMetric[];
};

export type ApiPostMetrics = {
  post_id: string;
  platform: Platform | null;
  publish_status: string;
  platform_url: string | null;
  metrics: ApiPublicationAnalytics;
};

export type MetricValue = string | number | boolean | null;

export type PostMetrics = Record<string, MetricValue>;

export type MetricComparison = { value: number | null; previous: number | null; change: number | null };

export type ApiWorkspaceAnalytics = {
  range: { start: string; end: string };
  summary: Record<string, MetricComparison>;
  top_posts: JsonObject;
};

export type WorkspaceAnalytics = Record<string, MetricValue | JsonObject>;

export type AnalyticsRange = '7d' | '30d' | 'mtd' | 'custom';

export type WorkspaceAnalyticsInput = {
  range?: AnalyticsRange;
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
