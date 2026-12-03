import type { ApiRecord } from '@/types/api.js';
import type { LabelRef } from '@/types/label.js';

export type Post = {
  id: string;
  status: string | null;
  publish_status: string | null;
  content: string;
  content_text: string;
  content_type: string | null;
  channel_id: string | null;
  network: string | null;
  channel_name: string | null;
  channel_username: string | null;
  scheduled_at: string | null;
  published_at: string | null;
  permalink: string | null;
  error_message: string | null;
  labels: LabelRef[];
  label_names: string;
  author_name: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type PostBatchResponse = { posts: ApiRecord[] };
