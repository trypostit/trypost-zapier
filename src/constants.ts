export const apiUrl = (path: string): string => `${process.env.TRYPOST_API_URL ?? 'https://app.trypost.it/api'}${path}`;
