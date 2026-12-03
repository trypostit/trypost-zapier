import nock from 'nock';
import zapier from 'zapier-platform-core';
import type { Bundle } from 'zapier-platform-core';
import { afterEach } from 'vitest';

import App from '@/index.js';
import type { JsonObject } from '@/types/api.js';
import type { HookSubscription } from '@/types/webhook.js';

export const API = 'https://app.trypost.it/api';

export const appTester = zapier.createAppTester(App);

type BundleExtra = Partial<Omit<Bundle, 'inputData' | 'meta' | 'subscribeData'>> & {
  meta?: Partial<Bundle['meta']>;
  subscribeData?: HookSubscription | { id: string };
};

const META: Bundle['meta'] = {
  isBulkRead: false,
  isFillingDynamicDropdown: false,
  isLoadingSample: false,
  isPopulatingDedupe: false,
  isTestingAuth: false,
  limit: -1,
  page: 0,
  inputFields: {},
  timezone: 'UTC',
};

export const bundleWith = <const T extends JsonObject>(inputData: T, extra: BundleExtra = {}): Bundle<T> => ({
  authData: { api_key: 'test-key' },
  inputDataRaw: {},
  ...extra,
  inputData,
  meta: { ...META, ...extra.meta },
});

export const rejectionOf = async (promise: Promise<unknown>): Promise<Error> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }
  }

  throw new Error('Expected the promise to reject with an Error.');
};

export const api = () => nock(API, { reqheaders: { authorization: 'Bearer test-key' } });

nock.disableNetConnect();

afterEach(() => {
  nock.cleanAll();
});

export { App };
