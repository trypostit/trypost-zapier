import type { Bundle, InputField, ZObject } from 'zapier-platform-core';

import { invalidData, present } from '@/fields.js';
import { normalizeLabel } from '@/normalize.js';
import { request } from '@/request.js';
import { labelSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { ApiLabel, CreateLabelInput, Label, LabelRequestBody } from '@/types/label.js';

const DEFAULT_LABEL_COLOR = '#6366F1';
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

export const createLabel = {
  key: 'create_label',
  noun: 'Label',
  display: { label: 'Create Label', description: 'Creates a label to organize posts and ideas.' },
  operation: {
    inputFields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'color', label: 'Color', helpText: `Hex color like ${DEFAULT_LABEL_COLOR}.`, default: DEFAULT_LABEL_COLOR },
    ] satisfies InputField[],
    perform: withInput(async (z: ZObject, bundle: Bundle<CreateLabelInput>): Promise<Label> => {
      const color = present(bundle.inputData.color) ?? DEFAULT_LABEL_COLOR;

      if (!HEX_COLOR.test(color)) {
        throw invalidData(z, 'Color must be a hex color like #RRGGBB.');
      }

      const body: LabelRequestBody = { name: bundle.inputData.name, color };

      return normalizeLabel(await request<ApiLabel>(z, '/labels', { method: 'POST', body }));
    }),
    sample: labelSample,
  },
};
