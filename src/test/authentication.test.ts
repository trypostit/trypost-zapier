import { describe, expect, it } from 'vitest';

import authentication from '@/authentication.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import type { Workspace } from '@/types/workspace.js';

describe('authentication', () => {
  it('labels the connection with the workspace name', async () => {
    api()
      .get('/workspace')
      .reply(200, { id: 'w1', name: 'Acme' } satisfies Workspace);

    expect(await appTester(authentication.test, bundleWith({}))).toEqual({ id: 'w1', name: 'Acme' });
    expect(authentication.connectionLabel).toBe('{{name}}');
  });
});
