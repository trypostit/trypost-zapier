import type { Bundle, HttpResponse, ZObject } from 'zapier-platform-core';

import type { ErrorBody, TryPostRequest } from '@/types/api.js';

const STATUS_MESSAGES: Record<number, string> = {
  401: 'TryPost refused the API key. Create a new one in TryPost → Settings → Integrations → API and reconnect.',
  402: 'This TryPost workspace has no active subscription. Subscribe in TryPost, then try again.',
};

export const addAuthHeaders = (request: TryPostRequest, _z: ZObject, bundle: Bundle): TryPostRequest => {
  request.headers = {
    ...request.headers,
    Accept: 'application/json',
    Authorization: `Bearer ${bundle.authData.api_key}`,
  };

  return request;
};

const bodyOf = (response: HttpResponse): ErrorBody => {
  try {
    return (response.json as ErrorBody | undefined) ?? {};
  } catch {
    return {};
  }
};

const validationMessage = (body: ErrorBody): string => {
  const fields = Object.entries(body.errors ?? {}).map(([field, messages]) => `${field}: ${messages.join(' ')}`);

  return [body.message, ...fields].filter(Boolean).join('\n');
};

export const handleErrors = (response: HttpResponse, z: ZObject): HttpResponse => {
  const allowed = (response.request as TryPostRequest).allowStatuses ?? [];

  if (response.status < 400 || allowed.includes(response.status)) {
    return response;
  }

  if (response.status === 401) {
    throw new z.errors.ExpiredAuthError(STATUS_MESSAGES[401]);
  }

  const body = bodyOf(response);

  if (response.status === 422) {
    throw new z.errors.Error(validationMessage(body), 'ValidationError', 422);
  }

  const message = STATUS_MESSAGES[response.status] ?? body.message ?? `TryPost answered with status ${response.status}.`;

  throw new z.errors.Error(message, 'TryPostError', response.status);
};
