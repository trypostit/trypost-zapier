import type { ZObject } from 'zapier-platform-core';

import type { Paginated, QueryParams, TryPostRequest } from '@/types/api.js';

export const apiUrl = (path: string): string => `${process.env.TRYPOST_API_URL ?? 'https://app.trypost.it/api'}${path}`;

export const request = async <T>(z: ZObject, path: string, options: Omit<TryPostRequest, 'url'> = {}): Promise<T> => {
  const response = await z.request({ removeMissingValuesFrom: { params: true }, ...options, url: apiUrl(path) });

  return response.data as T;
};

export const fetchPage = <T>(z: ZObject, path: string, params: QueryParams = {}): Promise<Paginated<T>> => request<Paginated<T>>(z, path, { params });

export const fetchAllPages = async <T>(z: ZObject, path: string, params: QueryParams = {}): Promise<T[]> => {
  const items: T[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const body = await fetchPage<T>(z, path, { ...params, page });

    items.push(...body.data);
    lastPage = body.meta.last_page;
    page += 1;
  } while (page <= lastPage);

  return items;
};
