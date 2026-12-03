import type { Platform } from '@/types/socialAccount.js';

export type DropdownOption = { id: string; name: string };

export type ContentTypeOption = { value: string; label: string };

export type ContentTypesResponse = { platforms: { platform: Platform; content_types: ContentTypeOption[] }[] };

export type PinterestBoardsResponse = { boards: { id: string; name: string }[] };

export type DiscordChannelsResponse = { channels: { id: string; name: string }[] };

export type TikTokCreatorInfo = { privacy_level_options: string[] };

export type ChannelInput = { social_account_id?: string };
