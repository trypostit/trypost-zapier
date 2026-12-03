import { describe, expect, it } from 'vitest';

import { normalizeIdea, normalizeLabel } from '@/normalize.js';
import { restIdea, restLabel } from '@/test/fixtures/posts.js';
import { api, appTester, bundleWith } from '@/test/helpers.js';
import { createIdea, createLabel, deleteIdea, moveIdea, updateIdea } from '@/creates/ideas.js';
import type { IdeaRequestBody } from '@/types/idea.js';

describe('ideas and labels', () => {
  it('create idea sends the filled fields', async () => {
    api()
      .post('/ideas', (body: IdeaRequestBody) => {
        expect(body).toEqual({ title: 'Holiday campaign', idea_stage_id: 's1', label_ids: ['l1'] });
        return true;
      })
      .reply(201, restIdea);

    const result = await appTester(
      createIdea.operation.perform,
      bundleWith({ title: 'Holiday campaign', body: '', idea_stage_id: 's1', label_ids: ['l1'] }),
    );

    expect(result).toEqual(normalizeIdea(restIdea));
  });

  it('create idea skips empty labels', async () => {
    api()
      .post('/ideas', (body: IdeaRequestBody) => {
        expect(body).toEqual({ title: 'Holiday campaign' });
        return true;
      })
      .reply(201, restIdea);

    await appTester(createIdea.operation.perform, bundleWith({ title: 'Holiday campaign', label_ids: [''] }));
  });

  it('update idea sends only the filled fields', async () => {
    api()
      .put('/ideas/i1', (body: IdeaRequestBody) => {
        expect(body).toEqual({ body: 'More notes' });
        return true;
      })
      .reply(200, restIdea);

    await appTester(updateIdea.operation.perform, bundleWith({ idea_id: 'i1', body: 'More notes' }));
  });

  it('move idea updates its stage', async () => {
    api()
      .put('/ideas/i1', (body: IdeaRequestBody) => {
        expect(body).toEqual({ idea_stage_id: 's2' });
        return true;
      })
      .reply(200, { ...restIdea, idea_stage_id: 's2' });

    const result = await appTester(moveIdea.operation.perform, bundleWith({ idea_id: 'i1', idea_stage_id: 's2' }));

    expect(result.idea_stage_id).toBe('s2');
  });

  it('delete idea returns the id', async () => {
    api().delete('/ideas/i1').reply(204);

    expect(await appTester(deleteIdea.operation.perform, bundleWith({ idea_id: 'i1' }))).toEqual({
      id: 'i1',
      deleted: true,
    });
  });

  it('create label defaults the color', async () => {
    api().post('/labels', { name: 'Launch', color: '#6366F1' }).reply(201, restLabel);

    const result = await appTester(createLabel.operation.perform, bundleWith({ name: 'Launch' }));

    expect(result).toEqual(normalizeLabel(restLabel));
  });

  it('create label refuses a color that is not #RRGGBB', async () => {
    await expect(
      appTester(createLabel.operation.perform, bundleWith({ name: 'Launch', color: 'red' })),
    ).rejects.toThrow(/#RRGGBB/);
  });
});
