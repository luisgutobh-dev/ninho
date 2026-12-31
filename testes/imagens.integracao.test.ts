import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { GenericContainer, Wait, type StartedTestContainer } from 'testcontainers';
import { afterEach, expect, inject, it } from 'vitest';

const raiz = resolve(import.meta.dirname, '..');
let container: StartedTestContainer | undefined;

afterEach(async () => {
  await container?.stop();
  container = undefined;
});

/** Constrói como o casa-up, pela CLI do Docker. */
const construir = (alvo: string) => {
  execFileSync('docker', ['build', '--quiet', '--target', alvo, '--tag', `ninho-${alvo}:teste`, raiz], { encoding: 'utf8', stdio: 'pipe' });
  return new GenericContainer(`ninho-${alvo}:teste`).withWaitStrategy(Wait.forHealthCheck()).withDroppedCapabilities('ALL');
};

it('a imagem do monólito sobe com o banco migrado, sem usuário root', async () => {
  const imagem = construir('monolito');
  // Na rede do PC, para alcançar o banco de teste.
  container = await imagem.withNetworkMode('host').withEnvironment({ DATABASE_URL: inject('urlDoBanco'), ESCUTAR_EM: '127.0.0.1', PORT: '15399' }).start();
  expect(await (await fetch('http://127.0.0.1:15399/saude')).json()).toEqual({ estado: 'ok' });
  expect((await container.exec(['id', '-u'])).output.trim()).not.toBe('0');
}, 300_000);

it('a imagem do PWA entrega o app, inclusive num endereço de dentro dele', async () => {
  container = await construir('pwa').withExposedPorts(8080).start();
  const endereco = `http://${container.getHost()}:${container.getMappedPort(8080)}`;
  for (const caminho of ['/', '/familia']) {
    const resposta = await fetch(endereco + caminho);
    expect(resposta.status).toBe(200);
    expect(await resposta.text()).toContain('<div id="raiz">');
  }
  expect((await fetch(`${endereco}/sw.js`)).headers.get('cache-control')).toBe('no-cache');
  expect((await fetch(`${endereco}/assets/nao-existe.js`)).status).toBe(404);
  expect((await container.exec(['id', '-u'])).output.trim()).not.toBe('0');
}, 300_000);
