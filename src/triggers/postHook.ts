import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Bundle, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { channelField } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { postSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { Paginated, TryPostRequest } from '@/types/api.js';
import type { ApiPost, Post } from '@/types/post.js';
import type {
  ApiWebhook,
  ChannelFilterInput,
  HookSubscription,
  UnsubscribeResult,
  WebhookDelivery,
  WebhookEvent,
  WebhookRequestBody,
} from '@/types/webhook.js';

const signatureHeader = (headers: Record<string, string> = {}): string | undefined => {
  const key = Object.keys(headers).find((name) => /x-webhook-signature$/i.test(name));

  return key ? headers[key] : undefined;
};

const subscriptionOf = (bundle: Bundle): HookSubscription | undefined => bundle.subscribeData as HookSubscription | undefined;

const signatureMatches = (content: string, signature: string, secret: string): boolean => {
  const expected = Buffer.from(createHmac('sha256', secret).update(content).digest('hex'));
  const received = Buffer.from(signature);

  return expected.length === received.length && timingSafeEqual(expected, received);
};

export const verifiedBody = <T>(bundle: Bundle<ChannelFilterInput>): WebhookDelivery<T> | null => {
  const raw = bundle.rawRequest ?? {};
  const content = raw.content;
  const signature = signatureHeader(raw.headers);
  const secret = subscriptionOf(bundle)?.signing_secret;

  if (typeof content !== 'string' || !signature || !secret || !signatureMatches(content, signature, secret)) {
    return null;
  }

  return JSON.parse(content) as WebhookDelivery<T>;
};

export const subscribeHook = (event: WebhookEvent) => async (z: ZObject, bundle: Bundle): Promise<ApiWebhook> => {
  const body: WebhookRequestBody = { endpoint: bundle.targetUrl ?? '', events: [event] };
  const response = await z.request({ url: apiUrl('/webhooks'), method: 'POST', body });

  return response.data as ApiWebhook;
};

export const unsubscribeHook = async (z: ZObject, bundle: Bundle): Promise<UnsubscribeResult> => {
  const id = subscriptionOf(bundle)?.id;
  const request: TryPostRequest = { url: apiUrl(`/webhooks/${id}`), method: 'DELETE', allowStatuses: [404] };
  const response = await z.request(request);

  return { id, status: response.status };
};

export const latestPosts = async (z: ZObject, status?: string): Promise<ApiPost[]> => {
  const response = await z.request({ url: apiUrl('/posts'), params: status ? { status } : {} });

  return (response.data as Paginated<ApiPost>).data;
};

const PAUSED_WEBHOOK_NOTE = ' If TryPost pauses the webhook after repeated failed deliveries, turn the Zap off and on again.';

export const makePostHookTrigger = (options: {
  key: string;
  event: WebhookEvent;
  noun?: string;
  label: string;
  description: string;
  sampleStatus?: string;
}) => ({
  key: options.key,
  noun: options.noun ?? 'Post',
  display: { label: options.label, description: `${options.description}${PAUSED_WEBHOOK_NOTE}` },
  operation: {
    type: 'hook' as const,
    inputFields: [{ ...channelField, required: false, altersDynamicFields: false, helpText: 'Only posts on this channel. Leave empty for every channel.' }],
    performSubscribe: subscribeHook(options.event),
    performUnsubscribe: unsubscribeHook,
    perform: withInput(async (_z: ZObject, bundle: Bundle<ChannelFilterInput>): Promise<Post[]> => {
      const body = verifiedBody<ApiPost>(bundle);

      if (!body || body.type !== options.event) {
        return [];
      }

      const post = normalizePost(body.data);
      const channel = bundle.inputData.social_account_id;

      if (channel && post.channel_id !== channel) {
        return [];
      }

      return [post];
    }),
    performList: async (z: ZObject): Promise<Post[]> => (await latestPosts(z, options.sampleStatus)).map(normalizePost),
    sample: postSample,
  },
});
