import { getPostMetrics, getWorkspaceAnalytics } from '@/creates/analytics.js';
import { addNote, approvePost, rejectPost } from '@/creates/approvals.js';
import { createIdea, deleteIdea, moveIdea, updateIdea } from '@/creates/ideas.js';
import { createLabel } from '@/creates/labels.js';
import { createPost } from '@/creates/post.js';
import { createPostsBatch } from '@/creates/postBatch.js';
import { attachMedia, deletePost, updatePost } from '@/creates/postEdits.js';

export const creates = [
  createPost,
  createPostsBatch,
  updatePost,
  deletePost,
  attachMedia,
  approvePost,
  rejectPost,
  addNote,
  createIdea,
  updateIdea,
  moveIdea,
  deleteIdea,
  createLabel,
  getPostMetrics,
  getWorkspaceAnalytics,
];
