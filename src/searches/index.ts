import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { apiUrl } from '../constants.js';
import { channelField, fetchAllPages, filled } from '../fields.js';
import { normalizeAccount, normalizeIdea, normalizeLabel, normalizePost } from '../normalize.js';
import { accountSample, ideaSample, labelSample, postSample } from '../samples.js';

type Raw = Record<string, any>;

const FIND_IDEA_MAX_PAGES = 5;

const sameText = (left: unknown, right: unknown): boolean =>
  String(left ?? '').trim().toLowerCase() === String(right ?? '').trim().toLowerCase();

const withoutAt = (value: unknown): string => String(value ?? '').trim().replace(/^@/, '');

export const findPost = {
  key: 'find_post',
  noun: 'Post',
  display: { label: 'Find Post', description: 'Finds the latest post matching a text, status or channel.' },
  operation: {
    inputFields: [
      { key: 'search', label: 'Text', helpText: 'Part of the post text, ignoring case.' },
      {
        key: 'status',
        label: 'Status',
        choices: [
          { value: 'draft', label: 'Draft', sample: 'draft' },
          { value: 'scheduled', label: 'Scheduled', sample: 'scheduled' },
          { value: 'pending_approval', label: 'Waiting for approval', sample: 'pending_approval' },
          { value: 'published', label: 'Published', sample: 'published' },
          { value: 'failed', label: 'Failed', sample: 'failed' },
        ],
      },
      { ...channelField, required: false, altersDynamicFields: false, helpText: 'Only posts on this channel.' },
    ] as InputField[],
    perform: async (z: ZObject, bundle: Bundle) => {
      const input = bundle.inputData as Raw;
      const params: Raw = {};

      if (filled(input.search)) {
        params.search = input.search;
      }

      if (filled(input.status)) {
        params.status = input.status;
      }

      if (filled(input.social_account_id)) {
        params['channels[]'] = input.social_account_id;
      }

      const response = await z.request({ url: apiUrl('/posts'), params });
      const [first] = (response.data as { data: Raw[] }).data;

      return first ? [normalizePost(first)] : [];
    },
    sample: postSample,
  },
};

export const findIdea = {
  key: 'find_idea',
  noun: 'Idea',
  display: {
    label: 'Find Idea',
    description: `Finds an idea whose title contains a text, ignoring case. Looks at the ${FIND_IDEA_MAX_PAGES} newest pages of ideas.`,
  },
  operation: {
    inputFields: [{ key: 'title', label: 'Title', required: true }] as InputField[],
    perform: async (z: ZObject, bundle: Bundle) => {
      const wanted = String(bundle.inputData.title ?? '').trim().toLowerCase();

      for (let page = 1; page <= FIND_IDEA_MAX_PAGES; page += 1) {
        const response = await z.request({ url: apiUrl('/ideas'), params: { page } });
        const body = response.data as { data: Raw[]; meta: { last_page: number } };
        const match = body.data.find((idea) => String(idea.title ?? '').toLowerCase().includes(wanted));

        if (match) {
          return [normalizeIdea(match)];
        }

        if (page >= body.meta.last_page) {
          break;
        }
      }

      return [];
    },
    sample: ideaSample,
  },
};

export const findSocialAccount = {
  key: 'find_social_account',
  noun: 'Social Account',
  display: { label: 'Find Social Account', description: 'Finds a connected social account by its name or username.' },
  operation: {
    inputFields: [{ key: 'name', label: 'Name or Username', required: true }] as InputField[],
    perform: async (z: ZObject, bundle: Bundle) => {
      const wanted = withoutAt(bundle.inputData.name);
      const match = (await fetchAllPages(z, '/social-accounts')).find(
        (account) => sameText(account.display_name, wanted) || sameText(account.username, wanted),
      );

      return match ? [normalizeAccount(match)] : [];
    },
    sample: accountSample,
  },
};

export const findLabel = {
  key: 'find_label',
  noun: 'Label',
  display: { label: 'Find Label', description: 'Finds a label by its name, ignoring case.' },
  operation: {
    inputFields: [{ key: 'name', label: 'Name', required: true }] as InputField[],
    perform: async (z: ZObject, bundle: Bundle) => {
      const match = (await fetchAllPages(z, '/labels')).find((label) => sameText(label.name, bundle.inputData.name));

      return match ? [normalizeLabel(match)] : [];
    },
    sample: labelSample,
  },
};

export const searches = [findPost, findIdea, findSocialAccount, findLabel];

export const searchOrCreates = [
  { key: 'find_label', display: { label: 'Find or Create Label', description: 'Finds a label by name, or creates it.' }, search: 'find_label', create: 'create_label' },
];
