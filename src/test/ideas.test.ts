import { describe, expect, it } from 'vitest';

import { createIdea, deleteIdea, moveIdea, updateIdea } from '@/creates/ideas.js';
import { createLabel } from '@/creates/labels.js';
import { normalizeIdea, normalizeLabel } from '@/normalize.js';
import { restIdea, restLabel } from '@/test/fixtures/api.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import type { IdeaRequestBody } from '@/types/idea.js';
import type { LabelRequestBody } from '@/types/label.js';

describe('ideas', () => {
  it('create sends only the filled fields', async () => {
    api()
      .post('/ideas', { title: 'Holiday campaign', idea_stage_id: 's1', label_ids: ['l1'] } satisfies IdeaRequestBody)
      .reply(201, restIdea);

    const result = await appTester(createIdea.operation.perform, bundleWith({ title: 'Holiday campaign', body: '', idea_stage_id: 's1', label_ids: ['', 'l1'] }));

    expect(result).toEqual(normalizeIdea(restIdea));
  });

  it('update sends only the filled fields', async () => {
    api()
      .put('/ideas/i1', { body: 'More notes' } satisfies IdeaRequestBody)
      .reply(200, restIdea);

    await appTester(updateIdea.operation.perform, bundleWith({ idea_id: 'i1', title: '', body: 'More notes', label_ids: [''] }));
  });

  it('move updates the stage only', async () => {
    api()
      .put('/ideas/i1', { idea_stage_id: 's2' } satisfies IdeaRequestBody)
      .reply(200, { ...restIdea, idea_stage_id: 's2' });

    expect(await appTester(moveIdea.operation.perform, bundleWith({ idea_id: 'i1', idea_stage_id: 's2' }))).toEqual(
      normalizeIdea({ ...restIdea, idea_stage_id: 's2' }),
    );
  });

  it.each(['', undefined])('move refuses an empty stage instead of unassigning the idea (%j)', async (stage) => {
    await expect(appTester(moveIdea.operation.perform, bundleWith({ idea_id: 'i1', idea_stage_id: stage }))).rejects.toThrow(/Pick the stage/);
  });

  it('says an empty stage is Unassigned on create and unchanged on update', () => {
    const stageHelp = (fields: readonly { key: string; helpText?: string }[]) => fields.find((field) => field.key === 'idea_stage_id')?.helpText;

    expect(stageHelp(createIdea.operation.inputFields)).toBe('Leave empty for Unassigned.');
    expect(stageHelp(updateIdea.operation.inputFields)).toBe('Leave empty to keep the current stage.');
  });

  it('delete returns the id', async () => {
    api().delete('/ideas/i1').reply(204);

    expect(await appTester(deleteIdea.operation.perform, bundleWith({ idea_id: 'i1' }))).toEqual({ id: 'i1', deleted: true });
  });
});

describe('labels', () => {
  it.each([undefined, ''])('create defaults the color when it is %j', async (color) => {
    api()
      .post('/labels', { name: 'Launch', color: '#6366F1' } satisfies LabelRequestBody)
      .reply(201, restLabel);

    expect(await appTester(createLabel.operation.perform, bundleWith({ name: 'Launch', color }))).toEqual(normalizeLabel(restLabel));
  });

  it('create refuses a color that is not #RRGGBB', async () => {
    await expect(appTester(createLabel.operation.perform, bundleWith({ name: 'Launch', color: 'red' }))).rejects.toThrow(/#RRGGBB/);
  });
});
