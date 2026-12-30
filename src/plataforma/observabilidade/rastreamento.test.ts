import { Controller, Get, Post, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createServer, type Server } from 'node:http';
import { connect, type AddressInfo } from 'node:net';
import request from 'supertest';
import { afterEach, expect, it, vi } from 'vitest';
import { AppModule } from '../../app.module.js';
import { Postgres } from '../postgres/postgres.js';
import { rastrearPedido } from './rastreamento.js';
import { Registro } from './registro.js';

interface Pedido {
  resourceSpans: { scopeSpans: { spans: { traceId: string; name: string; attributes: unknown[] }[] }[] }[];
}

let app: INestApplication<Server> | undefined;
let coletor: Server | undefined;
let saida = '';
let chegouNaLenta = () => {};

afterEach(async () => {
  await app?.close();
  coletor?.close();
  app = coletor = undefined;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

@Controller('teste')
class ControladorDeTeste {
  @Post()
  gravar() {
    new Registro('identidade').info('dentro do pedido');
  }

  @Get('lenta')
  esperar() {
    chegouNaLenta();
    return new Promise(() => undefined);
  }
}

async function subir(endereco: string | undefined) {
  vi.stubEnv('OTEL_EXPORTER_OTLP_ENDPOINT', endereco);
  saida = '';
  vi.spyOn(process.stdout, 'write').mockImplementation((texto) => {
    saida += String(texto);
    return true;
  });
  const modulo = await Test.createTestingModule({ imports: [AppModule], controllers: [ControladorDeTeste] })
    .overrideProvider(Postgres).useValue({}).compile();
  app = modulo.createNestApplication<INestApplication<Server>>({ logger: false });
  app.use(rastrearPedido);
  await app.init();
  return app;
}

const logDoPedido = () =>
  vi.waitFor(() => {
    const linha = saida.split('\n').find((l) => l.includes('"pedido"'));
    if (!linha) throw new Error('o log do pedido ainda não saiu');
    return JSON.parse(linha) as Record<string, unknown>;
  });

/** Um coletor OTLP em memória: guarda os spans que recebe. */
async function subirColetor() {
  const spans: Pedido['resourceSpans'][0]['scopeSpans'][0]['spans'] = [];
  coletor = createServer((req, res) => {
    let corpo = '';
    req.on('data', (parte: Buffer) => (corpo += parte.toString()));
    req.on('end', () => {
      const pedido = JSON.parse(corpo) as Pedido;
      spans.push(...pedido.resourceSpans.flatMap((r) => r.scopeSpans.flatMap((s) => s.spans)));
      res.setHeader('content-type', 'application/json').end('{}');
    });
  });
  await new Promise<void>((pronto) => coletor?.listen(0, '127.0.0.1', pronto));
  return { spans, endereco: `http://127.0.0.1:${(coletor.address() as AddressInfo).port}` };
}

it('um pedido vira um trace, e o log dele tem o mesmo trace id', async () => {
  const { spans, endereco } = await subirColetor();
  const servidor = await subir(endereco);

  await request(servidor.getHttpServer()).get('/saude').expect(200);
  const log = await logDoPedido();
  await servidor.close(); // envia o que falta
  app = undefined;

  expect(spans).toHaveLength(1);
  expect(spans[0]?.name).toBe('GET /saude');
  expect(log).toMatchObject({ nivel: 'info', metodo: 'GET', rota: '/saude', status: 200 });
  expect(log['traceId']).toMatch(/^[0-9a-f]{32}$/);
  expect(log['traceId']).toBe(spans[0]?.traceId);
});

it('o endereço pedido não vai para o log nem para o trace, só a rota', async () => {
  const { spans, endereco } = await subirColetor();
  const servidor = await subir(endereco);

  await request(servidor.getHttpServer()).get('/saude?email=responsavel.a@exemplo.test').expect(200);
  await request(servidor.getHttpServer()).get('/responsavel.a@exemplo.test').expect(404);
  await vi.waitFor(() => expect(saida.match(/"pedido"/g)).toHaveLength(2));
  await servidor.close();
  app = undefined;

  expect(spans).toHaveLength(2);
  expect(saida + JSON.stringify(spans)).not.toContain('responsavel.a');
});

it('o log de dentro do pedido tem o mesmo trace id, mesmo depois de ler o corpo', async () => {
  const servidor = await subir(undefined);
  await request(servidor.getHttpServer()).post('/teste').send({ qualquer: 'corpo' }).expect(201);
  const { traceId } = await logDoPedido();
  const deDentro = saida.split('\n').find((l) => l.includes('dentro do pedido')) ?? '{}';
  expect(traceId).toMatch(/^[0-9a-f]{32}$/);
  expect(JSON.parse(deDentro)).toMatchObject({ traceId });
});

it('o pedido recusado na leitura do corpo também aparece, sem o corpo', async () => {
  const servidor = await subir(undefined);
  await request(servidor.getHttpServer()).post('/teste').type('json').send('{"nome": "Responsável A"').expect(400);
  expect(await logDoPedido()).toMatchObject({ rota: 'desconhecida', status: 400 });
  expect(saida).not.toContain('Responsável A');
});

it('o pedido que o cliente interrompe não aparece como 200', async () => {
  const { spans, endereco } = await subirColetor();
  const servidor = await subir(endereco);
  const chegou = new Promise<void>((pronto) => (chegouNaLenta = pronto));
  await servidor.listen(0, '127.0.0.1');
  const cliente = connect((servidor.getHttpServer().address() as AddressInfo).port, '127.0.0.1');
  cliente.write('GET /teste/lenta HTTP/1.1\r\nHost: ninho\r\n\r\n');
  await chegou;
  cliente.destroy();

  const log = await logDoPedido();
  expect(log).toMatchObject({ rota: '/teste/lenta', resultado: 'interrompido' });
  expect(log).not.toHaveProperty('status');
  await servidor.close();
  app = undefined;
  expect(JSON.stringify(spans)).toContain('interrompido');
  expect(JSON.stringify(spans)).not.toContain('status_code');
});

it.each([
  ['com o coletor fora do ar', 'http://127.0.0.1:1'],
  ['sem coletor configurado', undefined],
])('%s, a rota de saúde responde 200 e o Ninho para sem demora', async (_, endereco) => {
  const servidor = await subir(endereco);
  await request(servidor.getHttpServer()).get('/saude').expect(200);
  expect((await logDoPedido())['traceId']).toMatch(/^[0-9a-f]{32}$/);

  const inicio = Date.now();
  await servidor.close();
  app = undefined;
  expect(Date.now() - inicio).toBeLessThan(3000);
});
