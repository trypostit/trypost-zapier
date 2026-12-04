import type { Bundle, InputField, PlainInputField, ZObject } from 'zapier-platform-core';

import { invalidData, labelsField, present, presentList } from '@/fields.js';
import { normalizeIdea, normalizeLabel } from '@/normalize.js';
import { request } from '@/request.js';
import { ideaSample, labelSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { Deleted } from '@/types/api.js';
import type { ApiIdea, Idea, IdeaIdInput, IdeaInput, IdeaRequestBody, MoveIdeaInput, UpdateIdeaInput } from '@/types/idea.js';
import type { ApiLabel, CreateLabelInput, Label, LabelRequestBody } from '@/types/label.js';

const DEFAULT_LABEL_COLOR = '#6366F1';
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

const ideaBody = (input: IdeaInput): IdeaRequestBody => ({
  title: present(input.title),
  body: present(input.body),
  idea_stage_id: present(input.idea_stage_id),
  label_ids: presentList(input.label_ids),
});

const ideaIdField: PlainInputField = {
  key: 'idea_id',
  label: 'Idea',
  required: true,
  dynamic: 'idea_list.id.name',
  search: 'find_idea.id',
  helpText: 'Pick an idea, or use the ID from a TryPost trigger or the Find Idea search.',
};

const stageField: PlainInputField = { key: 'idea_stage_id', label: 'Stage', dynamic: 'idea_stage_list.id.name', helpText: 'Leave empty for Unassigned.' };

const ideaFields = [{ key: 'title', label: 'Title' }, { key: 'body', label: 'Body', type: 'text' }, stageField, labelsField] satisfies InputField[];

const sendIdea = async (z: ZObject, method: 'POST' | 'PUT', path: string, body: IdeaRequestBody): Promise<Idea> =>
  normalizeIdea(await request<ApiIdea>(z, path, { method, body }));

export const createIdea = {
  key: 'create_idea',
  noun: 'Idea',
  display: { label: 'Create Idea', description: 'Adds an idea to the TryPost ideas board.' },
  operation: {
    inputFields: ideaFields,
    perform: withInput((z: ZObject, bundle: Bundle<IdeaInput>) => sendIdea(z, 'POST', '/ideas', ideaBody(bundle.inputData))),
    sample: ideaSample,
  },
};

export const updateIdea = {
  key: 'update_idea',
  noun: 'Idea',
  display: { label: 'Update Idea', description: 'Changes the title, body, stage or labels of an idea. Empty fields are left as they are.' },
  operation: {
    inputFields: [ideaIdField, ...ideaFields] satisfies InputField[],
    perform: withInput((z: ZObject, bundle: Bundle<UpdateIdeaInput>) =>
      sendIdea(z, 'PUT', `/ideas/${bundle.inputData.idea_id}`, ideaBody(bundle.inputData)),
    ),
    sample: ideaSample,
  },
};

export const moveIdea = {
  key: 'move_idea',
  noun: 'Idea',
  display: { label: 'Move Idea to Stage', description: 'Moves an idea to another stage of the ideas board.' },
  operation: {
    inputFields: [ideaIdField, { ...stageField, required: true, helpText: 'The stage to move the idea to.' }] satisfies InputField[],
    perform: withInput((z: ZObject, bundle: Bundle<MoveIdeaInput>) =>
      sendIdea(z, 'PUT', `/ideas/${bundle.inputData.idea_id}`, { idea_stage_id: bundle.inputData.idea_stage_id }),
    ),
    sample: ideaSample,
  },
};

export const deleteIdea = {
  key: 'delete_idea',
  noun: 'Idea',
  display: { label: 'Delete Idea', description: 'Deletes an idea from TryPost.' },
  operation: {
    inputFields: [ideaIdField],
    perform: withInput(async (z: ZObject, bundle: Bundle<IdeaIdInput>): Promise<Deleted> => {
      await request<unknown>(z, `/ideas/${bundle.inputData.idea_id}`, { method: 'DELETE' });

      return { id: bundle.inputData.idea_id, deleted: true };
    }),
    sample: { id: ideaSample.id, deleted: true } satisfies Deleted,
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
