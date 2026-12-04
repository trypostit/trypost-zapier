import { describe, expect, it } from 'vitest';

import { customRangeFields, getPostMetrics, getWorkspaceAnalytics } from '@/creates/analytics.js';
import { normalizePostMetrics, SNAPSHOT_COUNTS } from '@/normalize.js';
import { postMetrics, workspaceAnalytics } from '@/test/fixtures/analytics.js';
import { CHANNEL_ID, OTHER_CHANNEL_ID } from '@/test/fixtures/api.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import type { ApiPostMetrics, WorkspaceAnalyticsInput } from '@/types/analytics.js';

const nullCounts = Object.fromEntries(SNAPSHOT_COUNTS.map((key) => [key, null]));

describe('Get Post Metrics', () => {
  const { perform } = getPostMetrics.operation;

  it('takes each snapshot count and metric', async () => {
    api().get('/posts/p1/metrics').reply(200, postMetrics);

    expect(await appTester(perform, bundleWith({ post_id: 'p1' }))).toEqual({
      post_id: postMetrics.post_id,
      network: 'x',
      publish_status: 'published',
      permalink: postMetrics.platform_url,
      available: true,
      reason: null,
      reactions_count: 42,
      comments_count: 5,
      shares_count: 7,
      saves_count: 3,
      views_count: null,
      impressions_count: 3120,
      reach_count: null,
      engagement_count: 57,
      exposure_count: 3120,
      impressions: 3120,
    });
  });

  it('answers for a published post with no snapshot yet', async () => {
    const pending: ApiPostMetrics = { ...postMetrics, metrics: { available: true, reason: null, snapshot: null, metrics: [] } };

    api().get('/posts/p1/metrics').reply(200, pending);

    expect(await appTester(perform, bundleWith({ post_id: 'p1' }))).toEqual({
      post_id: postMetrics.post_id,
      network: 'x',
      publish_status: 'published',
      permalink: postMetrics.platform_url,
      available: true,
      reason: null,
      ...nullCounts,
    });
  });

  it('answers for a post TryPost has no metrics for', async () => {
    const unsupported: ApiPostMetrics = { ...postMetrics, metrics: { unsupported: true, reason: 'not_published' } };

    api().get('/posts/p1/metrics').reply(200, unsupported);

    expect(await appTester(perform, bundleWith({ post_id: 'p1' }))).toEqual({
      post_id: postMetrics.post_id,
      network: 'x',
      publish_status: 'published',
      permalink: postMetrics.platform_url,
      available: false,
      reason: 'not_published',
      ...nullCounts,
    });
    expect(normalizePostMetrics(unsupported)).toHaveProperty('available', false);
  });
});

describe('Get Workspace Analytics', () => {
  const { perform } = getWorkspaceAnalytics.operation;

  it.each<WorkspaceAnalyticsInput>([{}, { range: '' }])('asks for the last 30 days by default (%j)', async (input) => {
    api().get('/analytics').query({ range: '30d' }).reply(200, workspaceAnalytics);

    await appTester(perform, bundleWith(input));
  });

  it('sends the range, channels and labels, skipping empty entries', async () => {
    api()
      .get('/analytics')
      .query({ range: '7d', 'channels[]': [CHANNEL_ID, OTHER_CHANNEL_ID], 'labels[]': 'l1' })
      .reply(200, workspaceAnalytics);

    await appTester(perform, bundleWith({ range: '7d', channel_ids: [CHANNEL_ID, '', OTHER_CHANNEL_ID], label_ids: ['', 'l1'] }));
  });

  it('refuses a channel that is not a TryPost channel ID, so the report never covers every channel by mistake', async () => {
    await expect(appTester(perform, bundleWith({ range: '7d', channel_ids: [CHANNEL_ID, 'Acme'] }))).rejects.toThrow(/Acme.. is not a TryPost channel ID/);
  });

  it('sends custom dates as calendar days', async () => {
    api()
      .get('/analytics')
      .query({ range: 'custom', start: '2026-11-01', end: '2026-11-30' })
      .reply(200, workspaceAnalytics);

    await appTester(perform, bundleWith({ range: 'custom', start: '2026-11-01T00:00:00-03:00', end: '2026-11-30T23:30:00-03:00' }));
  });

  it.each(['soon', 'Nov 30 2026 23:30 -0300'])('refuses a custom date that is not written as a calendar day (%s)', async (start) => {
    await expect(appTester(perform, bundleWith({ range: 'custom', start, end: '2026-11-30' }))).rejects.toThrow(/is not a date TryPost can read/);
  });

  it.each<[WorkspaceAnalyticsInput['range'], string[]]>([
    ['custom', ['start', 'end']],
    ['7d', []],
    ['', []],
  ])('asks for start and end dates only for custom dates (%s)', async (range, keys) => {
    const fields = await appTester(customRangeFields, bundleWith({ range }));

    expect(fields.map((field) => field.key)).toEqual(keys);
  });

  it('names each summary value, previous and change', async () => {
    api().get('/analytics').query({ range: '30d' }).reply(200, workspaceAnalytics);

    const result = await appTester(perform, bundleWith({}));

    expect(result).toMatchObject({ start: '2026-10-02', end: '2026-10-08', posts_value: 18, posts_previous: 15, posts_change: 20, followers_value: 12480 });
    expect(result.top_posts).toEqual(workspaceAnalytics.top_posts);
  });
});
