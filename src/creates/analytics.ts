import type { Bundle, InputField, PlainInputField, ZObject } from 'zapier-platform-core';

import { channelField, labelsField, postIdField, present, presentList, toUtc } from '@/fields.js';
import { normalizeAnalytics, normalizePostMetrics } from '@/normalize.js';
import { request } from '@/request.js';
import { analyticsSample, postMetricsSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type {
  AnalyticsParams,
  ApiPostMetrics,
  ApiWorkspaceAnalytics,
  PostMetrics,
  WorkspaceAnalytics,
  WorkspaceAnalyticsInput,
} from '@/types/analytics.js';
import type { PostIdInput } from '@/types/post.js';

const DEFAULT_RANGE = '30d';

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}/;

const customDateFields: PlainInputField[] = [
  { key: 'start', label: 'Start Date', type: 'datetime', required: true },
  { key: 'end', label: 'End Date', type: 'datetime', required: true },
];

const customRangeFields = (_z: ZObject, bundle: Bundle<WorkspaceAnalyticsInput>): PlainInputField[] => {
  if (bundle.inputData.range !== 'custom') {
    return [];
  }

  return customDateFields;
};

const toDate = (z: ZObject, value: string | undefined): string | undefined => {
  if (value !== undefined && CALENDAR_DATE.test(value)) {
    return value.slice(0, 10);
  }

  return toUtc(z, value)?.slice(0, 10);
};

const analyticsParams = (z: ZObject, input: WorkspaceAnalyticsInput): AnalyticsParams => {
  const range = present(input.range) ?? DEFAULT_RANGE;
  const filters = { 'channels[]': presentList(input.channel_ids), 'labels[]': presentList(input.label_ids) };

  if (range !== 'custom') {
    return { range, ...filters };
  }

  return { range, start: toDate(z, input.start), end: toDate(z, input.end), ...filters };
};

export const getPostMetrics = {
  key: 'get_post_metrics',
  noun: 'Post Metrics',
  display: { label: 'Get Post Metrics', description: 'Gets the latest metrics of a published post, such as impressions, reactions and comments.' },
  operation: {
    inputFields: [postIdField],
    perform: withInput(async (z: ZObject, bundle: Bundle<PostIdInput>): Promise<PostMetrics> =>
      normalizePostMetrics(await request<ApiPostMetrics>(z, `/posts/${bundle.inputData.post_id}/metrics`)),
    ),
    sample: postMetricsSample,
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
        default: DEFAULT_RANGE,
        choices: [
          { value: '7d', label: 'Last 7 days', sample: '7d' },
          { value: '30d', label: 'Last 30 days', sample: '30d' },
          { value: 'mtd', label: 'Month to date', sample: 'mtd' },
          { value: 'custom', label: 'Custom dates', sample: 'custom' },
        ],
        altersDynamicFields: true,
      },
      customRangeFields,
      { ...channelField, key: 'channel_ids', label: 'Channels', list: true, required: false, altersDynamicFields: false, helpText: 'Leave empty for every channel.' },
      { ...labelsField, helpText: 'Only posts with these labels.' },
    ] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<WorkspaceAnalyticsInput>): Promise<WorkspaceAnalytics> =>
      normalizeAnalytics(await request<ApiWorkspaceAnalytics>(z, '/analytics', { params: analyticsParams(z, bundle.inputData) })),
    ),
    sample: analyticsSample,
  },
};
