import type { Person } from '@/types/api.js';

export type ApiPostNote = { id: string; post_id: string; body: string; author: Person | null; created_at: string };

export type AddNoteInput = { post_id: string; body: string };

export type NoteRequestBody = { body: string };

export type Note = { id: string; post_id: string; body: string; author_name: string | null; created_at: string | null };
