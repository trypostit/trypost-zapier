import type { Authentication, Bundle, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import type { Workspace } from '@/types/workspace.js';

const test = async (z: ZObject, _bundle: Bundle): Promise<Workspace> => {
  const response = await z.request({ url: apiUrl('/workspace') });

  return response.data as Workspace;
};

export default {
  type: 'custom',
  fields: [
    {
      key: 'api_key',
      label: 'API Key',
      required: true,
      type: 'password',
      helpText: 'Create one in TryPost → Settings → Integrations → API ([how to](https://docs.trypost.it/api-reference/introduction)). The key must belong to an admin of the workspace.',
    },
  ],
  test,
  connectionLabel: '{{name}}',
} satisfies Authentication;
