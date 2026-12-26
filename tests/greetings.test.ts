import { expect, it } from 'vitest';
import { greeting, greetings } from '../src/greetings';

it('krčmár pozná aspoň 30 rôznych viet v oboch jazykoch', () => {
  for (const language of ['sk', 'en'] as const) expect(new Set(greetings.map((line) => line[language])).size).toBeGreaterThanOrEqual(30);
});

it('žiadna veta sa nezopakuje, kým nezaznejú všetky, ani dve za sebou', () => {
  const heard = greetings.map(() => greeting(() => 0));
  expect(new Set(heard).size).toBe(greetings.length);
  expect(greeting((count) => count - 1)).not.toBe(heard.at(-1));
});
