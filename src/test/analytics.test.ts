import { describe, expect, it } from 'vitest';

import postMetrics from '@/test/fixtures/postMetrics.json' with { type: 'json' };
import workspaceAnalytics from '@/test/fixtures/workspaceAnalytics.json' with { type: 'json' };
import { api, appTester, bundleWith } from '@/test/helpers.js';
import { getPostMetrics, getWorkspaceAnalytics } from '@/creates/analytics.js';

describe('metrics and analytics', () => {
  it('post metrics take each value', async () => {
    api().get('/posts/p1/metrics').reply(200, postMetrics);

    const result = await appTester(getPostMetrics.operation.perform, bundleWith({ post_id: 'p1' }));

    expect(result).toMatchObject({
      post_id: postMetrics.post_id,
      network: 'x',
      publish_status: 'published',
      permalink: postMetrics.platform_url,
      available: true,
      reason: null,
      impressions: 3120,
      reactions_count: 42,
    });
  });

  it('post metrics keep null snapshot counts', async () => {
    api().get('/posts/p1/metrics').reply(200, postMetrics);

    const result = await appTester(getPostMetrics.operation.perform, bundleWith({ post_id: 'p1' }));

    expect(result).toHaveProperty('views_count', null);
    expect(result).toHaveProperty('reach_count', null);
  });

  it('post metrics without data still answer', async () => {
    api()
      .get('/posts/p1/metrics')
      .reply(200, { ...postMetrics, metrics: { available: false, reason: 'not_published', publication: null, snapshot: null, metrics: {} } });

    const result = await appTester(getPostMetrics.operation.perform, bundleWith({ post_id: 'p1' }));

    expect(result).toMatchObject({ available: false, reason: 'not_published' });
  });

  it('analytics sends the range and channels', async () => {
    api()
      .get('/analytics')
      .query({ range: '7d', 'channels[]': ['a1', 'a2'] })
      .reply(200, workspaceAnalytics);

    await appTester(
      getWorkspaceAnalytics.operation.perform,
      bundleWith({ range: '7d', channel_ids: ['a1', 'a2'] }),
    );
  });

  it('analytics skips empty channels and labels', async () => {
    api().get('/analytics').query({ range: '7d' }).reply(200, workspaceAnalytics);

    await appTester(getWorkspaceAnalytics.operation.perform, bundleWith({ range: '7d', channel_ids: [''], label_ids: [''] }));
  });

  it('custom range sends start and end as dates', async () => {
    api()
      .get('/analytics')
      .query({ range: 'custom', start: '2026-11-01', end: '2026-11-30' })
      .reply(200, workspaceAnalytics);

    await appTester(
      getWorkspaceAnalytics.operation.perform,
      bundleWith({ range: 'custom', start: '2026-11-01T00:00:00-03:00', end: '2026-11-30T00:00:00-03:00' }),
    );
  });

  it('analytics names summary values, previous and change', async () => {
    api().get('/analytics').query({ range: '30d' }).reply(200, workspaceAnalytics);

    const result = await appTester(getWorkspaceAnalytics.operation.perform, bundleWith({}));

    expect(result).toMatchObject({
      start: '2026-10-02',
      end: '2026-10-08',
      posts_value: 18,
      posts_previous: 15,
      posts_change: 20,
      followers_value: 12480,
    });
    expect(result.top_posts).toEqual(workspaceAnalytics.top_posts);
  });
});
