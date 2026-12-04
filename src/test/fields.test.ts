import type { Bundle, ZObject } from 'zapier-platform-core';
import { describe, expect, it } from 'vitest';

import { buildMeta, networkFields } from '@/fields.js';
import { appTester, bundleWith, mockPage } from '@/test/helpers.js';
import type { PostInput } from '@/types/post.js';
import type { ApiSocialAccount, Platform } from '@/types/socialAccount.js';

const account = (id: string, platform: Platform): ApiSocialAccount => ({ id, platform, display_name: 'Acme', username: 'acme', status: 'connected' });

const metaFor = (input: PostInput) => appTester((z: ZObject, bundle: Bundle<PostInput>) => buildMeta(z, bundle.inputData), bundleWith(input));

describe('network fields', () => {
  it.each([
    ['pinterest', { key: 'board_id', required: true, dynamic: 'pinterest_board_list.id.name' }],
    ['discord', { key: 'channel_id', required: true, dynamic: 'discord_channel_list.id.name' }],
    ['tiktok', { key: 'privacy_level', required: true, dynamic: 'tiktok_privacy_list.id.name' }],
    ['youtube', { key: 'title' }],
  ] as const)('asks %s channels for their setting', async (platform, field) => {
    mockPage('/social-accounts', [account('a1', platform)]);

    expect(await appTester(networkFields, bundleWith({ social_account_id: 'a1' }))).toEqual([expect.objectContaining(field)]);
  });

  it('asks nothing of a network without settings', async () => {
    mockPage('/social-accounts', [account('a1', 'bluesky')]);

    expect(await appTester(networkFields, bundleWith({ social_account_id: 'a1' }))).toEqual([]);
  });

  it('asks nothing of a channel that is gone', async () => {
    mockPage('/social-accounts', [account('a1', 'pinterest')]);

    expect(await appTester(networkFields, bundleWith({ social_account_id: 'gone' }))).toEqual([]);
  });

  it('asks nothing before a channel is chosen', async () => {
    expect(await appTester(networkFields, bundleWith({}))).toEqual([]);
  });
});

describe('buildMeta', () => {
  it('merges the JSON with every network field', async () => {
    expect(await metaFor({ meta_json: '{"link":"https://x.com"}', board_id: 'b1', channel_id: 'c1', privacy_level: 'SELF_ONLY', title: 'Hi' })).toEqual({
      link: 'https://x.com',
      board_id: 'b1',
      channel_id: 'c1',
      privacy_level: 'SELF_ONLY',
      title: 'Hi',
    });
  });

  it('lets a network field win over the same key in the JSON', async () => {
    expect(await metaFor({ meta_json: '{"board_id":"x"}', board_id: 'b1' })).toEqual({ board_id: 'b1' });
  });

  it('is undefined for an empty JSON object', async () => {
    expect(await metaFor({ meta_json: '{}' })).toBeUndefined();
  });

  it('is undefined when nothing is set', async () => {
    expect(await metaFor({ meta_json: '', board_id: '' })).toBeUndefined();
  });

  it.each(['[1]', 'null', '"text"', '{not json'])('refuses %s as network settings', async (json) => {
    await expect(metaFor({ meta_json: json })).rejects.toThrow(/Network settings must be a JSON object/);
  });
});
