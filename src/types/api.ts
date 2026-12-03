import type { HttpRequestOptionsWithUrl } from 'zapier-platform-core';

export type ApiRecord = Record<string, any>;

export type PaginationMeta = { current_page: number; last_page: number; per_page?: number; total?: number };

export type Paginated<T = ApiRecord> = { data: T[]; links: ApiRecord; meta: PaginationMeta };

export type ErrorBody = { message?: string; errors?: Record<string, string[]> };

export type TryPostRequest = HttpRequestOptionsWithUrl & { allowStatuses?: number[] };
