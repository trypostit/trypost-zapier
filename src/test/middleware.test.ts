import { describe, expect, it } from 'vitest';

import { api, appTester, bundleWith } from '@/test/helpers.js';
import authentication from '@/authentication.js';

const callApi = () => appTester(authentication.test, bundleWith({}));

describe('error handling', () => {
  it('401 asks for a new API key', async () => {
    api().get('/workspace').reply(401, { message: 'Unauthenticated.' });

    const error = await callApi().catch((caught) => caught);

    expect(error.message).toContain('API key');
    expect(error.name).toBe('AppError');
    expect(JSON.parse(error.message)).toMatchObject({ code: 'AuthenticationError', status: 401 });
  });

  it('402 says the workspace has no active subscription', async () => {
    api().get('/workspace').reply(402, { message: 'Payment required.' });

    await expect(callApi()).rejects.toThrow(/subscription/);
  });

  it("403 says the key's user must be a workspace admin", async () => {
    api().get('/workspace').reply(403, { message: 'Forbidden.' });

    await expect(callApi()).rejects.toThrow(/admin/);
  });

  it('429 throws ThrottledError with Retry-After', async () => {
    api().get('/workspace').reply(429, { message: 'Too Many Attempts.' }, { 'Retry-After': '17' });

    const error = await callApi().catch((caught) => caught);

    expect(error.name).toBe('ThrottledError');
    expect(JSON.parse(error.message)).toMatchObject({ delay: 17 });
  });

  it('422 lists every field error', async () => {
    api()
      .get('/workspace')
      .reply(422, {
        message: 'The given data was invalid.',
        errors: { content: ['Too long.'], scheduled_at: ['Must be in the future.'] },
      });

    const error = await callApi().catch((caught) => caught);

    expect(error.message).toContain('content: Too long.');
    expect(error.message).toContain('scheduled_at: Must be in the future.');
  });

  it('other 4xx/5xx use the body message', async () => {
    api().get('/workspace').reply(500, { message: 'Server Error' });

    await expect(callApi()).rejects.toThrow(/Server Error/);
  });
});
