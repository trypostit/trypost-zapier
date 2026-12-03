import type { Bundle, InputField, PlainInputField, ZObject } from 'zapier-platform-core';

import { apiUrl } from '@/constants.js';
import { filled, labelsField } from '@/fields.js';
import { normalizeIdea, normalizeLabel } from '@/normalize.js';
import { ideaSample, labelSample } from '@/samples.js';
import type { ApiRecord } from '@/types/api.js';

const DEFAULT_LABEL_COLOR = '#6366F1';
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

const pick = (inputData: ApiRecord, keys: string[]): ApiRecord =>
  Object.fromEntries(keys.filter((key) => filled(inputData[key])).map((key) => [key, inputData[key]]));

const ideaIdField: PlainInputField = {
  key: 'idea_id',
  label: 'Idea',
  required: true,
  dynamic: 'idea_list.id.name',
  search: 'find_idea.id',
  helpText: 'Pick an idea, or use the ID from a TryPost trigger or the Find Idea search.',
};

const stageField: PlainInputField = { key: 'idea_stage_id', label: 'Stage', dynamic: 'idea_stage_list.id.name', helpText: 'Leave empty for Unassigned.' };

const IDEA_KEYS = ['title', 'body', 'idea_stage_id', 'label_ids'];

const sendIdea = async (z: ZObject, method: 'POST' | 'PUT', path: string, body: ApiRecord) =>
  normalizeIdea((await z.request({ url: apiUrl(path), method, body })).data as ApiRecord);

export const createIdea = {
  key: 'create_idea',
  noun: 'Idea',
  display: { label: 'Create Idea', description: 'Adds an idea to the TryPost ideas board.' },
  operation: {
    inputFields: [
      { key: 'title', label: 'Title' },
      { key: 'body', label: 'Body', type: 'text' },
      stageField,
      labelsField,
    ] as InputField[],
    perform: (z: ZObject, bundle: Bundle) => sendIdea(z, 'POST', '/ideas', pick(bundle.inputData, IDEA_KEYS)),
    sample: ideaSample,
  },
};

export const updateIdea = {
  key: 'update_idea',
  noun: 'Idea',
  display: { label: 'Update Idea', description: 'Changes the title, body, stage or labels of an idea. Empty fields are left as they are.' },
  operation: {
    inputFields: [ideaIdField, { key: 'title', label: 'Title' }, { key: 'body', label: 'Body', type: 'text' }, stageField, labelsField] as InputField[],
    perform: (z: ZObject, bundle: Bundle) =>
      sendIdea(z, 'PUT', `/ideas/${bundle.inputData.idea_id}`, pick(bundle.inputData, IDEA_KEYS)),
    sample: ideaSample,
  },
};

export const moveIdea = {
  key: 'move_idea',
  noun: 'Idea',
  display: { label: 'Move Idea to Stage', description: 'Moves an idea to another stage of the ideas board.' },
  operation: {
    inputFields: [ideaIdField, { ...stageField, required: true }] as InputField[],
    perform: (z: ZObject, bundle: Bundle) =>
      sendIdea(z, 'PUT', `/ideas/${bundle.inputData.idea_id}`, { idea_stage_id: bundle.inputData.idea_stage_id }),
    sample: ideaSample,
  },
};

export const deleteIdea = {
  key: 'delete_idea',
  noun: 'Idea',
  display: { label: 'Delete Idea', description: 'Deletes an idea from TryPost.' },
  operation: {
    inputFields: [ideaIdField],
    perform: async (z: ZObject, bundle: Bundle) => {
      await z.request({ url: apiUrl(`/ideas/${bundle.inputData.idea_id}`), method: 'DELETE' });

      return { id: bundle.inputData.idea_id, deleted: true };
    },
    sample: { id: ideaSample.id, deleted: true },
  },
};

export const createLabel = {
  key: 'create_label',
  noun: 'Label',
  display: { label: 'Create Label', description: 'Creates a label to organize posts and ideas.' },
  operation: {
    inputFields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'color', label: 'Color', helpText: `Hex color like ${DEFAULT_LABEL_COLOR}.`, default: DEFAULT_LABEL_COLOR },
    ] as InputField[],
    perform: async (z: ZObject, bundle: Bundle) => {
      const color = bundle.inputData.color || DEFAULT_LABEL_COLOR;

      if (!HEX_COLOR.test(String(color))) {
        throw new z.errors.Error('Color must be a hex color like #RRGGBB.', 'InvalidData', 400);
      }

      const response = await z.request({ url: apiUrl('/labels'), method: 'POST', body: { name: bundle.inputData.name, color } });

      return normalizeLabel(response.data as ApiRecord);
    },
    sample: labelSample,
  },
};
