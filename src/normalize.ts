import type { ApiRecord } from '@/types/api.js';
import type { Idea } from '@/types/idea.js';
import type { Label, LabelRef } from '@/types/label.js';
import type { Post } from '@/types/post.js';
import type { SocialAccount } from '@/types/socialAccount.js';

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
};

export const toIso = (value: string | null | undefined): string | null => {
  if (!value) {
    return null;
  }

  const withZone = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value) ? `${value.replace(' ', 'T')}Z` : value;

  return new Date(withZone).toISOString();
};

export const htmlToText = (html: string | null | undefined): string => {
  if (!html) {
    return '';
  }

  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity] ?? entity)
    .trim();
};

const labelRefs = (labels: ApiRecord[] | null | undefined): LabelRef[] =>
  (labels ?? []).map((label) => ({ id: label.id, name: label.name }));

export const normalizePost = (raw: ApiRecord): Post => {
  const account = raw.social_account ?? null;
  const labels = labelRefs(raw.labels);

  return {
    id: raw.id,
    status: raw.status ?? null,
    publish_status: raw.publish_status ?? null,
    content: raw.content ?? '',
    content_text: htmlToText(raw.content),
    content_type: raw.content_type ?? null,
    channel_id: account?.id ?? raw.social_account_id ?? null,
    network: account?.platform ?? raw.platform ?? null,
    channel_name: account?.display_name ?? raw.display_name ?? null,
    channel_username: account?.username ?? raw.display_username ?? null,
    scheduled_at: toIso(raw.scheduled_at),
    published_at: toIso(raw.published_at),
    permalink: raw.platform_url ?? null,
    error_message: raw.error_message ?? null,
    labels,
    label_names: labels.map((label) => label.name).join(', '),
    author_name: raw.author?.name ?? null,
    created_at: toIso(raw.created_at),
    updated_at: toIso(raw.updated_at),
  };
};

export const normalizeIdea = (raw: ApiRecord): Idea => {
  const labels = labelRefs(raw.labels);

  return {
    id: raw.id,
    title: raw.title ?? null,
    body: raw.body ?? null,
    idea_stage_id: raw.idea_stage_id ?? null,
    labels,
    label_names: labels.map((label) => label.name).join(', '),
    created_at: toIso(raw.created_at),
    updated_at: toIso(raw.updated_at),
  };
};

export const normalizeAccount = (raw: ApiRecord): SocialAccount => ({
  id: raw.id,
  network: raw.platform ?? null,
  name: raw.display_name ?? null,
  username: raw.username ?? null,
  status: raw.status ?? null,
  has_posting_schedule: raw.has_posting_schedule ?? null,
  timezone: raw.timezone ?? null,
});

export const normalizeLabel = (raw: ApiRecord): Label => ({
  id: raw.id,
  name: raw.name,
  color: raw.color ?? null,
});
