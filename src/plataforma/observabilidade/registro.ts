import type { LoggerService } from '@nestjs/common';
import { trace } from '@opentelemetry/api';
import { ErroDeAmbiente } from './erro-de-ambiente.js';

// Só estes campos chegam ao log. Nome, e-mail, valor e estabelecimento nunca entram na lista (RNT-15).
const CAMPOS = ['familiaId', 'membroId', 'papel', 'resultado', 'motivo', 'metodo', 'rota', 'status', 'duracaoMs'] as const;
type Dados = Partial<Record<(typeof CAMPOS)[number], string | number | boolean>>;

const MASCARADO = '[mascarado]';
const EMAIL = /[^\s@<>"']+@[^\s@<>"']+/g;
// Id, papel ou rota: sem espaço, acento nem arroba.
const CODIGO = /^[\w./:{}*-]{1,200}$/;

function mascarar(dados: object) {
  return Object.fromEntries(
    Object.entries(dados).map(([campo, valor]: [string, unknown]) => {
      const permitido = (CAMPOS as readonly string[]).includes(campo);
      const seguro = typeof valor === 'number' || typeof valor === 'boolean' || (typeof valor === 'string' && CODIGO.test(valor));
      return [campo, permitido && seguro ? valor : MASCARADO];
    }),
  );
}

const ehPilha = (texto: string) => /\n\s+at /.test(texto);
/** Só as linhas de onde o erro passou: a primeira traz a mensagem, que pode ter dado pessoal. */
const soOsPassos = (pilha = '') => pilha.split('\n').filter((linha) => /^\s+at /.test(linha)).join('\n');
const descrever = (erro: Error) => ({ erro: erro.name, pilha: soOsPassos(erro.stack) });

/**
 * O único jeito de gravar log no monólito: uma linha de JSON por evento, na saída padrão.
 * A mensagem é um texto fixo; o que varia vai nos dados. O que não se sabe ser seguro sai mascarado.
 *   new Registro('identidade').log('convite criado', { familiaId, membroId })
 */
export class Registro implements LoggerService {
  constructor(private readonly modulo: string) {}

  log(mensagem: string, dados?: Dados): void;
  log(mensagem: unknown, ...extras: unknown[]): void;
  log(mensagem: unknown, ...extras: unknown[]) {
    this.gravar('info', mensagem, extras);
  }

  warn(mensagem: unknown, ...extras: unknown[]) {
    this.gravar('aviso', mensagem, extras);
  }

  error(mensagem: unknown, ...extras: unknown[]) {
    this.gravar('erro', mensagem, extras);
  }

  private gravar(nivel: string, mensagem: unknown, extras: unknown[]) {
    const fixos = {
      hora: new Date().toISOString(),
      nivel,
      modulo: this.modulo,
      traceId: trace.getActiveSpan()?.spanContext().traceId ?? null,
      mensagem: this.texto(mensagem),
    };
    const variaveis: Record<string, unknown> = { familiaId: null };
    for (const parte of [mensagem, ...extras]) {
      if (parte instanceof Error) Object.assign(variaveis, descrever(parte));
      else if (typeof parte === 'string' && ehPilha(parte)) variaveis['pilha'] = soOsPassos(parte);
      else if (typeof parte === 'object' && parte !== null) Object.assign(variaveis, mascarar(parte));
    }
    process.stdout.write(`${JSON.stringify({ ...fixos, ...variaveis, ...fixos })}\n`);
  }

  private texto(mensagem: unknown) {
    if (mensagem instanceof ErroDeAmbiente) return mensagem.message;
    if (typeof mensagem !== 'string' || ehPilha(mensagem)) return MASCARADO;
    return mensagem.replace(EMAIL, MASCARADO);
  }
}
