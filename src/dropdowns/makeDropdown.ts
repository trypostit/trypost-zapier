import type { Bundle, ZObject } from 'zapier-platform-core';

import type { DropdownOption } from '@/types/dropdown.js';

export const makeDropdown = (
  key: string,
  noun: string,
  perform: (z: ZObject, bundle: Bundle) => Promise<DropdownOption[]>,
) => ({
  key,
  noun,
  display: { label: `List ${noun}s`, description: `Lists ${noun}s for dropdowns.`, hidden: true },
  operation: { perform, sample: { id: '1', name: noun } },
});

export const makePagedDropdown = (
  key: string,
  noun: string,
  perform: (z: ZObject, bundle: Bundle) => Promise<DropdownOption[]>,
) => {
  const dropdown = makeDropdown(key, noun, perform);

  return { ...dropdown, operation: { ...dropdown.operation, canPaginate: true } };
};
