import type { Bundle, ZObject } from 'zapier-platform-core';

import type { JsonObject } from '@/types/api.js';

export const withInput =
  <T extends JsonObject, R>(perform: (z: ZObject, bundle: Bundle<T>) => R) =>
  (z: ZObject, bundle: Bundle<Partial<T>>): R =>
    perform(z, { ...bundle, inputData: bundle.inputData as T });
