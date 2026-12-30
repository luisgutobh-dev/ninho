import { afterEach, describe, expect, it, vi } from 'vitest';
import { flagLigada } from './flags.js';

afterEach(() => vi.unstubAllEnvs());

describe('feature flags (RNT-19)', () => {
  it.each([
    [undefined, false],
    ['', false],
    ['false', false],
    ['sim', false],
    ['true', true],
  ])('com o valor %j, identidade-e-familia vale %j', (valor, esperado) => {
    vi.stubEnv('FLAG_IDENTIDADE_E_FAMILIA', valor);
    expect(flagLigada('identidade-e-familia')).toBe(esperado);
  });
});
