import { normalizeAccount, normalizeIdea, normalizeLabel, normalizePost } from '@/normalize.js';
import type { ApiLabel } from '@/types/label.js';
import type { ApiSocialAccount } from '@/types/socialAccount.js';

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

export const postSample = normalizePost({
  id: '9d3c1f2a-6b4e-4c8a-9f1e-2a7b5c8d0e41',
  status: 'published',
  publish_status: 'published',
  content: '<p>We just shipped our new scheduler.</p>',
  content_type: 'linkedin_post',
  platform: 'linkedin',
  social_account: account,
  scheduled_at: '2026-12-10T15:00:00+00:00',
  published_at: '2026-12-10T15:00:04+00:00',
  display_name: 'Acme Inc',
  display_username: 'acme',
  platform_url: 'https://www.linkedin.com/feed/update/urn:li:share:7000000000000000000',
  error_message: null,
  labels: [label],
  author: { id: '9b1e2d3c-4f5a-4b6c-8d7e-9f0a1b2c3d4e', name: 'Jane Cooper' },
  created_at: '2026-12-03T10:00:00+00:00',
  updated_at: '2026-12-10T15:00:04+00:00',
});

export const ideaSample = normalizeIdea({
  id: '9e2f3a4b-5c6d-4e7f-8a9b-0c1d2e3f4a5b',
  idea_stage_id: '9f3a4b5c-6d7e-4f8a-9b0c-1d2e3f4a5b6c',
  title: 'Holiday campaign',
  body: '<p>Three posts for the week before the holidays.</p>',
  labels: [label],
  created_at: '2026-12-03 10:00:00',
  updated_at: '2026-12-03 10:00:00',
});

export const accountSample = normalizeAccount(account);

export const labelSample = normalizeLabel(label);
