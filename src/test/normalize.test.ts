import { describe, expect, it } from 'vitest';

import { htmlToText, normalizeAccount, normalizeIdea, normalizeLabel, normalizePost, toIso } from '@/normalize.js';
import { restAccount, restIdea, restLabel, restPost, webhookPost } from '@/test/fixtures/posts.js';

describe('normalizePost', () => {
  it('normalizes a webhook post', () => {
    const post = normalizePost(webhookPost);

    expect(post).toMatchObject({
      id: 'p1',
      status: 'scheduled',
      publish_status: 'pending',
      channel_id: 'a1',
      network: 'linkedin',
      channel_name: 'Acme Inc',
      channel_username: 'acme',
      permalink: 'https://linkedin.com/p/1',
      scheduled_at: '2026-12-10T15:00:00.000Z',
      published_at: null,
      label_names: 'Launch, Blog',
      labels: [
        { id: 'l1', name: 'Launch' },
        { id: 'l2', name: 'Blog' },
      ],
      author_name: 'Jane Cooper',
      created_at: '2026-12-03T10:00:00.000Z',
    });
  });

  it('normalizes a REST post', () => {
    const post = normalizePost(restPost);

    expect(post).toMatchObject({
      id: 'p2',
      channel_id: 'a2',
      network: 'x',
      channel_name: 'Acme',
      scheduled_at: '2026-12-10T15:00:00.000Z',
      published_at: '2026-12-10T15:00:05.000Z',
      updated_at: '2026-12-03T10:05:00.000Z',
    });
  });

  it('a post whose channel is gone keeps its display name', () => {
    const post = normalizePost({ ...webhookPost, social_account: null, social_account_id: null, display_name: 'Acme' });

    expect(post.channel_id).toBeNull();
    expect(post.channel_name).toBe('Acme');
    expect(post.network).toBe('linkedin');
  });

  it('content_text strips HTML', () => {
    expect(htmlToText('<p>Hi &amp; bye</p><p>Two</p>')).toBe('Hi & bye\nTwo');
    expect(normalizePost(webhookPost).content_text).toBe('Launch day & more\nSee you');
  });

  it('toIso keeps null', () => {
    expect(toIso(null)).toBeNull();
    expect(toIso(undefined)).toBeNull();
  });
});

describe('other normalizers', () => {
  it('normalizes an idea', () => {
    expect(normalizeIdea(restIdea)).toEqual({
      id: 'i1',
      title: 'Holiday campaign',
      body: '<p>Ideas</p>',
      idea_stage_id: 's1',
      labels: [{ id: 'l1', name: 'Launch' }],
      label_names: 'Launch',
      created_at: '2026-12-03T10:00:00.000Z',
      updated_at: '2026-12-03T10:00:00.000Z',
    });
  });

  it('normalizes an account', () => {
    expect(normalizeAccount(restAccount)).toEqual({
      id: 'a2',
      network: 'x',
      name: 'Acme',
      username: 'acme',
      status: 'connected',
      has_posting_schedule: true,
      timezone: 'America/New_York',
    });
  });

  it('normalizes a label', () => {
    expect(normalizeLabel(restLabel)).toEqual({ id: 'l1', name: 'Launch', color: '#FF0000' });
  });
});
