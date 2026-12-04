import zapier, { defineApp } from 'zapier-platform-core';

import packageJson from '../package.json' with { type: 'json' };

import authentication from '@/authentication.js';
import { addAuthHeaders, handleErrors } from '@/middleware.js';
import { dropdowns } from '@/dropdowns/index.js';
import { hookTriggers } from '@/triggers/hooks.js';
import { pollingTriggers } from '@/triggers/polling.js';
import { creates } from '@/creates/index.js';
import { searchOrCreates, searches } from '@/searches/index.js';

const byKey = <T extends { key: string }>(items: T[]) => Object.fromEntries(items.map((item) => [item.key, item]));

export default defineApp({
  version: packageJson.version,
  platformVersion: zapier.version,

  flags: { cleanInputData: false, skipThrowForStatus: true },

  authentication,
  beforeRequest: [addAuthHeaders],
  afterResponse: [handleErrors],

  triggers: byKey([...hookTriggers, ...pollingTriggers, ...dropdowns]),

  creates: byKey(creates),

  searches: byKey(searches),

  searchOrCreates: byKey(searchOrCreates),
});
