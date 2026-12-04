import { describe, expect, it } from 'vitest';

import authentication from '@/authentication.js';
import { api, appErrorOf, appTester, bundleWith, rejectionOf } from '@/test/helpers.js';

const callApi = () => appTester(authentication.test, bundleWith({}));

const errorOf = () => appErrorOf(callApi());

describe('error handling', () => {
  it('sends the API key and asks for JSON', async () => {
    api().get('/workspace').reply(200, { id: 'w1', name: 'Acme' });

    await callApi();
  });

  it('401 marks the connection expired so Zapier asks to reconnect', async () => {
    api().get('/workspace').reply(401, { message: 'Unauthenticated.' });

    const error = await rejectionOf(callApi());

    expect(error.name).toBe('ExpiredAuthError');
    expect(error.message).toContain('API key');
  });

  it('402 says the workspace has no active subscription', async () => {
    api().get('/workspace').reply(402, { message: 'Active subscription required.' });

    expect(await errorOf()).toEqual({
      name: 'AppError',
      body: { message: expect.stringContaining('no active subscription'), code: 'TryPostError', status: 402 },
    });
  });

  it("403 shows TryPost's own reason", async () => {
    api().get('/workspace').reply(403, { message: 'This account has been suspended.' });

    expect(await errorOf()).toEqual({ name: 'AppError', body: { message: 'This account has been suspended.', code: 'TryPostError', status: 403 } });
  });

  it('422 lists the message and every field error', async () => {
    api()
      .get('/workspace')
      .reply(422, { message: 'The given data was invalid.', errors: { content: ['Too long.'], scheduled_at: ['Must be in the future.'] } });

    expect(await errorOf()).toEqual({
      name: 'AppError',
      body: { message: 'The given data was invalid.\ncontent: Too long.\nscheduled_at: Must be in the future.', code: 'ValidationError', status: 422 },
    });
  });

  it('422 without field errors shows the message alone', async () => {
    api().get('/workspace').reply(422, { message: 'This post is no longer waiting for approval.' });

    expect((await errorOf()).body).toEqual({ message: 'This post is no longer waiting for approval.', code: 'ValidationError', status: 422 });
  });

  it.each([{}, '<html>Unprocessable</html>'])('422 without a message names the status (%j)', async (body) => {
    api().get('/workspace').reply(422, body);

    expect((await errorOf()).body).toEqual({ message: 'TryPost answered with status 422.', code: 'ValidationError', status: 422 });
  });

  it('429 waits as long as Retry-After says', async () => {
    api().get('/workspace').reply(429, { message: 'Too Many Attempts.' }, { 'Retry-After': '17' });

    const error = await rejectionOf(callApi());

    expect(error.name).toBe('ThrottledError');
    const throttle: { delay: number } = JSON.parse(error.message);

    expect(throttle.delay).toBe(17);
  });

  it('a 404 uses the body message', async () => {
    api().get('/workspace').reply(404, { message: 'Post not found.' });

    expect((await errorOf()).body).toEqual({ message: 'Post not found.', code: 'TryPostError', status: 404 });
  });

  it('a 5xx without JSON names the status', async () => {
    api().get('/workspace').reply(502, '<html>Bad Gateway</html>');

    expect((await errorOf()).body).toEqual({ message: 'TryPost answered with status 502.', code: 'TryPostError', status: 502 });
  });
});
