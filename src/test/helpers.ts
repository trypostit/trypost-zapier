import nock from 'nock';
import zapier from 'zapier-platform-core';
import { afterEach } from 'vitest';

import App from '../index.js';

export const API = 'https://app.trypost.it/api';

export const appTester = zapier.createAppTester(App);

export const bundleWith = (inputData: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) =>
  ({ authData: { api_key: 'test-key' }, inputData, ...extra }) as any;

export const api = () => nock(API, { reqheaders: { authorization: 'Bearer test-key' } });

nock.disableNetConnect();

afterEach(() => {
  nock.cleanAll();
});

export { App };
