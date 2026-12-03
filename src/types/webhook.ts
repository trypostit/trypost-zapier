import type { JsonObject } from '@/types/api.js';

export type WebhookEvent =
  | 'post.created'
  | 'post.scheduled'
  | 'post.unscheduled'
  | 'post.published'
  | 'post.failed'
  | 'post.deleted'
  | 'post.deleted_on_network'
  | 'post.restored';

export type WebhookRequestBody = { endpoint: string; events: WebhookEvent[] };

export type ApiWebhook = { id: string; endpoint: string; events: WebhookEvent[]; status: string; signing_secret: string };

export type WebhookDelivery<T = JsonObject> = { id: string; type: string; data: T; created_at: string };

export type UnsubscribeResult = { id: string | undefined; status: number };

export type ChannelFilterInput = { social_account_id?: string };

export type HookSubscription = Pick<ApiWebhook, 'id' | 'signing_secret'>;
