import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

// Roda o script do revisor com um `claude` de mentira no lugar do real: o que se
// testa é o que vai parar no PR em cada desfecho, sem gastar nada.

const raiz = resolve(import.meta.dirname, '..');
const pastas: string[] = [];

afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true });
});

function revisarCom(claude: string) {
  const pasta = mkdtempSync(join(tmpdir(), 'revisor-'));
  pastas.push(pasta);
  writeFileSync(join(pasta, 'claude'), `#!/usr/bin/env bash\n${claude}\n`, { mode: 0o755 });
  const comentario = join(pasta, 'comentario.md');
  const { status, stderr } = spawnSync('bash', [join(raiz, 'scripts/revisar-seguranca.sh'), '/plugin', comentario, 'c0mm1t'], {
    cwd: pasta,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${pasta}:${process.env.PATH ?? ''}`, CLAUDE_CODE_OAUTH_TOKEN: 'token-ficticio' },
  });
  return {
    status,
    stderr,
    comentario: existsSync(comentario) ? readFileSync(comentario, 'utf8') : '',
    argumentos: existsSync(join(pasta, 'argumentos')) ? readFileSync(join(pasta, 'argumentos'), 'utf8') : '',
  };
}

const responder = (resposta: object) => `cat <<'FIM'\n${JSON.stringify(resposta)}\nFIM`;

describe('revisor de segurança (RNT-21)', () => {
  it('leva ao PR a revisão que terminou', () => {
    const { status, comentario } = revisarCom(
      responder({ subtype: 'success', is_error: false, result: '## Revisão de segurança\n\nNenhum achado.\n\nRevisão completa: sim', total_cost_usd: 0.42 }),
    );
    expect(status).toBe(0);
    expect(comentario).toContain('Nenhum achado.');
    expect(comentario).toContain('US$ 0.42');
    expect(comentario).toContain('commit c0mm1t');
    expect(comentario).not.toContain('incompleta');
  });

  it('diz que ficou incompleta quando chega ao teto', () => {
    const { status, comentario } = revisarCom(
      `${responder({ subtype: 'error_max_budget_usd', is_error: true, total_cost_usd: 1.01 })}\nexit 1`,
    );
    expect(status).toBe(1);
    expect(comentario).toContain('Revisão de segurança incompleta');
    expect(comentario).toContain('teto de US$ 1');
    expect(comentario).toContain('commit c0mm1t');
  });

  // Aconteceu na prova com teto baixo: o Claude vê o orçamento acabando, resume e termina com sucesso.
  it.each([
    ['diz que não leu tudo', 'Achado 1.\n\nRevisão completa: não', 0.3],
    ['não diz se leu tudo', 'Achado 1.', 0.3],
    ['cita a confirmação no meio, mas termina com não', 'Achado 1.\nRevisão completa: sim\n\nRevisão completa: não', 0.3],
    ['não cabe num comentário', `Achado 1.${'x'.repeat(60_000)}\n\nRevisão completa: sim`, 0.3],
    ['passa do teto', 'Achado 1.\n\nRevisão completa: sim', 1.2],
  ])('publica como incompleta a revisão que %s', (_, result, total_cost_usd) => {
    const { status, comentario } = revisarCom(responder({ subtype: 'success', is_error: false, result, total_cost_usd }));
    expect(status).toBe(1);
    expect(comentario).toMatch(/^## Revisão de segurança incompleta\n/);
    expect(comentario).toContain('Achado 1.');
  });

  it.each([
    ['o claude cai sem responder', 'echo "sem credencial" >&2; exit 1'],
    ['a resposta vem vazia', responder({ subtype: 'success', is_error: false, result: '', total_cost_usd: 0.1 })],
    ['o claude devolve erro', responder({ subtype: 'success', is_error: true, result: 'Invalid API key', total_cost_usd: 0 })],
  ])('diz que ficou incompleta quando %s', (_, claude) => {
    const { status, comentario } = revisarCom(claude);
    expect(status).toBe(1);
    expect(comentario).toContain('Revisão de segurança incompleta');
  });

  it('mostra no log por que o claude parou', () => {
    const { stderr } = revisarCom(responder({ subtype: 'success', is_error: true, result: 'Invalid API key' }));
    expect(stderr).toContain('Invalid API key');
  });

  it('já deixa o aviso pronto se a execução for interrompida no meio', () => {
    const { comentario } = revisarCom('pkill -9 -f "$PWD/comentario.md"');
    expect(comentario).toContain('foi interrompida antes do fim');
  });

  it('não publica a credencial, mesmo que ela apareça na resposta', () => {
    const { status, comentario } = revisarCom(
      responder({ subtype: 'success', is_error: false, result: 'olha: token-ficticio', total_cost_usd: 0.1 }),
    );
    expect(status).toBe(1);
    expect(comentario).toContain('incompleta');
    expect(comentario).not.toContain('token-ficticio');
  });

  it('roda com o teto e o modelo decididos, só lendo e sem as configurações do PR', () => {
    const { argumentos } = revisarCom(
      `printf '%s\\n' "$@" > argumentos\n${responder({ subtype: 'success', is_error: false, result: 'ok', total_cost_usd: 0 })}`,
    );
    expect(argumentos).toContain('--max-budget-usd\n1\n');
    expect(argumentos).toContain('--model\nopus\n');
    expect(argumentos).toContain('--effort\nmedium\n');
    expect(argumentos).toContain('--restricted\n');
    expect(argumentos).toContain('--strict-mcp-config\n');
    expect(argumentos).toContain('--tools\nRead,Grep,Glob,Skill,Agent\n');
  });
});

describe('o que o revisor lê', () => {
  it('traz o código mesmo que o PR tente escondê-lo do diff', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'separar-'));
    pastas.push(pasta);
    const git = (...args: string[]) =>
      execFileSync('git', ['-c', 'user.name=Teste', '-c', 'user.email=teste@exemplo.invalid', ...args], { cwd: pasta });
    git('init', '-q');
    writeFileSync(join(pasta, 'a.ts'), 'antes\n');
    git('add', '.');
    git('commit', '-qm', 'main');
    writeFileSync(join(pasta, 'a.ts'), 'codigo escondido\n');
    writeFileSync(join(pasta, '.gitattributes'), '*.ts -diff\n');
    git('add', '.');
    git('commit', '-qm', 'PR');
    writeFileSync(join(pasta, 'evento.json'), JSON.stringify({ pull_request: { title: 'Título', body: null } }));

    execFileSync('bash', [join(raiz, 'scripts/separar-pr.sh'), 'evento.json'], { cwd: pasta });

    expect(readFileSync(join(pasta, 'revisao/pr.diff'), 'utf8')).toContain('+codigo escondido');
    expect(readFileSync(join(pasta, 'revisao/descricao.md'), 'utf8')).toBe('# Título\n\n\n');
  });
});

const caminho = join(raiz, '.github/workflows/revisor-seguranca.yml');
const workflow = existsSync(caminho) ? readFileSync(caminho, 'utf8').replace(/(^|\s)#.*$/gm, '') : '';

describe('workflow do revisor', () => {
  it('só roda quando a etiqueta entra, e nunca em PR de fork', () => {
    expect(workflow).toMatch(/\non:\n {2}pull_request:\n {4}types: \[labeled\]\n/);
    expect(workflow).toContain(
      "    if: github.event.label.name == 'revisar-seguranca' && github.event.pull_request.head.repo.full_name == github.repository\n",
    );
    expect(workflow).not.toContain('pull_request_target');
  });

  it('comenta, mas não aprova, mescla nem envia código', () => {
    expect(workflow).toContain('contents: read\n');
    expect(workflow.match(/[a-z-]+: write/g)).toEqual(['pull-requests: write']);
    expect(workflow).not.toMatch(/pr (merge|review)/);
  });

  it('instala o Claude Code pelo lockfile', () => {
    expect(workflow).toMatch(/npm ci /);
    expect(workflow).not.toMatch(/npm (install|i) /);
  });

  it('entrega a credencial só ao passo que revisa', () => {
    const comSegredo = workflow.split(/\n(?= {6}- )/).filter((trecho) => trecho.includes('secrets.'));
    expect(comSegredo).toHaveLength(1);
    expect(comSegredo[0]).toMatch(/^ {6}- name: Revisar\n/);
    expect(comSegredo[0]).toContain('secrets.CLAUDE_CODE_OAUTH_TOKEN');
  });

  it('tira do caminho o que o PR poderia usar para mandar no revisor', () => {
    expect(workflow).toContain('rm -rf .claude\n');
    expect(workflow).toContain('-type l -exec rm {} +\n');
  });
});
