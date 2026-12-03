import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { channelField, filled, labelsField } from '@/fields.js';
import { postIdField } from '@/creates/postEdits.js';
import type { ApiRecord } from '@/types/api.js';

const SNAPSHOT_COUNTS = [
  'reactions_count',
  'comments_count',
  'shares_count',
  'saves_count',
  'views_count',
  'impressions_count',
  'reach_count',
  'engagement_count',
  'exposure_count',
];

const SUMMARY_METRICS = ['posts', 'followers', 'net_followers', 'reactions', 'comments', 'engagement_rate', 'views', 'impressions', 'clicks', 'reposts', 'quotes', 'reach', 'shares', 'saves', 'watch_time_minutes', 'average_watch_time_seconds', 'follows_gained'];

export const flattenPostMetrics = (raw: ApiRecord): ApiRecord => {
  const metrics = raw.metrics ?? {};
  const snapshot = metrics.snapshot ?? {};
  const output: ApiRecord = {
    post_id: raw.post_id,
    network: raw.platform ?? null,
    publish_status: raw.publish_status ?? null,
    permalink: raw.platform_url ?? null,
    available: metrics.available ?? false,
    reason: metrics.reason ?? null,
  };

  for (const key of SNAPSHOT_COUNTS) {
    output[key] = snapshot[key] ?? null;
  }

  for (const [name, metric] of Object.entries((metrics.metrics ?? {}) as ApiRecord)) {
    output[name] = metric?.value ?? null;
  }

  return output;
};

export const flattenAnalytics = (raw: ApiRecord): ApiRecord => {
  const output: ApiRecord = { start: raw.range?.start ?? null, end: raw.range?.end ?? null };

  for (const [name, entry] of Object.entries((raw.summary ?? {}) as ApiRecord)) {
    output[`${name}_value`] = entry?.value ?? null;
    output[`${name}_previous`] = entry?.previous ?? null;
    output[`${name}_change`] = entry?.change ?? null;
  }

  output.top_posts = raw.top_posts ?? {};

  return output;
};

const toDate = (value: unknown): string => {
  const text = String(value);

  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : new Date(text).toISOString().slice(0, 10);
};

export const getPostMetrics = {
  key: 'get_post_metrics',
  noun: 'Post Metrics',
  display: { label: 'Get Post Metrics', description: 'Gets the latest metrics of a published post, such as impressions, reactions and comments.' },
  operation: {
    inputFields: [postIdField],
    perform: async (z: ZObject, bundle: Bundle) => {
      const response = await z.request({ url: apiUrl(`/posts/${bundle.inputData.post_id}/metrics`) });

      return flattenPostMetrics(response.data as ApiRecord);
    },
    sample: {
      post_id: '9d3c1f2a-6b4e-4c8a-9f1e-2a7b5c8d0e41',
      network: 'x',
      publish_status: 'published',
      permalink: 'https://x.com/trypostit/status/1843921066571337728',
      available: true,
      reason: null,
      ...Object.fromEntries(SNAPSHOT_COUNTS.map((key) => [key, null])),
      reactions_count: 42,
      comments_count: 5,
      impressions_count: 3120,
      impressions: 3120,
    },
  },
};

export const getWorkspaceAnalytics = {
  key: 'get_workspace_analytics',
  noun: 'Analytics Report',
  display: {
    label: 'Get Workspace Analytics',
    description: 'Gets the analytics of the workspace for a period, compared with the period before. Good for weekly reports.',
  },
  operation: {
    inputFields: [
      {
        key: 'range',
        label: 'Period',
        default: '30d',
        choices: [
          { value: '7d', label: 'Last 7 days', sample: '7d' },
          { value: '30d', label: 'Last 30 days', sample: '30d' },
          { value: 'mtd', label: 'Month to date', sample: 'mtd' },
          { value: 'custom', label: 'Custom dates', sample: 'custom' },
        ],
        altersDynamicFields: true,
      },
      (_z: ZObject, bundle: Bundle) =>
        bundle.inputData.range === 'custom'
          ? [
              { key: 'start', label: 'Start Date', type: 'datetime', required: true },
              { key: 'end', label: 'End Date', type: 'datetime', required: true },
            ]
          : [],
      { ...channelField, key: 'channel_ids', label: 'Channels', list: true, required: false, altersDynamicFields: false, helpText: 'Leave empty for every channel.' },
      { ...labelsField, helpText: 'Only posts with these labels.' },
    ] as InputField[],
    perform: async (z: ZObject, bundle: Bundle) => {
      const input = bundle.inputData as ApiRecord;
      const params: ApiRecord = { range: input.range || '30d' };

      if (params.range === 'custom') {
        params.start = toDate(input.start);
        params.end = toDate(input.end);
      }

      if (filled(input.channel_ids)) {
        params['channels[]'] = input.channel_ids;
      }

      if (filled(input.label_ids)) {
        params['labels[]'] = input.label_ids;
      }

      const response = await z.request({ url: apiUrl('/analytics'), params });

      return flattenAnalytics(response.data as ApiRecord);
    },
    sample: {
      start: '2026-10-02',
      end: '2026-10-08',
      ...Object.fromEntries(SUMMARY_METRICS.flatMap((name) => [[`${name}_value`, 0], [`${name}_previous`, 0], [`${name}_change`, 0]])),
      top_posts: {},
    },
  },
};
