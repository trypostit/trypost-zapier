import type { HttpRequestOptionsWithUrl } from 'zapier-platform-core';

export type JsonObject = { [key: string]: unknown };

export type Blankable<T> = T | '';

export type QueryParams = { [key: string]: string | number | readonly string[] | undefined };

export type PaginationLinks = { first: string | null; last: string | null; prev: string | null; next: string | null };

export type PaginationMeta = { current_page: number; last_page: number; per_page: number; total: number };

export type Paginated<T> = { data: T[]; links: PaginationLinks; meta: PaginationMeta };

export type ErrorBody = { message?: string; errors?: Record<string, string[]> };

export type TryPostRequest = HttpRequestOptionsWithUrl & { allowStatuses?: number[] };

export type Person = { id: string; name: string };

export type Deleted = { id: string; deleted: true };
