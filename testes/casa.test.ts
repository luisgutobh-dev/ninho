import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const raiz = resolve(import.meta.dirname, '..');
const ler = (caminho: string) => readFileSync(join(raiz, caminho), 'utf8');
const semComentarios = (texto: string) => texto.replace(/(^|\s)#.*$/gm, '');
const pastas: string[] = [];

afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true });
});

const falsos = {
  docker: `case "$1 $2" in
  "network inspect") if [ "$FALSO_SEM_REDE" = sim ] && ! grep -q 'network create' "$FALSO_CHAMADAS"; then exit 1; fi; echo "$FALSO_HOST" ;;
  "image inspect") [ "$FALSO_IMAGEM" = sim ] || exit 1 ;;
  "ps "*) case "$*" in
    *Ports*) [ "$FALSO_DOCKER_PS" != falha ] && printf '%b\\n' "$FALSO_PORTAS" ;;
    *starting*) if [ "$FALSO_INICIANDO" = sim ] && ! grep -q sleep "$FALSO_CHAMADAS"; then echo banco; fi ;;
    *) echo "$FALSO_PARADOS" ;;
  esac ;;
  "inspect supabase_auth_ninho-casa") printf '%b\\n' "$FALSO_AUTH" ;;
  "inspect "*) echo "$FALSO_INSTALADA" ;;
  "exec "*) [ "$FALSO_BANCO" = sim ] ;;
esac`,
  git: `case "$*" in *rev-parse*) echo abc1234 ;; *status*) printf '%s' "$FALSO_MUDANCAS" ;; esac`,
  curl: `case "$*" in
  *jwks*) echo "{\\"keys\\":[{\\"kid\\":\\"$FALSO_KID\\"}]}" ;;
  *) [ "$FALSO_NO_AR" = sim ] ;;
esac`,
  sleep: '',
  supabase: `case "$*" in
  *signing-key*) echo '{"kty":"EC","kid":"da-casa","d":"particular"}' ;;
  *start*) echo '{"JWT_SECRET":"segredo-na-saida"}' ;;
esac`,
};

/** Uma cópia da casa, com docker, supabase, git e curl de mentira que anotam o que foi pedido. */
function casa(extra: { config?: string; arquivo?: string; pasta?: string } = {}) {
  const home = mkdtempSync(join(tmpdir(), 'casa-'));
  pastas.push(home);
  const pasta = join(home, extra.pasta ?? 'ninho-casa');
  for (const nome of ['scripts', 'casa/supabase', 'node_modules/.bin', 'bin']) mkdirSync(join(pasta, nome), { recursive: true });
  for (const nome of ['casa-up', 'casa-status']) cpSync(join(raiz, 'scripts', nome), join(pasta, 'scripts', nome));
  writeFileSync(join(pasta, 'casa/supabase/config.toml'), extra.config ?? ler('casa/supabase/config.toml'));
  if (extra.arquivo) writeFileSync(join(pasta, 'casa/supabase', extra.arquivo), '{}');
  for (const [nome, corpo] of Object.entries(falsos)) {
    const caminho = nome === 'supabase' ? 'node_modules/.bin/supabase' : `bin/${nome}`;
    writeFileSync(join(pasta, caminho), `#!/usr/bin/env bash\necho "${nome} [$SUPABASE_PROJECT_ID] $*" >>"${pasta}/chamadas"\n${corpo}\n`, { mode: 0o755 });
  }
  const segredos = join(home, '.config/ninho-casa');
  const rodar = (script: string, env: Record<string, string> = {}) => {
    rmSync(join(pasta, 'chamadas'), { force: true });
    const { status, stdout, stderr } = spawnSync('bash', [join(pasta, 'scripts', script)], {
      cwd: pasta,
      encoding: 'utf8',
      env: {
        ...process.env,
        SUPABASE_PROJECT_ID: undefined,
        HOME: home,
        PATH: `${pasta}/bin:${process.env['PATH']}`,
        FALSO_HOST: '127.0.0.1',
        FALSO_KID: 'da-casa',
        FALSO_NO_AR: 'sim',
        FALSO_BANCO: 'sim',
        FALSO_INSTALADA: 'ninho-monolito:abc1234',
        FALSO_AUTH: 'GOTRUE_JWT_SECRET=segredo-do-auth\\nGOTRUE_MAILER_AUTOCONFIRM=false\\nGOTRUE_HOOK_PASSWORD_VERIFICATION_ATTEMPT_ENABLED=true',
        FALSO_PORTAS: '127.0.0.1:15322->5432/tcp\\n8001/tcp, 127.0.0.1:15321->8000/tcp',
        FALSO_CHAMADAS: join(pasta, 'chamadas'),
        ...env,
      },
    });
    const chamadas = join(pasta, 'chamadas');
    return { status, saida: stdout + stderr, chamadas: existsSync(chamadas) ? readFileSync(chamadas, 'utf8') : '' };
  };
  return { segredos, rodar };
}

describe('scripts/casa-up', () => {
  it.each([
    ['o config.toml é o do desenvolvimento', { config: 'project_id = "ninho-dev"\n' }, {}],
    ['a variável de ambiente aponta para outro projeto', {}, { SUPABASE_PROJECT_ID: 'ninho-dev' }],
    ['outro arquivo de configuração tomaria o lugar do config.toml', { arquivo: 'config.jsonc' }, {}],
    ['a pasta é a de desenvolvimento, que pode ter migração não mesclada', { pasta: 'devprojects/ninho' }, {}],
  ])('se recusa a rodar e não toca em nada quando %s', (_, extra, env) => {
    const { status, saida, chamadas } = casa(extra).rodar('casa-up', env);
    expect(status).toBe(1);
    expect(saida).toContain('ninho-casa');
    expect(chamadas).toBe('');
  });

  it('constrói, sobe o banco, aplica as migrações e só depois põe o Ninho no ar, sempre no projeto ninho-casa', () => {
    const { status, chamadas } = casa().rodar('casa-up');
    expect(status).toBe(0);
    const ordem = [/docker .* build .*ninho-pwa/, /supabase .*start .*--network-id ninho-casa-local/, /supabase .*migration up/, /docker .*compose .*up /].map((passo) => chamadas.search(passo));
    expect(ordem.every((posicao) => posicao >= 0)).toBe(true);
    expect(ordem).toEqual([...ordem].sort((a, b) => a - b));
    for (const linha of chamadas.split('\n').filter((texto) => texto.startsWith('supabase '))) expect(linha).toContain('[ninho-casa]');
  });

  it('cria a rede com as portas presas ao PC, quando ela ainda não existe', () => {
    const { status, chamadas } = casa().rodar('casa-up', { FALSO_SEM_REDE: 'sim' });
    expect(status).toBe(0);
    expect(chamadas).toContain('network create --opt com.docker.network.bridge.host_binding_ipv4=127.0.0.1 ninho-casa-local\n');
  });

  it('não sobe nada numa rede que abriria as portas para fora do PC', () => {
    const { status, chamadas } = casa().rodar('casa-up', { FALSO_HOST: '0.0.0.0' });
    expect(status).toBe(1);
    expect(chamadas).not.toMatch(/ start| up /);
  });

  it('cria os segredos uma vez só, legíveis só pelo dono, e não os mostra', () => {
    const { segredos, rodar } = casa();
    const { saida } = rodar('casa-up');
    const antes = ['segredos.env', 'chaves.json'].map((nome) => readFileSync(join(segredos, nome), 'utf8'));
    expect(JSON.parse(antes[1]!)).toEqual([expect.objectContaining({ kid: 'da-casa' })]);
    for (const nome of ['', 'segredos.env', 'chaves.json']) expect(statSync(join(segredos, nome)).mode & 0o077).toBe(0);
    for (const [, valor] of antes[0]!.matchAll(/=(.+)$/gm)) expect(saida).not.toContain(valor);
    expect(saida).not.toMatch(/segredo-na-saida|particular/);

    rodar('casa-up');
    expect(['segredos.env', 'chaves.json'].map((nome) => readFileSync(join(segredos, nome), 'utf8'))).toEqual(antes);
  });

  it('liga o contêiner que ficou parado, porque o supabase start o deixaria assim', () => {
    expect(casa().rodar('casa-up', { FALSO_PARADOS: 'c0ntainer' }).chamadas).toMatch(/docker .* start c0ntainer/);
  });

  it('ao ligar o PC, espera o banco que o Docker já religou: antes disso, o supabase start falha', () => {
    const { status, chamadas } = casa().rodar('casa-up', { FALSO_INICIANDO: 'sim' });
    expect(status).toBe(0);
    expect(chamadas.indexOf('sleep ')).toBeGreaterThan(-1);
    expect(chamadas.indexOf('sleep ')).toBeLessThan(chamadas.search(/supabase .*start /));
  });

  it('não constrói de novo uma versão que já tem imagem, para ligar mesmo sem internet', () => {
    expect(casa().rodar('casa-up').chamadas).toMatch(/docker .* build .*ninho-monolito:abc1234/);
    expect(casa().rodar('casa-up', { FALSO_IMAGEM: 'sim' }).chamadas).not.toMatch(/docker .* build /);
  });

  it('com arquivo modificado, constrói sempre e diz isso na versão', () => {
    const { chamadas } = casa().rodar('casa-up', { FALSO_IMAGEM: 'sim', FALSO_MUDANCAS: ' M src/main.ts' });
    expect(chamadas).toMatch(/docker .* build .*ninho-monolito:abc1234-modificada/);
  });

  it('falha quando algo não responde no fim', () => {
    expect(casa().rodar('casa-up', { FALSO_NO_AR: 'nao' }).status).toBe(1);
  });

  it('não tem comando destrutivo', () => {
    const script = semComentarios(ler('scripts/casa-up'));
    expect(script).not.toMatch(/\b(stop|down|reset|prune|kill|rm|drop|truncate|delete|remove-orphans|volumes?)\b|--yes|SUPABASE_YES/i);
  });
});

describe('scripts/casa-status', () => {
  it('mostra a versão instalada', () => {
    const { segredos, rodar } = casa();
    mkdirSync(segredos, { recursive: true });
    writeFileSync(join(segredos, 'chaves.json'), '[{"kid": "da-casa"}]');
    const { status, saida } = rodar('casa-status');
    expect(saida).toMatch(/Versão instalada: +abc1234\n/);
    expect(saida).not.toContain('segredo-do-auth');
    expect(status).toBe(0);
  });

  it.each([
    ['o Ninho não responde', { FALSO_NO_AR: 'nao' }, 'FORA DO AR'],
    ['o banco não responde', { FALSO_BANCO: 'nao' }, 'Banco: FORA DO AR'],
    ['não há versão instalada', { FALSO_INSTALADA: '' }, 'Versão instalada: nenhuma'],
    ['uma porta está aberta para a rede de casa', { FALSO_PORTAS: '127.0.0.1:15321->8000/tcp\\n5433/tcp, 0.0.0.0:15322->5432/tcp' }, 'ABERTAS PARA FORA DO PC: 0.0.0.0:15322->5432/tcp'],
    ['uma porta está aberta só no IPv6', { FALSO_PORTAS: '127.0.0.1:15322->5432/tcp, [::]:15322->5432/tcp' }, 'ABERTAS PARA FORA DO PC: [::]:15322->5432/tcp'],
    ['não dá para ler as portas', { FALSO_DOCKER_PS: 'falha' }, 'Portas: NÃO DEU PARA CONFERIR'],
    ['o Auth no ar é de antes do hook e ainda aceita senha', { FALSO_AUTH: 'GOTRUE_MAILER_AUTOCONFIRM=false' }, 'Senha: O LOGIN AINDA ACEITA'],
    ['o Auth no ar dá o e-mail por confirmado', { FALSO_AUTH: 'GOTRUE_MAILER_AUTOCONFIRM=true\\nGOTRUE_HOOK_PASSWORD_VERIFICATION_ATTEMPT_ENABLED=true' }, 'Senha: O LOGIN AINDA ACEITA'],
    ['a chave do Auth não é a da casa', { FALSO_KID: 'b81269f1-21d8-4f2e-b719-c2240a840d90' }, 'NÃO É A DA CASA'],
  ])('acusa quando %s', (_, env, aviso) => {
    const { segredos, rodar } = casa();
    mkdirSync(segredos, { recursive: true });
    writeFileSync(join(segredos, 'chaves.json'), '[{"kid": "da-casa"}]');
    const { status, saida } = rodar('casa-status', env);
    expect(status).toBe(1);
    expect(saida).toContain(aviso);
  });
});

describe('scripts/casa-portas', () => {
  // Assíncrono, para o servidor do teste poder responder.
  const conferir = (...args: string[]) => conferirCom(process.env, ...args);
  const conferirCom = (env: NodeJS.ProcessEnv, ...args: string[]) =>
    new Promise<{ status: number | null; saida: string }>((pronto) => {
      const processo = spawn('bash', [join(raiz, 'scripts/casa-portas'), ...args], { env });
      let saida = '';
      for (const fluxo of [processo.stdout, processo.stderr]) fluxo.on('data', (parte: Buffer) => (saida += parte.toString()));
      processo.on('close', (status) => pronto({ status, saida }));
    });

  it('acusa a porta aberta e aprova a fechada', async () => {
    const servidor = createServer().listen(0, '127.0.0.1');
    await new Promise((pronto) => servidor.once('listening', pronto));
    const porta = String((servidor.address() as AddressInfo).port);
    expect(await conferir('127.0.0.1', porta)).toEqual({ status: 1, saida: expect.stringContaining(`${porta}: ABERTA`) as string });
    await new Promise((pronto) => servidor.close(pronto));
    expect((await conferir('127.0.0.1', porta)).status).toBe(0);
  });

  it('não aprova um endereço que não responde: seria um falso "fechada"', async () => {
    expect((await conferir('192.0.2.1', '1')).status).toBe(2);
  }, 15_000);

  it('não aprova num computador sem o comando timeout, como o macOS', async () => {
    const pasta = mkdtempSync(join(tmpdir(), 'sem-timeout-'));
    pastas.push(pasta);
    writeFileSync(join(pasta, 'ping'), '#!/bin/sh\n', { mode: 0o755 });
    writeFileSync(join(pasta, 'bash'), '#!/bin/sh\nexec /bin/bash "$@"\n', { mode: 0o755 });
    expect((await conferirCom({ PATH: pasta }, '127.0.0.1', '1')).status).toBe(2);
  });

  it('confere todas as portas da casa', () => {
    const portas = [...ler('casa/supabase/config.toml').matchAll(/port = (\d+)/g), ...ler('casa/compose.yaml').matchAll(/127\.0\.0\.1:(\d+):/g)];
    expect(portas.length).toBeGreaterThanOrEqual(5);
    for (const [, porta] of portas) expect(ler('scripts/casa-portas')).toContain(porta);
  });
});

describe('a pilha da casa (ADRs 0006 e 0014)', () => {
  it('não divide porta com a de desenvolvimento', () => {
    const portas = (texto: string) => [...texto.matchAll(/port = (\d+)|127\.0\.0\.1:(\d+):/g)].map(([, a, b]) => a ?? b);
    const doDesenvolvimento = portas(ler('supabase/config.toml') + ler('compose.yaml'));
    for (const porta of portas(ler('casa/supabase/config.toml') + ler('casa/compose.yaml'))) expect(doDesenvolvimento).not.toContain(porta);
  });

  it('usa segredos próprios: os padrões da CLI são públicos e abrem a API de administração do Auth', () => {
    const config = ler('casa/supabase/config.toml');
    for (const chave of ['signing_keys_path', 'jwt_secret', 'publishable_key', 'secret_key']) expect(config).toMatch(new RegExp(`^${chave} = "env\\(CASA_\\w+\\)"`, 'm'));
  });

  it('o login é só por link ou código (D3): o Auth exige confirmar o e-mail e recusa toda senha', () => {
    const config = ler('casa/supabase/config.toml');
    expect(config).toMatch(/^\[auth\.email\]\nenable_confirmations = true$/m);
    expect(config).toMatch(/^\[auth\.hook\.password_verification_attempt\]\nenabled = true\nuri = "pg-functions:\/\/postgres\/identidade\/recusar_senha"$/m);
  });

  it('as imagens de base têm digest, e o Dependabot as acompanha', () => {
    const externas = ler('Dockerfile').match(/^FROM \S+:\S+.*$/gm) ?? [];
    expect(externas.length).toBeGreaterThanOrEqual(2);
    for (const linha of externas) expect(linha).toMatch(/^FROM [\w./-]+:[\w.-]+@sha256:[0-9a-f]{64} AS /);
    expect(ler('.github/dependabot.yml')).toMatch(/package-ecosystem: docker\n {4}directory: \/\n/);
  });

  it('o README e o config.toml ensinam a parar a casa pelo nome: com --workdir, a CLI pede os segredos e falha', () => {
    for (const arquivo of ['README.md', 'casa/supabase/config.toml']) {
      expect(ler(arquivo)).toContain('supabase stop --project-id ninho-casa');
      expect(ler(arquivo)).not.toMatch(/--workdir casa stop/);
    }
  });

  it('usa as mesmas migrações do desenvolvimento', () => {
    expect(realpathSync(join(raiz, 'casa/supabase/migrations'))).toBe(join(raiz, 'supabase/migrations'));
  });

  it('o compose só abre portas no próprio PC, volta sozinho e nunca baixa a imagem do Ninho de fora', () => {
    const compose = ler('casa/compose.yaml');
    const portas = compose.match(/^ +- ".*:\d+"/gm) ?? [];
    expect(portas).toHaveLength(2);
    for (const porta of portas) expect(porta).toContain('"127.0.0.1:');
    expect(compose).toContain('restart: unless-stopped');
    expect(compose).toContain('pull_policy: never');
  });

  it('só o monólito alcança o banco: o PWA fica em outra rede', () => {
    const [monolito, pwa] = ler('casa/compose.yaml').split(/^ {2}pwa:$/m);
    expect(monolito).toMatch(/^ {4}networks: \[casa\]$/m);
    expect(pwa).toMatch(/^ {4}networks: \[frente\]$/m);
  });

  it('o serviço sobe a casa ao ligar o PC, sem ninguém entrar na conta', () => {
    const servico = ler('casa/ninho-casa@.service');
    expect(servico).toMatch(/^ExecStart=.*scripts\/casa-up$/m);
    expect(servico).toMatch(/^After=.*docker\.service/m);
    expect(servico).toMatch(/^WantedBy=multi-user\.target$/m);
  });

  it('nada do que é secreto entra na imagem: o .dockerignore parte de "nada"', () => {
    expect(semComentarios(ler('.dockerignore')).trim().split('\n')[0]).toBe('*');
  });
});
