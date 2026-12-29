import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Se o merge é barrado só se vê no GitHub. Aqui ficam as propriedades que, se
// alguém mudar, travam todo PR, soltam o merge ou deixam o deploy sem resposta.

const caminho = join(resolve(import.meta.dirname, '..'), '.github/workflows/verificacao.yml');
const semComentarios = (texto: string) => texto.replace(/(^|\s)#.*$/gm, '');
const workflow = existsSync(caminho) ? semComentarios(readFileSync(caminho, 'utf8')) : '';

describe('check "Verificação do código" (RNT-20, RNT-21)', () => {
  it('roda a verificação completa, sem engolir a falha', () => {
    expect(workflow).toContain('run: scripts/verificar.sh --tudo\n');
    expect(workflow).not.toMatch(/continue-on-error|\n\s*(- )?if:/);
  });

  it('roda em todo PR e na main, sem filtro de caminhos', () => {
    expect(workflow).toMatch(/\non:\n {2}pull_request:\n {2}push:\n {4}branches: \[main\]\n/);
    expect(workflow).not.toMatch(/paths/);
  });

  it('mantém o nome que a regra da main exige', () => {
    expect(workflow).toContain('    name: Verificação do código\n');
  });

  it('só lê o repositório, em máquina do GitHub', () => {
    expect(workflow).toContain('\npermissions:\n  contents: read\n');
    expect(workflow).not.toMatch(/: write|secrets\.|pull_request_target/);
    expect(workflow.match(/runs-on: .*/g)).toEqual(['runs-on: ubuntu-latest']);
  });
});
