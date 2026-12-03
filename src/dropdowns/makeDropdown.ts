import type { Bundle, ZObject } from 'zapier-platform-core';

export const makeDropdown = (
  key: string,
  noun: string,
  perform: (z: ZObject, bundle: Bundle) => Promise<{ id: string; name: string }[]>,
) => ({
  key,
  noun,
  display: { label: `List ${noun}s`, description: `Lists ${noun}s for dropdowns.`, hidden: true },
  operation: { perform, sample: { id: '1', name: noun } },
});

export const makePagedDropdown = (
  key: string,
  noun: string,
  perform: (z: ZObject, bundle: Bundle) => Promise<{ id: string; name: string }[]>,
) => {
  const dropdown = makeDropdown(key, noun, perform);

  return { ...dropdown, operation: { ...dropdown.operation, canPaginate: true } };
};
