import type { TextoFixo } from './texto-fixo.js';

/** Falta algo para o Ninho rodar. A mensagem vai para o log como está, e por isso é fixa. */
export class ErroDeAmbiente<T extends string = string> extends Error {
  override name = 'ErroDeAmbiente';

  constructor(mensagem: TextoFixo<T>, opcoes?: ErrorOptions) {
    super(mensagem, opcoes);
  }
}
