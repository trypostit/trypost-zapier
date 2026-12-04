import nock from 'nock';
import zapier from 'zapier-platform-core';
import type { Bundle } from 'zapier-platform-core';
import { afterEach, expect } from 'vitest';

import App from '@/index.js';
import type { JsonObject, Paginated } from '@/types/api.js';
import type { BundleExtra } from '@/types/test.js';

export const API = 'https://app.trypost.it/api';

export const appTester = zapier.createAppTester(App);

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

export const page = <T>(data: T[], current = 1, last = 1): Paginated<T> => ({
  data,
  links: { first: null, last: null, prev: null, next: null },
  meta: { current_page: current, last_page: last, per_page: 25, total: data.length },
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

export const api = () => nock(API, { reqheaders: { authorization: 'Bearer test-key', accept: 'application/json' } });

nock.disableNetConnect();

afterEach(() => {
  const pending = nock.pendingMocks();

  nock.cleanAll();
  expect(pending, 'every mocked request is made').toEqual([]);
});

export { App };
