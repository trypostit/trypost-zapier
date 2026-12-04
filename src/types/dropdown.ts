import type { Platform } from '@/types/socialAccount.js';

export type DropdownOption = { id: string; name: string };

export type DropdownOptions = { canPaginate?: boolean };

export type ContentTypeOption = { value: string; label: string };

export type PlatformContentTypes = { platform: Platform; content_types: ContentTypeOption[] };

export type ContentTypesResponse = { platforms: PlatformContentTypes[] };

export type PinterestBoardsResponse = { boards: DropdownOption[] };

export type DiscordChannelsResponse = { channels: DropdownOption[] };

export type TikTokCreatorInfo = { privacy_level_options: string[] };
