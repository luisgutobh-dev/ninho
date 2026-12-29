import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const raiz = resolve(import.meta.dirname, '..');
const ler = (caminho: string) => readFileSync(join(raiz, caminho), 'utf8');
const pastas: string[] = [];

afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true });
});

/** Roda o dev-up numa cópia, com docker e supabase de mentira que só anotam o que foi pedido. */
function devUp({ config = ler('supabase/config.toml'), env = {}, args = [] as string[], extra = '', host = '127.0.0.1' }) {
  const pasta = mkdtempSync(join(tmpdir(), 'dev-up-'));
  pastas.push(pasta);
  for (const nome of ['scripts', 'supabase', 'node_modules/.bin', 'bin']) mkdirSync(join(pasta, nome), { recursive: true });
  cpSync(join(raiz, 'scripts/dev-up'), join(pasta, 'scripts/dev-up'));
  cpSync(join(raiz, '.env.example'), join(pasta, '.env.example'));
  writeFileSync(join(pasta, 'supabase/config.toml'), config);
  if (extra) writeFileSync(join(pasta, 'supabase', extra), '{}');
  for (const falso of ['bin/docker', 'node_modules/.bin/supabase']) {
    writeFileSync(join(pasta, falso), `#!/usr/bin/env bash\necho "\${0##*/} [$SUPABASE_PROJECT_ID] $*" >>"${pasta}/chamadas"\n[ "$2" != inspect ] || echo "${host}"\n`, { mode: 0o755 });
  }
  const { status, stderr } = spawnSync('bash', [join(pasta, 'scripts/dev-up'), ...args], {
    cwd: pasta,
    encoding: 'utf8',
    env: { ...process.env, SUPABASE_PROJECT_ID: undefined, PATH: `${pasta}/bin:${process.env['PATH']}`, ...env },
  });
  const chamadas = join(pasta, 'chamadas');
  return { status, stderr, pasta, chamadas: existsSync(chamadas) ? readFileSync(chamadas, 'utf8') : '' };
}

describe('scripts/dev-up', () => {
  it.each([
    ['o config.toml é o da casa', { config: 'project_id = "ninho-casa"\n' }],
    ['a variável de ambiente aponta para a casa', { env: { SUPABASE_PROJECT_ID: 'ninho-casa' } }],
    ['outro arquivo de configuração tomaria o lugar do config.toml', { extra: 'config.jsonc' }],
  ])('se recusa a rodar e não toca em nada quando %s', (_, caso) => {
    const { status, stderr, chamadas } = devUp(caso);
    expect(status).toBe(1);
    expect(stderr).toContain('ninho-dev');
    expect(chamadas).toBe('');
  });

  it('sobe a pilha com as portas presas ao próprio PC, aplica as migrações e cria o .env', () => {
    const { status, chamadas, pasta } = devUp({});
    expect(status).toBe(0);
    expect(chamadas).toMatch(/supabase .*start .*--network-id ninho-dev-local/);
    expect(chamadas).toMatch(/supabase .*migration up$/m);
    expect(chamadas).not.toContain('compose');
    expect(readFileSync(join(pasta, '.env'), 'utf8')).toBe(ler('.env.example'));
  });

  it('manda o projeto ninho-dev à CLI, porque ela também lê SUPABASE_PROJECT_ID de um .env', () => {
    const daCli = devUp({}).chamadas.split('\n').filter((linha) => linha.startsWith('supabase '));
    expect(daCli.length).toBeGreaterThan(0);
    for (const linha of daCli) expect(linha).toContain('[ninho-dev]');
  });

  it('não sobe nada numa rede que abriria as portas para fora do PC', () => {
    const { status, chamadas } = devUp({ host: '0.0.0.0' });
    expect(status).toBe(1);
    expect(chamadas).not.toContain('start');
  });

  it('com --obs, sobe também a observabilidade', () => {
    expect(devUp({ args: ['--obs'] }).chamadas).toMatch(/docker .*compose --profile obs up/);
  });
});

describe('regras do ambiente local (ADRs 0005 e 0010)', () => {
  it('nenhum script aplica migração pelo Prisma, apaga o banco ou confirma sozinho uma migração', () => {
    const arquivos = [
      'package.json',
      ...readdirSync(join(raiz, 'scripts')).map((nome) => `scripts/${nome}`),
      ...readdirSync(join(raiz, '.github/workflows')).map((nome) => `.github/workflows/${nome}`),
    ];
    for (const arquivo of arquivos) {
      expect(ler(arquivo), arquivo).not.toMatch(/migrate (dev|deploy|reset)|prisma db push|supabase db reset|--no-backup|supabase .*--yes|SUPABASE_YES/);
    }
  });

  it('o compose só abre portas no próprio PC e com imagem de versão fixa', () => {
    const compose = ler('compose.yaml');
    const portas = compose.match(/^ +- ".*:\d+"/gm) ?? [];
    expect(portas.length).toBeGreaterThan(0);
    for (const porta of portas) expect(porta).toContain('"127.0.0.1:');
    for (const imagem of compose.match(/image: .*/g) ?? []) expect(imagem).toMatch(/:\d+\.\d+\.\d+$/);
  });
});
