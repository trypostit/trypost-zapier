import { describe, expect, it } from 'vitest';

import { App, api, appTester, bundleWith } from '@/test/helpers.js';

describe('authentication', () => {
  it('test passes and labels the connection with the workspace name', async () => {
    api().get('/workspace').reply(200, { id: 'w1', name: 'Acme' });

    const result = await appTester(App.authentication.test, bundleWith());

    expect(result).toMatchObject({ name: 'Acme' });
    expect(App.authentication.connectionLabel).toBe('{{name}}');
  });

  it('test fails with the API key message on 401', async () => {
    api().get('/workspace').reply(401, { message: 'Unauthenticated.' });

    await expect(appTester(App.authentication.test, bundleWith())).rejects.toThrow(/API key/);
  });
});
