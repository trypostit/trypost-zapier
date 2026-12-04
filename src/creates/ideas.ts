import type { Bundle, InputField, PlainInputField, ZObject } from 'zapier-platform-core';

import { filled, invalidData, labelsField, present, presentList } from '@/fields.js';
import { normalizeIdea } from '@/normalize.js';
import { deleteRecord, request } from '@/request.js';
import { deletedIdeaSample, ideaSample } from '@/samples.js';
import { withInput } from '@/bundle.js';
import type { Deleted } from '@/types/api.js';
import type { ApiIdea, Idea, IdeaIdInput, IdeaInput, IdeaRequestBody, MoveIdeaInput, UpdateIdeaInput } from '@/types/idea.js';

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

const stageField: PlainInputField = { key: 'idea_stage_id', label: 'Stage', dynamic: 'idea_stage_list.id.name' };

const ideaFields = (stageHelpText: string) =>
  [{ key: 'title', label: 'Title' }, { key: 'body', label: 'Body', type: 'text' }, { ...stageField, helpText: stageHelpText }, labelsField] satisfies InputField[];

const sendIdea = async (z: ZObject, method: 'POST' | 'PUT', path: string, body: IdeaRequestBody): Promise<Idea> =>
  normalizeIdea(await request<ApiIdea>(z, path, { method, body }));

export const createIdea = {
  key: 'create_idea',
  noun: 'Idea',
  display: { label: 'Create Idea', description: 'Adds an idea to the TryPost ideas board.' },
  operation: {
    inputFields: ideaFields('Leave empty for Unassigned.'),
    perform: withInput((z: ZObject, bundle: Bundle<IdeaInput>) => sendIdea(z, 'POST', '/ideas', ideaBody(bundle.inputData))),
    sample: ideaSample,
  },
};

export const updateIdea = {
  key: 'update_idea',
  noun: 'Idea',
  display: { label: 'Update Idea', description: 'Changes the title, body, stage or labels of an idea. Empty fields are left as they are.' },
  operation: {
    inputFields: [ideaIdField, ...ideaFields('Leave empty to keep the current stage.')] satisfies InputField[],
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
    perform: withInput(async (z: ZObject, bundle: Bundle<MoveIdeaInput>): Promise<Idea> => {
      const { idea_id: ideaId, idea_stage_id: stageId } = bundle.inputData;

      if (!filled(stageId)) {
        throw invalidData(z, 'Pick the stage to move the idea to.');
      }

      return sendIdea(z, 'PUT', `/ideas/${ideaId}`, { idea_stage_id: stageId });
    }),
    sample: ideaSample,
  },
};

export const deleteIdea = {
  key: 'delete_idea',
  noun: 'Idea',
  display: { label: 'Delete Idea', description: 'Deletes an idea from TryPost.' },
  operation: {
    inputFields: [ideaIdField],
    perform: withInput((z: ZObject, bundle: Bundle<IdeaIdInput>): Promise<Deleted> =>
      deleteRecord(z, `/ideas/${bundle.inputData.idea_id}`, bundle.inputData.idea_id),
    ),
    sample: deletedIdeaSample,
  },
};
