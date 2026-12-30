import type { LoggerService } from '@nestjs/common';
import { trace } from '@opentelemetry/api';
import { resolve } from 'node:path';
import { ErroDeAmbiente } from './erro-de-ambiente.js';
import type { TextoFixo } from './texto-fixo.js';

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// Só estes campos chegam ao log, e só com este formato. Nome, e-mail, valor e estabelecimento nunca entram aqui (RNT-15).
// Os códigos são listas fechadas: o módulo que precisar de um novo o acrescenta aqui.
const CAMPOS = {
  familiaId: ID,
  membroId: ID,
  papel: /^(administrador|responsavel|dependente)$/,
  resultado: /^(permitido|negado|interrompido)$/,
  motivo: /^(sem_sessao|removido|papel)$/,
  metodo: /^[A-Z]{3,10}$/,
  rota: /^(\/[\w/:{}*.-]*|desconhecida)$/,
  status: /^\d{3}$/,
  duracaoMs: /^\d+$/,
};
type Dados = Partial<Record<keyof typeof CAMPOS, string | number>>;

const MASCARADO = '[mascarado]';

function mascarar(dados: object) {
  const saida: Record<string, unknown> = {};
  let foraDaLista = 0;
  for (const [campo, valor] of Object.entries(dados) as [string, unknown][]) {
    const formato = Object.hasOwn(CAMPOS, campo) ? CAMPOS[campo as keyof typeof CAMPOS] : undefined;
    // O nome do campo também pode ser um dado: fora da lista, só conta.
    if (!formato) foraDaLista++;
    else saida[campo] = (typeof valor === 'string' || typeof valor === 'number') && formato.test(String(valor)) ? valor : MASCARADO;
  }
  return foraDaLista ? { ...saida, camposOmitidos: foraDaLista } : saida;
}

const RAIZ = `${resolve(import.meta.dirname, '../../..')}/`;
const PASSO = /^\s+at .*?\(?(?:file:\/\/)?(\/[\w./@+-]+\.[cm]?[jt]s:\d+:\d+)\)?$/;

/** Só arquivo e linha, e só do projeto: uma mensagem que imita a pilha não passa. */
function passosDaPilha(pilha = '') {
  return pilha.split('\n').flatMap((linha) => {
    const lugar = PASSO.exec(linha)?.[1];
    return lugar?.startsWith(RAIZ) ? [lugar.slice(RAIZ.length)] : [];
  });
}

/** O tipo, o código e onde aconteceu. A mensagem fica de fora, porque pode ter dado pessoal. */
function descrever(erro: Error) {
  const codigo = (erro as { code?: unknown }).code;
  return {
    erro: /^\w+$/.test(erro.constructor.name) ? erro.constructor.name : 'Error',
    ...(typeof codigo === 'string' && /^[A-Z][A-Z0-9_]+$/.test(codigo) ? { codigo } : {}),
    pilha: passosDaPilha(erro.stack).join('\n'),
  };
}

function gravar(nivel: string, modulo: string, mensagem: string, variaveis: object) {
  const fixos = {
    hora: new Date().toISOString(),
    nivel,
    modulo,
    traceId: trace.getActiveSpan()?.spanContext().traceId ?? null,
    mensagem,
  };
  process.stdout.write(`${JSON.stringify({ ...fixos, familiaId: null, ...variaveis })}\n`);
}

/**
 * O único jeito de gravar log no monólito: uma linha de JSON por evento, na saída padrão.
 * A mensagem é fixa; o que varia vai nos dados.
 *   new Registro('identidade').info('convite criado', { familiaId, membroId })
 */
export class Registro {
  constructor(private readonly modulo: string) {}

  info<T extends string>(mensagem: TextoFixo<T>, dados: Dados = {}) {
    gravar('info', this.modulo, mensagem, mascarar(dados));
  }

  aviso<T extends string>(mensagem: TextoFixo<T>, dados: Dados = {}) {
    gravar('aviso', this.modulo, mensagem, mascarar(dados));
  }

  erro<T extends string>(mensagem: TextoFixo<T>, erro: unknown, dados: Dados = {}) {
    const detalhes = erro instanceof Error ? descrever(erro) : { erro: typeof erro };
    const ambiente = erro instanceof ErroDeAmbiente ? { ajuda: erro.message } : {};
    gravar('erro', this.modulo, mensagem, { ...mascarar(dados), ...detalhes, ...ambiente });
  }
}

/** Os logs do próprio Nest. Os avisos dele são textos do framework; já um erro pode trazer qualquer coisa. */
export class RegistroDoNest implements LoggerService {
  private readonly registro = new Registro('nest');

  log(mensagem: unknown) {
    gravar('info', 'nest', typeof mensagem === 'string' ? mensagem : MASCARADO, {});
  }

  warn(mensagem: unknown) {
    gravar('aviso', 'nest', typeof mensagem === 'string' ? mensagem : MASCARADO, {});
  }

  error(erro: unknown) {
    this.registro.erro('erro não tratado', erro);
  }
}
