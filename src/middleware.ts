import type { Bundle, HttpResponse, ZObject } from 'zapier-platform-core';

import type { ErrorBody, TryPostRequest } from '@/types/api.js';

const REFUSED_KEY_MESSAGE = 'TryPost refused the API key. Create a new one in TryPost → Settings → Integrations → API and reconnect.';

const NO_SUBSCRIPTION_MESSAGE = 'This TryPost workspace has no active subscription. Subscribe in TryPost, then try again.';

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

const statusMessage = (status: number): string => `TryPost answered with status ${status}.`;

const validationMessage = (body: ErrorBody): string => {
  const fields = Object.entries(body.errors ?? {}).map(([field, messages]) => `${field}: ${messages.join(' ')}`);
  const lines = [body.message, ...fields].filter(Boolean);

  return lines.length > 0 ? lines.join('\n') : statusMessage(422);
};

export const handleErrors = (response: HttpResponse, z: ZObject): HttpResponse => {
  const allowed = (response.request as TryPostRequest).allowStatuses ?? [];

  if (response.status < 400 || allowed.includes(response.status)) {
    return response;
  }

  if (response.status === 401) {
    throw new z.errors.ExpiredAuthError(REFUSED_KEY_MESSAGE);
  }

  if (response.status === 402) {
    throw new z.errors.Error(NO_SUBSCRIPTION_MESSAGE, 'TryPostError', 402);
  }

  const body = bodyOf(response);

  if (response.status === 422) {
    throw new z.errors.Error(validationMessage(body), 'ValidationError', 422);
  }

  throw new z.errors.Error(body.message ?? statusMessage(response.status), 'TryPostError', response.status);
};
