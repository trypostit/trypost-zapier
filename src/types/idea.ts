import type { LabelRef } from '@/types/label.js';

export type Idea = {
  id: string;
  title: string | null;
  body: string | null;
  idea_stage_id: string | null;
  labels: LabelRef[];
  label_names: string;
  created_at: string | null;
  updated_at: string | null;
};
