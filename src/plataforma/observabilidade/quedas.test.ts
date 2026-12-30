import { afterEach, expect, it, vi } from 'vitest';
import { registrarQuedas } from './quedas.js';

afterEach(() => vi.restoreAllMocks());

// Sem isto, o Node escreve o erro inteiro na saída, com a mensagem e os dados que ela tiver.
it('o erro que derruba o Ninho sai mascarado e encerra com 1', () => {
  let saida = '';
  vi.spyOn(process.stdout, 'write').mockImplementation((texto) => {
    saida += String(texto);
    return true;
  });
  const sair = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
  const ouvir = vi.spyOn(process, 'on').mockReturnThis();

  registrarQuedas();
  const [evento, tratar] = ouvir.mock.calls[0] as unknown as [string, (erro: unknown) => void];
  expect(evento).toBe('uncaughtException');
  tratar(new Error('Responsável A <responsavel.a@exemplo.test>', { cause: { nome: 'Responsável A' } }));

  expect(saida).toContain('"nivel":"erro"');
  expect(saida).not.toMatch(/Responsável A|responsavel\.a/);
  expect(sair).toHaveBeenCalledWith(1);
});
