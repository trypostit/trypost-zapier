import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { normalizePost, toIso } from '@/normalize.js';
import { postSample } from '@/samples.js';
import { toUtc } from '@/creates/post.js';
import { postIdField } from '@/creates/postEdits.js';
import { withInput } from '@/bundle.js';
import type { AddNoteInput, ApiPostNote, Note, NoteRequestBody } from '@/types/note.js';
import type { ApiPost, ApprovePostInput, ApprovePostRequestBody, Post, PostIdInput } from '@/types/post.js';

const isTrue = (value: boolean | string | undefined): boolean => value === true || value === 'true' || value === 'yes';

export const approvePost = {
  key: 'approve_post',
  noun: 'Post',
  display: { label: 'Approve Post', description: 'Approves a post waiting for approval, at its requested time, a new time, or now.' },
  operation: {
    inputFields: [
      postIdField,
      { key: 'publish_now', label: 'Publish Now', type: 'boolean', helpText: 'Publish right away instead of at the requested time.' },
      { key: 'scheduled_at', label: 'New Time', type: 'datetime', helpText: 'Leave empty to keep the requested time.' },
    ] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<ApprovePostInput>): Promise<Post> => {
      const publishNow = isTrue(bundle.inputData.publish_now);
      const scheduledAt = bundle.inputData.scheduled_at;

      if (publishNow && scheduledAt) {
        throw new z.errors.Error('Choose publish now or a new time, not both.', 'InvalidData', 400);
      }

      const body: ApprovePostRequestBody = {};

      if (publishNow) {
        body.publish_now = true;
      }

      if (scheduledAt) {
        body.scheduled_at = toUtc(scheduledAt);
      }

      const response = await z.request({ url: apiUrl(`/posts/${bundle.inputData.post_id}/approve`), method: 'POST', body });

      return normalizePost(response.data as ApiPost);
    }),
    sample: postSample,
  },
};

export const rejectPost = {
  key: 'reject_post',
  noun: 'Post',
  display: { label: 'Reject Post', description: 'Rejects a post waiting for approval; it goes back to draft.' },
  operation: {
    inputFields: [postIdField],
    perform: withInput(async (z: ZObject, bundle: Bundle<PostIdInput>): Promise<Post> => {
      const response = await z.request({ url: apiUrl(`/posts/${bundle.inputData.post_id}/reject`), method: 'POST' });

      return normalizePost(response.data as ApiPost);
    }),
    sample: { ...postSample, status: 'draft' },
  },
};

export const addNote = {
  key: 'add_note',
  noun: 'Note',
  display: { label: 'Add Note to Post', description: 'Adds a note to a post, visible to the workspace team.' },
  operation: {
    inputFields: [postIdField, { key: 'body', label: 'Note', type: 'text', required: true }] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<AddNoteInput>): Promise<Note> => {
      const body: NoteRequestBody = { body: bundle.inputData.body };
      const response = await z.request({ url: apiUrl(`/posts/${bundle.inputData.post_id}/notes`), method: 'POST', body });
      const note = response.data as ApiPostNote;

      return {
        id: note.id,
        post_id: bundle.inputData.post_id,
        body: note.body,
        author_name: note.author?.name ?? null,
        created_at: toIso(note.created_at),
      };
    }),
    sample: { id: '9a1b2c3d-4e5f-4a6b-8c7d-8e9f0a1b2c3d', post_id: postSample.id, body: 'Looks good to me.', author_name: 'Jane Cooper', created_at: '2026-12-03T10:00:00.000Z' } satisfies Note,
  },
};
