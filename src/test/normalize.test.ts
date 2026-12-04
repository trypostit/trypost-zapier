import { describe, expect, it } from 'vitest';

import { htmlToText, normalizeAccount, normalizeIdea, normalizeLabel, normalizeNote, normalizePost, toIso } from '@/normalize.js';
import { restAccount, restIdea, restLabel, restNote, restPost, webhookPost } from '@/test/fixtures/api.js';

describe('normalizePost', () => {
  it('normalizes a webhook post', () => {
    expect(normalizePost(webhookPost)).toEqual({
      id: 'p1',
      status: 'scheduled',
      publish_status: 'pending',
      content: '<p>Launch day &amp; more</p><p>See you</p>',
      content_text: 'Launch day & more\nSee you',
      content_type: 'linkedin_post',
      channel_id: 'a1',
      network: 'linkedin',
      channel_name: 'Acme Inc',
      channel_username: 'acme',
      scheduled_at: '2026-12-10T15:00:00.000Z',
      published_at: null,
      permalink: 'https://linkedin.com/p/1',
      error_message: null,
      labels: [
        { id: 'l1', name: 'Launch' },
        { id: 'l2', name: 'Blog' },
      ],
      label_names: 'Launch, Blog',
      author_name: 'Jane Cooper',
      created_at: '2026-12-03T10:00:00.000Z',
      updated_at: '2026-12-03T10:05:00.000Z',
    });
  });

  it('normalizes a REST post with dates in UTC', () => {
    expect(normalizePost(restPost)).toMatchObject({
      id: 'p2',
      channel_id: 'a2',
      network: 'x',
      channel_name: 'Acme',
      scheduled_at: '2026-12-10T15:00:00.000Z',
      published_at: '2026-12-10T15:00:05.000Z',
      updated_at: '2026-12-03T10:05:00.000Z',
    });
  });

  it('keeps the display name of a post whose channel is gone', () => {
    expect(normalizePost({ ...webhookPost, social_account: null, social_account_id: null, display_name: 'Acme' })).toMatchObject({
      channel_id: null,
      channel_name: 'Acme',
      network: 'linkedin',
    });
  });

  it('reads a post without labels, author, channel or text', () => {
    const { labels: _labels, social_account: _account, ...bare } = restPost;

    expect(normalizePost({ ...bare, author: null, content: null })).toMatchObject({
      content: '',
      content_text: '',
      labels: [],
      label_names: '',
      author_name: null,
      channel_id: null,
      channel_name: 'Acme',
    });
  });
});

describe('htmlToText', () => {
  it('turns paragraphs and line breaks into lines', () => {
    expect(htmlToText('<p>One<br>Two<br/>Three</p><p>Four</p>')).toBe('One\nTwo\nThree\nFour');
  });

  it('decodes named and numeric entities', () => {
    expect(htmlToText('<p>&amp; &lt;b&gt; &quot;hi&quot; &#39;yo&#39; a&nbsp;b &#8217; &#x1F680; &unknown;</p>')).toBe(
      '& <b> "hi" \'yo\' a b ’ 🚀 &unknown;',
    );
  });

  it('keeps brackets the person typed and drops only real tags', () => {
    expect(htmlToText('I <3 TryPost -> try it')).toBe('I <3 TryPost -> try it');
    expect(htmlToText('Win if 5 < 10 > 3')).toBe('Win if 5 < 10 > 3');
    expect(htmlToText('<strong>Bold</strong> move')).toBe('Bold move');
  });

  it('puts list items, headings and quotes on their own lines', () => {
    expect(htmlToText('<h2>Plan</h2><ul><li>One</li><li>Two</li></ul><blockquote>Done</blockquote>')).toBe('Plan\n- One\n- Two\nDone');
  });

  it('keeps at most one blank line', () => {
    expect(htmlToText('<p>One</p><p></p><p></p><p>Two</p>')).toBe('One\n\nTwo');
  });

  it.each(['&#1114112;', '&#xFFFFFFFF;'])('keeps %s as text instead of failing', (entity) => {
    expect(htmlToText(`a ${entity} b`)).toBe(`a ${entity} b`);
  });

  it('is empty without HTML', () => {
    expect(htmlToText(null)).toBe('');
  });
});

describe('toIso', () => {
  it('reads both date formats TryPost sends as UTC', () => {
    expect(toIso('2026-12-03 10:00:00')).toBe('2026-12-03T10:00:00.000Z');
    expect(toIso('2026-12-03T07:00:00-03:00')).toBe('2026-12-03T10:00:00.000Z');
  });

  it('is null for a date it cannot read', () => {
    expect(toIso('not a date')).toBeNull();
  });

  it('keeps null', () => {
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

  it('normalizes an idea without title or labels', () => {
    const { labels: _labels, ...bare } = restIdea;

    expect(normalizeIdea({ ...bare, title: null })).toMatchObject({ title: null, labels: [], label_names: '' });
  });

  it('normalizes an account, with or without its schedule details', () => {
    expect(normalizeAccount(restAccount)).toEqual({
      id: 'a2',
      network: 'x',
      name: 'Acme',
      username: 'acme',
      status: 'connected',
      has_posting_schedule: true,
      timezone: 'America/New_York',
    });
    expect(normalizeAccount({ id: 'a1', platform: 'x', display_name: null, username: null, status: null })).toMatchObject({
      has_posting_schedule: null,
      timezone: null,
    });
  });

  it('normalizes a note whose author is gone', () => {
    expect(normalizeNote({ ...restNote, author: null })).toMatchObject({ author_name: null });
  });

  it('normalizes a label', () => {
    expect(normalizeLabel(restLabel)).toEqual({ id: 'l1', name: 'Launch', color: '#FF0000' });
  });
});
