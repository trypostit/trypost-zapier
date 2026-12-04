import type { Bundle, ZObject } from 'zapier-platform-core';

import { withInput } from '@/bundle.js';
import type { DropdownOption } from '@/types/dropdown.js';
import type { ChannelInput } from '@/types/socialAccount.js';

export const makeDropdown = (
  key: string,
  noun: string,
  perform: (z: ZObject, bundle: Bundle<ChannelInput>) => Promise<DropdownOption[]>,
  options: { canPaginate?: boolean } = {},
) => ({
  key,
  noun,
  display: { label: `List ${noun}s`, description: `Lists ${noun}s for dropdowns.`, hidden: true },
  operation: { perform: withInput(perform), canPaginate: options.canPaginate ?? false, sample: { id: '1', name: noun } satisfies DropdownOption },
});
