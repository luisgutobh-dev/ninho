import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErroDeAmbiente } from './erro-de-ambiente.js';
import { Registro } from './registro.js';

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
const linha = () => JSON.parse(saida) as Record<string, unknown>;

describe('log em JSON (RNT-15)', () => {
  it('traz nível, trace id, módulo e família, numa linha só', () => {
    registro.log('convite criado', { familiaId: 'f-1', membroId: 'm-1' });
    expect(saida.match(/\n/g)).toHaveLength(1);
    expect(linha()).toMatchObject({
      nivel: 'info',
      modulo: 'identidade',
      mensagem: 'convite criado',
      traceId: null,
      familiaId: 'f-1',
      membroId: 'm-1',
    });
  });
});

describe('dado pessoal mascarado (RNT-15)', () => {
  // O tipo já recusa estes campos; o `as never` simula quem passar por cima dele.
  it.each<[string, () => void]>([
    ['em campos que não são da lista', () => registro.log('entrou', { email: 'responsavel.a@exemplo.test', nome: 'Responsável A' } as never)],
    ['num campo da lista usado errado', () => registro.log('entrou', { membroId: 'Responsável A', motivo: 'responsavel.a@exemplo.test' })],
    ['dentro de um objeto aninhado', () => registro.log('entrou', { membroId: { nome: 'Responsável A', email: 'responsavel.a@exemplo.test' } } as never)],
    ['num objeto no lugar da mensagem', () => registro.log({ nome: 'Responsável A', email: 'responsavel.a@exemplo.test' })],
    ['na mensagem de um erro', () => registro.error(new Error('Responsável A <responsavel.a@exemplo.test> já existe'))],
    ['num erro passado como dado', () => registro.error('falhou', new Error('Responsável A <responsavel.a@exemplo.test>'))],
    ['num texto de stack', () => registro.error('falhou', new Error('Responsável A, responsavel.a@exemplo.test').stack)],
    ['num texto solto depois da mensagem', () => registro.warn('falhou', 'Responsável A responsavel.a@exemplo.test')],
  ])('%s', (_, gravar) => {
    gravar();
    expect(saida).not.toBe('');
    expect(saida).not.toContain('responsavel.a@exemplo.test');
    expect(saida).not.toContain('Responsável A');
  });

  it('tira o e-mail até do texto da mensagem', () => {
    registro.log('link enviado para responsavel.a@exemplo.test');
    expect(linha()['mensagem']).toBe('link enviado para [mascarado]');
  });
});

describe('erros', () => {
  it('guarda o tipo e onde aconteceu, sem a mensagem', () => {
    registro.error(new TypeError('qualquer coisa'));
    expect(linha()).toMatchObject({ nivel: 'erro', erro: 'TypeError' });
    expect(linha()['pilha']).toContain('registro.test.ts');
    expect(saida).not.toContain('qualquer coisa');
  });

  it('mostra a mensagem do erro de ambiente, que nós escrevemos', () => {
    registro.error(new ErroDeAmbiente('Falta a DATABASE_URL.'));
    expect(linha()['mensagem']).toBe('Falta a DATABASE_URL.');
  });
});
