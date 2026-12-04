import zapier, { defineApp } from 'zapier-platform-core';

import packageJson from '../package.json' with { type: 'json' };

import authentication from '@/authentication.js';
import { addAuthHeaders, handleErrors } from '@/middleware.js';
import { dropdowns } from '@/dropdowns/index.js';
import { hookTriggers } from '@/triggers/hooks.js';
import { pollingTriggers } from '@/triggers/polling.js';
import { createPost } from '@/creates/post.js';
import { createPostsBatch } from '@/creates/postBatch.js';
import { attachMedia, deletePost, updatePost } from '@/creates/postEdits.js';
import { addNote, approvePost, rejectPost } from '@/creates/approvals.js';
import { createIdea, createLabel, deleteIdea, moveIdea, updateIdea } from '@/creates/ideas.js';
import { getPostMetrics, getWorkspaceAnalytics } from '@/creates/analytics.js';
import { searchOrCreates, searches } from '@/searches/index.js';

const byKey = <T extends { key: string }>(items: T[]) => Object.fromEntries(items.map((item) => [item.key, item]));

export default defineApp({
  version: packageJson.version,
  platformVersion: zapier.version,

  flags: { cleanInputData: false, skipThrowForStatus: true },

  authentication,
  beforeRequest: [addAuthHeaders],
  afterResponse: [handleErrors],

  triggers: byKey([...hookTriggers, ...pollingTriggers, ...dropdowns]),

  creates: byKey([createPost, createPostsBatch, updatePost, deletePost, attachMedia, approvePost, rejectPost, addNote, createIdea, updateIdea, moveIdea, deleteIdea, createLabel, getPostMetrics, getWorkspaceAnalytics]),

  searches: byKey(searches),

  searchOrCreates: byKey(searchOrCreates),
});
