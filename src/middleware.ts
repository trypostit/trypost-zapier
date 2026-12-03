import type { BeforeRequestMiddleware, Bundle, HttpRequestOptionsWithUrl, HttpResponse, ZObject } from 'zapier-platform-core';

type TryPostRequest = HttpRequestOptionsWithUrl & { allowStatuses?: number[] };

type ErrorBody = { message?: string; errors?: Record<string, string[]> };

const STATUS_MESSAGES: Record<number, string> = {
  401: 'TryPost refused the API key. Create a new one in TryPost → Settings → Integrations → API and reconnect.',
  402: 'This TryPost workspace has no active subscription. Subscribe in TryPost, then try again.',
  403: "The API key's user must be an admin of the TryPost workspace.",
};

export const addAuthHeaders = (request: TryPostRequest, _z: ZObject, bundle: Bundle) => {
  request.headers = {
    ...request.headers,
    Accept: 'application/json',
    Authorization: `Bearer ${bundle.authData.api_key}`,
  };
  request.skipThrowForStatus = true;

  return request;
};

const bodyOf = (response: HttpResponse): ErrorBody => {
  try {
    return (response.json as ErrorBody) ?? {};
  } catch {
    return {};
  }
};

const validationMessage = (body: ErrorBody): string => {
  const fields = Object.entries(body.errors ?? {}).map(([field, messages]) => `${field}: ${messages.join(' ')}`);

  return [body.message, ...fields].filter(Boolean).join('\n');
};

export const handleErrors = (response: HttpResponse, z: ZObject) => {
  const allowed = (response.request as TryPostRequest).allowStatuses ?? [];

  if (response.status < 400 || allowed.includes(response.status)) {
    return response;
  }

  const body = bodyOf(response);

  if (response.status === 401) {
    throw new z.errors.Error(STATUS_MESSAGES[401]!, 'AuthenticationError', 401);
  }

  if (response.status === 429) {
    const delay = Number(response.getHeader('retry-after') ?? 60);

    throw new z.errors.ThrottledError('TryPost rate limit reached (60 requests a minute per workspace).', delay);
  }

  if (response.status === 422) {
    throw new z.errors.Error(validationMessage(body), 'ValidationError', 422);
  }

  const message = STATUS_MESSAGES[response.status] ?? body.message ?? `TryPost answered with status ${response.status}.`;

  throw new z.errors.Error(message, 'TryPostError', response.status);
};

export const befores: BeforeRequestMiddleware[] = [addAuthHeaders];

export const afters = [handleErrors];
