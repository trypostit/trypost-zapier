import { describe, expect, it } from 'vitest';

import packageJson from '../../package.json' with { type: 'json' };
import { App } from '@/test/helpers.js';

type Operation = { key: string; display: { label: string; description: string; hidden?: boolean }; operation: { sample?: object } };

const operations = (): Operation[] => [
  ...Object.values(App.triggers ?? {}),
  ...Object.values(App.creates ?? {}),
  ...Object.values(App.searches ?? {}),
];

const isVisible = (operation: Operation): boolean => operation.display.hidden !== true;

describe('app definition', () => {
  it('every trigger, create and search has sample data', () => {
    for (const operation of operations()) {
      expect(operation.operation.sample, operation.key).toBeTruthy();
    }
  });

  it('every visible operation has a label and a description', () => {
    for (const operation of operations().filter(isVisible)) {
      expect(operation.display.label, operation.key).toBeTruthy();
      expect(operation.display.description.length, operation.key).toBeGreaterThan(20);
    }
  });

  it('the description starts with "TryPost is a" and is at most 140 characters', () => {
    expect(packageJson.description.startsWith('TryPost is a')).toBe(true);
    expect(packageJson.description.length).toBeLessThanOrEqual(140);
  });

  it('no trigger is a static hook', () => {
    for (const trigger of Object.values(App.triggers ?? {})) {
      if ('type' in trigger.operation) {
        expect(trigger.operation.performSubscribe, trigger.key).toBeTypeOf('function');
        expect(trigger.operation.performUnsubscribe, trigger.key).toBeTypeOf('function');
        expect(trigger.operation.performList, trigger.key).toBeTypeOf('function');
      }
    }
  });

  it('has the full scope of the design', () => {
    const visible = (group: Record<string, Operation> = {}): number => Object.values(group).filter(isVisible).length;

    expect(visible(App.triggers)).toBe(11);
    expect(visible(App.creates)).toBe(15);
    expect(visible(App.searches)).toBe(4);
  });
});
