import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Que o achado barra o merge só se vê no GitHub (PRs de prova do card 2.2). Aqui
// fica o que, se alguém mudar, deixa uma falha passar sem ninguém perceber.

const ler = (arquivo: string) => {
  const caminho = join(resolve(import.meta.dirname, '..'), '.github', arquivo);
  return existsSync(caminho) ? readFileSync(caminho, 'utf8').replace(/(^|\s)#.*$/gm, '') : '';
};
const dependencias = ler('workflows/dependencias.yml');
const codeql = ler('workflows/codeql.yml');
const agendada = ler('workflows/varredura-agendada.yml');
const dependabot = ler('dependabot.yml');

describe('segurança automática no CI (RNF-P-09, RNT-21)', () => {
  it('reprova PR com dependência de vulnerabilidade alta, inclusive de desenvolvimento', () => {
    expect(dependencias).toMatch(/\non:\n {2}pull_request:\n/);
    expect(dependencias).toContain('    name: Dependências vulneráveis\n');
    expect(dependencias).toContain('fail-on-severity: high\n');
    expect(dependencias).toContain('fail-on-scopes: runtime, development, unknown\n');
    expect(dependencias).not.toMatch(/warn-only|allow-ghsas/);
  });

  it('passa o CodeQL em todo PR, na main e toda semana', () => {
    expect(codeql).toMatch(/\non:\n {2}pull_request:\n {2}push:\n {4}branches: \[main\]\n {2}schedule:\n/);
    expect(codeql).toContain('language: [javascript-typescript, actions]\n');
  });

  it('procura toda semana vulnerabilidade publicada depois do merge e gera alerta', () => {
    expect(agendada).toMatch(/\non:\n {2}schedule:\n/);
    expect(agendada).toContain('upload-sarif: true\n');
  });

  it('não pula passo, não filtra caminhos e não usa segredo', () => {
    for (const workflow of [dependencias, codeql, agendada]) {
      expect(workflow).not.toBe('');
      expect(workflow).not.toMatch(/continue-on-error|\n\s*(- )?if:|paths|secrets|pull_request_target/);
    }
  });

  it('o Dependabot cuida também do npm', () => {
    expect(dependabot).toContain('package-ecosystem: npm\n');
  });
});
