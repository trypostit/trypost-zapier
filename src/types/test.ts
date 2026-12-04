import type nock from 'nock';
import type { Bundle } from 'zapier-platform-core';

import type { HookSubscription } from '@/types/webhook.js';

export type BundleExtra = Partial<Omit<Bundle, 'inputData' | 'meta' | 'subscribeData'>> & {
  meta?: Partial<Bundle['meta']>;
  subscribeData?: HookSubscription | { id: string };
};

export type OperationDefinition = {
  key: string;
  display: { label?: string; description?: string; hidden?: boolean };
  operation: { sample?: object; perform?: unknown; performSubscribe?: unknown; performUnsubscribe?: unknown; performList?: unknown; type?: string };
};

export type BodyMatcher = nock.DataMatcherMap;

export type AppErrorBody = { message: string; code: string; status: number };

export type AppError = { name: string; body: AppErrorBody };
