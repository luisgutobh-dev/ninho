import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

// Roda o comando do hook Stop como o Claude Code roda, com um verificar.sh de mentira
// no lugar do real: o hook chama o real, que chama estes testes.

interface Configuracao {
  hooks?: { Stop: { hooks: { command: string; timeout: number }[] }[] };
  enabledPlugins: Record<string, boolean>;
  permissions: { deny: string[] };
}

const raiz = resolve(import.meta.dirname, '..');
const configuracao = JSON.parse(readFileSync(join(raiz, '.claude/settings.json'), 'utf8')) as Configuracao;
const hook = configuracao.hooks?.Stop[0]?.hooks[0];
const pastas: string[] = [];

afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true });
});

function encerrarCom(verificar: string) {
  const projeto = mkdtempSync(join(tmpdir(), 'hook stop-'));
  pastas.push(projeto);
  mkdirSync(join(projeto, 'scripts'));
  writeFileSync(join(projeto, 'scripts/verificar.sh'), verificar);
  if (!hook) throw new Error('o .claude/settings.json não tem o hook Stop');
  return spawnSync('sh', ['-c', hook.command], {
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: projeto },
  });
}

describe('hook Stop', () => {
  it('segura o agente com código 2 e mostra a saída da falha', () => {
    const { status, stderr } = encerrarCom('echo "teste quebrado"; exit 1');
    expect(status).toBe(2);
    expect(stderr).toContain('teste quebrado');
  });

  // Com a saída padrão vazia e "No such file" no erro, o Claude Code conclui que o script
  // do hook não existe e deixa o agente encerrar: https://code.claude.com/docs/en/hooks
  it('segura também quando a falha fala de um arquivo que não existe', () => {
    const { status, stdout } = encerrarCom('echo "ENOENT: No such file or directory"; exit 1');
    expect(status).toBe(2);
    expect(stdout.trim()).not.toBe('');
  });

  it('libera com código 0 quando a verificação passa', () => {
    expect(encerrarCom('echo "Tudo certo."').status).toBe(0);
  });

  it('desiste em até 2 minutos', () => {
    expect(hook?.timeout).toBeLessThanOrEqual(120);
  });

  it('convive com os bloqueios de leitura e o plugin', () => {
    expect(hook).toBeDefined();
    expect(configuracao.enabledPlugins['pipedev@pipedev']).toBe(true);
    expect(configuracao.permissions.deny).toEqual(
      expect.arrayContaining([
        'Read(.env)',
        'Read(.env.local)',
        'Read(.claude/dados-sensiveis.local.txt)',
        'Read(~/.claude/dados-sensiveis.txt)',
      ]),
    );
  });
});
