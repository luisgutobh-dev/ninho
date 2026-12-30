import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErroDeAmbiente } from './erro-de-ambiente.js';
import { Registro, RegistroDoNest } from './registro.js';

let saida = '';
beforeEach(() => {
  saida = '';
  vi.spyOn(process.stdout, 'write').mockImplementation((texto) => {
    saida += String(texto);
    return true;
  });
});
afterEach(() => vi.restoreAllMocks());

const registro = new Registro('identidade');
const nest = new RegistroDoNest();
const linha = () => JSON.parse(saida) as Record<string, unknown>;
const FAMILIA = '0b5f3c1e-9a1d-4c55-8f0e-2d6f1f3a7b10';

describe('log em JSON (RNT-15)', () => {
  it('traz nível, trace id, módulo e família, numa linha só', () => {
    registro.info('convite criado', { familiaId: FAMILIA, motivo: 'sem_sessao' });
    expect(saida.match(/\n/g)).toHaveLength(1);
    expect(linha()).toMatchObject({
      nivel: 'info',
      modulo: 'identidade',
      mensagem: 'convite criado',
      traceId: null,
      familiaId: FAMILIA,
      motivo: 'sem_sessao',
    });
  });

  it('só compila com mensagem fixa', () => {
    const nome: string = 'Responsável A';
    // @ts-expect-error a mensagem não aceita variável
    registro.info(nome);
    // @ts-expect-error nem texto montado com variável
    registro.info(`convite de ${nome}`);
    // @ts-expect-error a ajuda do erro de ambiente segue a mesma regra
    new ErroDeAmbiente(nome);
    // @ts-expect-error nem texto montado com variável
    new ErroDeAmbiente(`falta ${nome}`);
  });
});

describe('dado pessoal mascarado (RNT-15)', () => {
  const email = 'responsavel.a@exemplo.test';
  const nome = 'Responsável A';
  // O tipo já recusa vários destes; o `as never` simula quem passar por cima dele.
  it.each<[string, () => void]>([
    ['em campos que não são da lista', () => registro.info('entrou', { email, nome } as never)],
    ['no nome do campo', () => registro.info('entrou', { [email]: true, [nome]: 1 } as never)],
    ['num campo da lista usado errado', () => registro.info('entrou', { membroId: nome, motivo: email, papel: 'Joana' })],
    ['num código que não é da lista', () => registro.info('entrou', { papel: 'joana', motivo: 'joana', resultado: 'joana' })],
    ['dentro de um objeto', () => registro.info('entrou', { membroId: { nome, email } } as never)],
    ['na mensagem de um erro', () => registro.erro('falhou', new Error(`${nome} <${email}> já existe`))],
    ['numa mensagem que imita a pilha', () => registro.erro('falhou', new Error(`falhou\n    at ${nome} (${email}:1:1)`))],
    ['numa mensagem que imita a pilha e muda depois', () => {
      const erro = new Error(`falhou\n    at ${nome} (${email}:1:1)\n    at joana (/joana.ts:1:1)`);
      expect(erro.stack).toContain('joana'); // a pilha fica com a mensagem antiga
      erro.message = 'outra';
      registro.erro('falhou', erro);
    }],
    ['num texto lançado como erro', () => registro.erro('falhou', `${nome} ${email}`)],
    ['num objeto lançado como erro', () => registro.erro('falhou', { nome, [email]: true })],
    ['num erro que chega pelo Nest', () => nest.error(new Error(`${nome} ${email}`))],
    ['num texto que chega como erro pelo Nest', () => nest.error(`${nome} ${email}`)],
    ['num objeto que chega pelo Nest', () => nest.warn({ nome, email })],
  ])('%s', (_, gravar) => {
    gravar();
    expect(saida).not.toBe('');
    expect(saida).not.toMatch(/responsavel\.a|Responsável A|joana/i);
  });
});

describe('erros', () => {
  it('guarda o tipo, o código e onde aconteceu, sem a mensagem', () => {
    registro.erro('falhou', Object.assign(new TypeError('qualquer coisa'), { code: 'EADDRINUSE' }));
    expect(linha()).toMatchObject({ nivel: 'erro', mensagem: 'falhou', erro: 'TypeError', codigo: 'EADDRINUSE' });
    expect(linha()['pilha']).toContain('registro.test.ts');
    expect(saida).not.toContain('qualquer coisa');
  });

  it('mostra a ajuda do erro de ambiente, que nós escrevemos', () => {
    registro.erro('o Ninho caiu', new ErroDeAmbiente('Falta a DATABASE_URL.'));
    expect(linha()['ajuda']).toBe('Falta a DATABASE_URL.');
  });
});
