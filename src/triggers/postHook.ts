import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Bundle, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { channelField } from '@/fields.js';
import { normalizePost } from '@/normalize.js';
import { postSample } from '@/samples.js';
import type { ApiRecord, Paginated } from '@/types/api.js';

const signatureHeader = (headers: ApiRecord = {}): string | undefined => {
  const key = Object.keys(headers).find((name) => /x-webhook-signature$/i.test(name));

  return key ? String(headers[key]) : undefined;
};

const signatureMatches = (content: string, signature: string, secret: string): boolean => {
  const expected = Buffer.from(createHmac('sha256', secret).update(content).digest('hex'));
  const received = Buffer.from(signature);

  return expected.length === received.length && timingSafeEqual(expected, received);
};

export const verifiedBody = (bundle: Bundle): ApiRecord | null => {
  const raw = (bundle as ApiRecord).rawRequest ?? {};
  const content = raw.content;
  const signature = signatureHeader(raw.headers);
  const secret = (bundle.subscribeData as ApiRecord | undefined)?.signing_secret;

  if (typeof content !== 'string' || !signature || !secret || !signatureMatches(content, signature, secret)) {
    return null;
  }

  return JSON.parse(content);
};

export const subscribeHook = (event: string) => async (z: ZObject, bundle: Bundle) => {
  const response = await z.request({
    url: apiUrl('/webhooks'),
    method: 'POST',
    body: { endpoint: bundle.targetUrl, events: [event] },
  });

  return response.data;
};

export const unsubscribeHook = async (z: ZObject, bundle: Bundle) => {
  const id = (bundle.subscribeData as ApiRecord | undefined)?.id;
  const response = await z.request({
    url: apiUrl(`/webhooks/${id}`),
    method: 'DELETE',
    allowStatuses: [404],
  } as ApiRecord as Parameters<ZObject['request']>[0]);

  return { id, status: response.status };
};

export const latestPosts = async (z: ZObject, status?: string): Promise<ApiRecord[]> => {
  const response = await z.request({ url: apiUrl('/posts'), params: status ? { status } : {} });

  return (response.data as Paginated).data;
};

const PAUSED_WEBHOOK_NOTE = ' If TryPost pauses the webhook after repeated failed deliveries, turn the Zap off and on again.';

export const makePostHookTrigger = (options: {
  key: string;
  event: string;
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
    perform: async (_z: ZObject, bundle: Bundle) => {
      const body = verifiedBody(bundle);

      if (!body || body.type !== options.event) {
        return [];
      }

      const post = normalizePost(body.data ?? {});
      const channel = bundle.inputData.social_account_id;

      if (channel && post.channel_id !== channel) {
        return [];
      }

      return [post];
    },
    performList: async (z: ZObject) => (await latestPosts(z, options.sampleStatus)).map(normalizePost),
    sample: postSample,
  },
});
