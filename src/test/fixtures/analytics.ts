import type { ApiPostMetrics, ApiWorkspaceAnalytics } from '@/types/analytics.js';

const postMetricsResponse = {
  "post_id": "9d3c1f2a-6b4e-4c8a-9f1e-2a7b5c8d0e41",
  "platform": "x",
  "publish_status": "published",
  "platform_post_id": "1843921066571337728",
  "platform_url": "https://x.com/trypostit/status/1843921066571337728",
  "metrics": {
    "available": true,
    "reason": null,
    "publication": {
      "id": "9d4a0b1c-2d3e-4f5a-8b6c-7d8e9f0a1b2c",
      "post_id": "9d3c1f2a-6b4e-4c8a-9f1e-2a7b5c8d0e41",
      "social_account_key": "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54",
      "platform": "x",
      "origin": "trypost",
      "content_type": "text",
      "availability": "available",
      "provider_published_at": "2026-10-12T14:00:03+00:00",
      "permalink": "https://x.com/trypostit/status/1843921066571337728",
      "excerpt": "We just shipped scheduled threads.",
      "preview_metadata": null,
      "poll": null,
      "thread_polls": [],
      "account_display_name": "TryPost",
      "account_username": "trypostit",
      "account_avatar_url": null
    },
    "snapshot": {
      "date": "2026-10-14",
      "collected_at": "2026-10-14T06:10:00+00:00",
      "provider_observed_at": "2026-10-14T06:09:58+00:00",
      "reactions_count": 42,
      "comments_count": 5,
      "shares_count": 7,
      "saves_count": 3,
      "views_count": null,
      "impressions_count": 3120,
      "reach_count": null,
      "engagement_count": 57,
      "exposure_count": 3120,
      "exposure_kind": "impressions",
      "watch_time_milliseconds": null,
      "average_watch_time_milliseconds": null
    },
    "metrics": {
      "impressions": {
        "value": 3120,
        "unit": "count",
        "time_basis": "lifetime",
        "precision": "exact",
        "availability": "available",
        "provider_metric": "impression_count",
        "period_start": null,
        "period_end": null
      }
    }
  }
} as const;

const workspaceAnalyticsResponse = {
  "bounds": {
    "min": "2026-04-11",
    "max": "2026-10-08"
  },
  "range": {
    "start": "2026-10-02",
    "end": "2026-10-08"
  },
  "previous_range": {
    "start": "2026-09-25",
    "end": "2026-10-01"
  },
  "summary": {
    "posts": {
      "value": 18,
      "previous": 15,
      "change": 20
    },
    "followers": {
      "value": 12480,
      "previous": 12160,
      "change": 320
    },
    "net_followers": {
      "value": 320,
      "previous": 250,
      "change": 28
    },
    "reactions": {
      "value": 2140,
      "previous": 1890,
      "change": 13.23
    },
    "comments": {
      "value": 188,
      "previous": 205,
      "change": -8.29
    },
    "engagement_rate": {
      "value": 4.12,
      "previous": 3.85,
      "change": 7.01
    },
    "views": {
      "value": 48210,
      "previous": 39900,
      "change": 20.83
    },
    "impressions": {
      "value": 61300,
      "previous": 52010,
      "change": 17.86
    },
    "clicks": {
      "value": 512,
      "previous": 430,
      "change": 19.07
    },
    "reposts": {
      "value": 96,
      "previous": 80,
      "change": 20
    },
    "quotes": {
      "value": 12,
      "previous": 9,
      "change": 33.33
    },
    "reach": {
      "value": 30120,
      "previous": 27400,
      "change": 9.93
    },
    "shares": {
      "value": 140,
      "previous": 118,
      "change": 18.64
    },
    "saves": {
      "value": 210,
      "previous": 175,
      "change": 20
    },
    "watch_time_minutes": {
      "value": 1830.5,
      "previous": 1502.25,
      "change": 21.85
    },
    "average_watch_time_seconds": {
      "value": 14.2,
      "previous": 12.8,
      "change": 10.94
    },
    "follows_gained": {
      "value": 41,
      "previous": 37,
      "change": 10.81
    }
  },
  "followers": {
    "total": 12480,
    "accounts": [
      {
        "social_account_key": "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54",
        "social_account_id": "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54",
        "platform": "x",
        "network": "x",
        "name": "TryPost",
        "username": "trypostit",
        "avatar_url": "https://pbs.twimg.com/profile_images/1790000000000000000/avatar_400x400.jpg",
        "value": 12480,
        "growth": 320,
        "net": 320,
        "provenance": "provider",
        "status": "connected",
        "verified_badge": null
      }
    ],
    "series": [
      {
        "date": "2026-10-02",
        "accounts": {
          "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54": 12160
        }
      },
      {
        "date": "2026-10-08",
        "accounts": {
          "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54": 12480
        }
      }
    ]
  },
  "posts": {
    "resolution": "daily",
    "total": 3,
    "accounts": [
      {
        "social_account_key": "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54",
        "platform": "x",
        "name": "TryPost",
        "username": "trypostit",
        "avatar_url": "https://pbs.twimg.com/profile_images/1790000000000000000/avatar_400x400.jpg",
        "count": 18,
        "status": "connected",
        "verified_badge": null
      }
    ],
    "buckets": [
      {
        "start": "2026-10-02",
        "end": "2026-10-02",
        "accounts": {
          "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54": 3
        },
        "total": 3
      }
    ]
  },
  "top_posts": {
    "reactions": [
      {
        "id": "9d4a0b1c-2d3e-4f5a-8b6c-7d8e9f0a1b2c",
        "rank": 1,
        "post_id": "9d3c1f2a-6b4e-4c8a-9f1e-2a7b5c8d0e41",
        "social_account_key": "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54",
        "platform": "x",
        "name": "TryPost",
        "username": "trypostit",
        "avatar_url": "https://pbs.twimg.com/profile_images/1790000000000000000/avatar_400x400.jpg",
        "origin": "trypost",
        "content_type": "image",
        "availability": "available",
        "published_at": "2026-10-02 14:00:00",
        "permalink": "https://x.com/trypostit/status/1841234567890123456",
        "excerpt": "We just shipped scheduled threads. Here is how they work.",
        "preview_metadata": null,
        "reactions": 412,
        "comments": 38,
        "status": "connected",
        "verified_badge": null
      }
    ],
    "comments": [
      {
        "id": "9d4a0b1c-2d3e-4f5a-8b6c-7d8e9f0a1b2c",
        "rank": 1,
        "post_id": "9d3c1f2a-6b4e-4c8a-9f1e-2a7b5c8d0e41",
        "social_account_key": "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54",
        "platform": "x",
        "name": "TryPost",
        "username": "trypostit",
        "avatar_url": "https://pbs.twimg.com/profile_images/1790000000000000000/avatar_400x400.jpg",
        "origin": "trypost",
        "content_type": "image",
        "availability": "available",
        "published_at": "2026-10-02 14:00:00",
        "permalink": "https://x.com/trypostit/status/1841234567890123456",
        "excerpt": "We just shipped scheduled threads. Here is how they work.",
        "preview_metadata": null,
        "reactions": 412,
        "comments": 38,
        "status": "connected",
        "verified_badge": null
      }
    ]
  },
  "performance": [
    {
      "social_account_key": "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54",
      "platform": "x",
      "name": "TryPost",
      "username": "trypostit",
      "avatar_url": "https://pbs.twimg.com/profile_images/1790000000000000000/avatar_400x400.jpg",
      "posts": {
        "value": 18,
        "previous": 15,
        "change": 20
      },
      "reactions": {
        "value": 2140,
        "previous": 1890,
        "change": 13.23
      },
      "comments": {
        "value": 188,
        "previous": 205,
        "change": -8.29
      },
      "engagement_rate": {
        "value": 4.12,
        "previous": 3.85,
        "change": 7.01
      },
      "reposts": {
        "value": 96,
        "previous": 80,
        "change": 20
      },
      "impressions": {
        "value": 61300,
        "previous": 52010,
        "change": 17.86
      },
      "clicks": {
        "value": 512,
        "previous": 430,
        "change": 19.07
      },
      "views": {
        "value": 48210,
        "previous": 39900,
        "change": 20.83
      },
      "shares": {
        "value": 140,
        "previous": 118,
        "change": 18.64
      },
      "saves": {
        "value": 210,
        "previous": 175,
        "change": 20
      },
      "follows_gained": {
        "value": 41,
        "previous": 37,
        "change": 10.81
      },
      "reach": {
        "value": 30120,
        "previous": 27400,
        "change": 9.93
      },
      "watch_time_minutes": {
        "value": 1830.5,
        "previous": 1502.25,
        "change": 21.85
      },
      "average_watch_time_seconds": {
        "value": 14.2,
        "previous": 12.8,
        "change": 10.94
      },
      "status": "connected",
      "verified_badge": null
    }
  ],
  "coverage": [
    {
      "social_account_id": "9c8b7a65-4d3e-4f2a-8b1c-0d9e8f7a6b54",
      "collector": "publication_backfill",
      "status": "complete",
      "target_since": "2026-04-11T00:00:00.000000Z",
      "oldest_reached_at": "2026-04-11T09:12:00.000000Z",
      "high_watermark_at": "2026-10-08T06:00:00.000000Z",
      "last_success_at": "2026-10-08T06:00:00.000000Z",
      "last_error_category": null
    }
  ]
} as const;

export const postMetrics: ApiPostMetrics = postMetricsResponse;

export const workspaceAnalytics: ApiWorkspaceAnalytics = workspaceAnalyticsResponse;
