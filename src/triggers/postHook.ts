import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { channelFilterField, filled } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { apiUrl, fetchPage, request } from '@/request.js';
import { postSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { TryPostRequest } from '@/types/api.js';
import type { ApiPost, Post, PostListParams, PostStatus } from '@/types/post.js';
import type { ChannelInput } from '@/types/socialAccount.js';
import type { ApiWebhook, HookSubscription, UnsubscribeResult, WebhookDelivery, WebhookEvent, WebhookRequestBody } from '@/types/webhook.js';

export const PAUSED_WEBHOOK_NOTE = 'If TryPost pauses the webhook after repeated failed deliveries, turn the Zap off and on again.';

const signatureHeader = (headers: Record<string, string> = {}): string | undefined => {
  const key = Object.keys(headers).find((name) => /x-webhook-signature$/i.test(name));

  return filled(key) ? headers[key] : undefined;
};

const subscriptionOf = (bundle: Bundle): HookSubscription | undefined => bundle.subscribeData as HookSubscription | undefined;

const signatureMatches = (content: string, signature: string, secret: string): boolean => {
  const expected = Buffer.from(createHmac('sha256', secret).update(content).digest('hex'));
  const received = Buffer.from(signature);

  return expected.length === received.length && timingSafeEqual(expected, received);
};

const parseDelivery = <T>(content: string): WebhookDelivery<T> | null => {
  try {
    return JSON.parse(content) as WebhookDelivery<T>;
  } catch {
    return null;
  }
};

export const deliveredData = <T>(bundle: Bundle, event: WebhookEvent): T | null => {
  const { content, headers } = bundle.rawRequest ?? {};
  const signature = signatureHeader(headers);
  const secret = subscriptionOf(bundle)?.signing_secret;

  if (typeof content !== 'string' || !filled(signature) || !filled(secret) || !signatureMatches(content, signature, secret)) {
    return null;
  }

  const delivery = parseDelivery<T>(content);

  if (delivery?.type !== event) {
    return null;
  }

  return delivery.data;
};

export const subscribeHook =
  (event: WebhookEvent) =>
  (z: ZObject, bundle: Bundle): Promise<ApiWebhook> => {
    const body: WebhookRequestBody = { endpoint: bundle.targetUrl ?? '', events: [event] };

    return request<ApiWebhook>(z, '/webhooks', { method: 'POST', body });
  };

export const unsubscribeHook = async (z: ZObject, bundle: Bundle): Promise<UnsubscribeResult> => {
  const id = subscriptionOf(bundle)?.id;
  const deletion: TryPostRequest = { url: apiUrl(`/webhooks/${id}`), method: 'DELETE', allowStatuses: [404] };
  const response = await z.request(deletion);

  return { id, status: response.status };
};

export const latestPosts = async (z: ZObject, filters: PostListParams = {}): Promise<ApiPost[]> => (await fetchPage<ApiPost>(z, '/posts', filters)).data;

const onChannel = (post: Post, channel: string | undefined): boolean => !filled(channel) || post.channel_id === channel;

export const makePostHookTrigger = (options: { key: string; event: WebhookEvent; label: string; description: string; sampleStatus?: PostStatus }) => ({
  key: options.key,
  noun: 'Post',
  display: { label: options.label, description: `${options.description} ${PAUSED_WEBHOOK_NOTE}` },
  operation: {
    type: 'hook' as const,
    inputFields: [channelFilterField] satisfies InputField[],
    performSubscribe: subscribeHook(options.event),
    performUnsubscribe: unsubscribeHook,
    perform: withInput(async (_z: ZObject, bundle: Bundle<ChannelInput>): Promise<Post[]> => {
      const data = deliveredData<ApiPost>(bundle, options.event);

      if (!filled(data)) {
        return [];
      }

      const post = normalizePost(data);

      return onChannel(post, bundle.inputData.social_account_id) ? [post] : [];
    }),
    performList: withInput(async (z: ZObject, bundle: Bundle<ChannelInput>): Promise<Post[]> => {
      const posts = await latestPosts(z, { status: options.sampleStatus, 'channels[]': bundle.inputData.social_account_id });

      return posts.map(normalizePost);
    }),
    sample: postSample,
  },
});
