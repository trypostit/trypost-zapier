import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { channelFilterField, filled, present } from '@/fields.js';
import { normalizeAccount, normalizeIdea, normalizeLabel, normalizePost } from '@/normalize.js';
import { fetchAllPages, fetchPage } from '@/request.js';
import { accountSample, ideaSample, labelSample, postSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { ApiIdea, FindIdeaInput, Idea } from '@/types/idea.js';
import type { ApiLabel, FindLabelInput, Label } from '@/types/label.js';
import type { ApiPost, FindPostInput, Post, PostListParams } from '@/types/post.js';
import type { ApiSocialAccount, FindSocialAccountInput, SocialAccount } from '@/types/socialAccount.js';

const FIND_IDEA_MAX_PAGES = 5;

const comparable = (value: string | null | undefined): string => (value ?? '').trim().toLowerCase();

const sameText = (left: string | null, right: string): boolean => comparable(left) === comparable(right);

const withoutAt = (value: string): string => value.trim().replace(/^@/, '');

const postListParams = (input: FindPostInput): PostListParams => ({
  search: present(input.search),
  status: present(input.status),
  'channels[]': present(input.social_account_id),
});

export const findPost = {
  key: 'find_post',
  noun: 'Post',
  display: {
    label: 'Find Post',
    description: 'Finds a post matching a text, status or channel. Posts without a date come first, then the latest by date.',
  },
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
      { ...channelFilterField, helpText: 'Only posts on this channel.' },
    ] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<FindPostInput>): Promise<Post[]> => {
      const params = postListParams(bundle.inputData);

      if (!Object.values(params).some(filled)) {
        return [];
      }

      const [first] = (await fetchPage<ApiPost>(z, '/posts', params)).data;

      return filled(first) ? [normalizePost(first)] : [];
    }),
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
    inputFields: [{ key: 'title', label: 'Title', required: true }] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<FindIdeaInput>): Promise<Idea[]> => {
      const wanted = comparable(bundle.inputData.title);

      if (!filled(wanted)) {
        return [];
      }

      for (let page = 1; page <= FIND_IDEA_MAX_PAGES; page += 1) {
        const body = await fetchPage<ApiIdea>(z, '/ideas', { page });
        const match = body.data.find((idea) => comparable(idea.title).includes(wanted));

        if (filled(match)) {
          return [normalizeIdea(match)];
        }

        if (page >= body.meta.last_page) {
          break;
        }
      }

      return [];
    }),
    sample: ideaSample,
  },
};

export const findSocialAccount = {
  key: 'find_social_account',
  noun: 'Social Account',
  display: { label: 'Find Social Account', description: 'Finds a connected social account by its name or username.' },
  operation: {
    inputFields: [{ key: 'name', label: 'Name or Username', required: true }] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<FindSocialAccountInput>): Promise<SocialAccount[]> => {
      const wanted = withoutAt(comparable(bundle.inputData.name));

      if (!filled(wanted)) {
        return [];
      }

      const match = (await fetchAllPages<ApiSocialAccount>(z, '/social-accounts')).find(
        (account) => sameText(account.display_name, wanted) || sameText(account.username, wanted),
      );

      return filled(match) ? [normalizeAccount(match)] : [];
    }),
    sample: accountSample,
  },
};

export const findLabel = {
  key: 'find_label',
  noun: 'Label',
  display: { label: 'Find Label', description: 'Finds a label by its name, ignoring case.' },
  operation: {
    inputFields: [{ key: 'name', label: 'Name', required: true }] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<FindLabelInput>): Promise<Label[]> => {
      const wanted = comparable(bundle.inputData.name);

      if (!filled(wanted)) {
        return [];
      }

      const match = (await fetchAllPages<ApiLabel>(z, '/labels')).find((label) => sameText(label.name, wanted));

      return filled(match) ? [normalizeLabel(match)] : [];
    }),
    sample: labelSample,
  },
};

export const searches = [findPost, findIdea, findSocialAccount, findLabel];

export const searchOrCreates = [
  { key: 'find_label', display: { label: 'Find or Create Label', description: 'Finds a label by name, or creates it.' }, search: 'find_label', create: 'create_label' },
];
