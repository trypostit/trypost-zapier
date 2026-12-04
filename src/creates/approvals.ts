import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { filled, invalidData, postIdField, toUtc } from '@/fields.js';
import { normalizeNote, normalizePost } from '@/normalize.js';
import { request } from '@/request.js';
import { noteSample, postSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { AddNoteInput, ApiPostNote, Note, NoteRequestBody } from '@/types/note.js';
import type { ApiPost, ApprovePostInput, ApprovePostRequestBody, Post, PostIdInput } from '@/types/post.js';

const TRUE_VALUES = ['true', 'yes', '1'];

const isTrue = (value: ApprovePostInput['publish_now']): boolean => TRUE_VALUES.includes(String(value ?? '').trim().toLowerCase());

const approveBody = (z: ZObject, input: ApprovePostInput): ApprovePostRequestBody => {
  const publishNow = isTrue(input.publish_now);

  if (publishNow && filled(input.scheduled_at)) {
    throw invalidData(z, 'Choose publish now or a new time, not both.');
  }

  if (publishNow) {
    return { publish_now: true };
  }

  return { scheduled_at: toUtc(z, input.scheduled_at) };
};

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
      const body = approveBody(z, bundle.inputData);

      return normalizePost(await request<ApiPost>(z, `/posts/${bundle.inputData.post_id}/approve`, { method: 'POST', body }));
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
    perform: withInput(async (z: ZObject, bundle: Bundle<PostIdInput>): Promise<Post> =>
      normalizePost(await request<ApiPost>(z, `/posts/${bundle.inputData.post_id}/reject`, { method: 'POST' })),
    ),
    sample: { ...postSample, status: 'draft' } satisfies Post,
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

      return normalizeNote(await request<ApiPostNote>(z, `/posts/${bundle.inputData.post_id}/notes`, { method: 'POST', body }));
    }),
    sample: noteSample,
  },
};
