import { describe, expect, it } from 'vitest';

import packageJson from '../../package.json' with { type: 'json' };
import { App } from '@/test/helpers.js';

const operations = () => [
  ...Object.values(App.triggers ?? {}),
  ...Object.values(App.creates ?? {}),
  ...Object.values(App.searches ?? {}),
] as any[];

describe('app definition', () => {
  it('every trigger, create and search has sample data', () => {
    for (const operation of operations()) {
      expect(operation.operation.sample, operation.key).toBeTruthy();
    }
  });

  it('every visible operation has a label and a description', () => {
    for (const operation of operations().filter((item) => !item.display.hidden)) {
      expect(operation.display.label, operation.key).toBeTruthy();
      expect(operation.display.description.length, operation.key).toBeGreaterThan(20);
    }
  });

  it('the description starts with "TryPost is a" and is at most 140 characters', () => {
    expect(packageJson.description.startsWith('TryPost is a')).toBe(true);
    expect(packageJson.description.length).toBeLessThanOrEqual(140);
  });

  it('no trigger is a static hook', () => {
    for (const trigger of Object.values(App.triggers ?? {}) as any[]) {
      if (trigger.operation.type === 'hook') {
        expect(trigger.operation.performSubscribe, trigger.key).toBeTypeOf('function');
        expect(trigger.operation.performUnsubscribe, trigger.key).toBeTypeOf('function');
        expect(trigger.operation.performList, trigger.key).toBeTypeOf('function');
      }
    }
  });

  it('has the full scope of the design', () => {
    const visible = (group: Record<string, any> = {}) => Object.values(group).filter((item: any) => !item.display.hidden).length;

    expect(visible(App.triggers)).toBe(11);
    expect(visible(App.creates)).toBe(15);
    expect(visible(App.searches)).toBe(4);
  });
});
