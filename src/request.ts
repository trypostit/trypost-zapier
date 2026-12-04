import type { ZObject } from 'zapier-platform-core';

import type { Deleted, Paginated, QueryParams, TryPostRequest } from '@/types/api.js';

export const DEFAULT_API_URL = 'https://app.trypost.it/api';

export const apiUrl = (path: string): string => `${process.env.TRYPOST_API_URL ?? DEFAULT_API_URL}${path}`;

export const request = async <T>(z: ZObject, path: string, options: Omit<TryPostRequest, 'url'> = {}): Promise<T> => {
  const response = await z.request({ removeMissingValuesFrom: { params: true }, ...options, url: apiUrl(path) });

  return response.data as T;
};

export const fetchPage = <T>(z: ZObject, path: string, params: QueryParams = {}): Promise<Paginated<T>> => request<Paginated<T>>(z, path, { params });

export const fetchList = async <T>(z: ZObject, path: string, params: QueryParams = {}): Promise<T[]> => (await fetchPage<T>(z, path, params)).data;

export const fetchAllPages = async <T>(z: ZObject, path: string, params: QueryParams = {}): Promise<T[]> => {
  const items: T[] = [];

  for (let page = 1, lastPage = 1; page <= lastPage; page += 1) {
    const body = await fetchPage<T>(z, path, { ...params, page });

    items.push(...body.data);
    lastPage = body.meta.last_page;
  }

  return items;
};

export const deleteRecord = async (z: ZObject, path: string, id: string): Promise<Deleted> => {
  await request<unknown>(z, path, { method: 'DELETE' });

  return { id, deleted: true };
};
