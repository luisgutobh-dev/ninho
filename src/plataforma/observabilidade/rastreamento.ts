import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { context, SpanKind, SpanStatusCode, trace } from '@opentelemetry/api';
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { BatchSpanProcessor, TracerProvider } from '@opentelemetry/sdk-trace';
import type { NextFunction, Request, Response } from 'express';
import { Registro } from './registro.js';

/**
 * Liga os traces (RNT-15). Com OTEL_EXPORTER_OTLP_ENDPOINT, envia ao coletor; sem ela, o trace id
 * continua nos logs. Coletor fora do ar não atrapalha o pedido: o envio é em segundo plano.
 */
@Injectable()
export class Rastreamento implements OnModuleDestroy {
  private readonly provedor = new TracerProvider({
    resource: resourceFromAttributes({ 'service.name': 'ninho' }),
    spanProcessors: process.env['OTEL_EXPORTER_OTLP_ENDPOINT']
      ? [new BatchSpanProcessor({ exporter: new OTLPTraceExporter({ timeoutMillis: 1000 }) })]
      : [],
  });

  constructor() {
    context.setGlobalContextManager(new AsyncLocalStorageContextManager());
    trace.setGlobalTracerProvider(this.provedor);
  }

  async onModuleDestroy() {
    await this.provedor.shutdown().catch(() => undefined);
    trace.disable();
    context.disable();
  }
}

const registro = new Registro('plataforma');

/**
 * Abre um span por pedido e grava uma linha de log no fim. Só a rota aparece: o endereço pode ter dado pessoal.
 * Entra antes de tudo, para o pedido recusado na leitura do corpo também aparecer.
 */
export function rastrearPedido(pedido: Request, resposta: Response, seguir: NextFunction) {
  const inicio = performance.now();
  const span = trace.getTracer('ninho').startSpan(pedido.method, { kind: SpanKind.SERVER });
  const contexto = trace.setSpan(context.active(), span);

  resposta.once('close', () => {
    const rota = (pedido.route as { path?: string } | undefined)?.path ?? 'desconhecida';
    // Conexão cortada antes do fim: o status ainda seria o 200 padrão, que não aconteceu.
    const interrompido = !resposta.writableFinished;
    const status = resposta.headersSent ? resposta.statusCode : undefined;
    span.updateName(`${pedido.method} ${rota}`);
    span.setAttributes({ 'http.request.method': pedido.method, 'http.route': rota });
    if (status) span.setAttribute('http.response.status_code', status);
    if (interrompido) span.setAttribute('error.type', 'interrompido');
    if (interrompido || (status && status >= 500)) span.setStatus({ code: SpanStatusCode.ERROR });
    span.end();
    context.with(contexto, () =>
      registro.info('pedido', {
        metodo: pedido.method,
        rota,
        ...(status ? { status } : {}),
        ...(interrompido ? { resultado: 'interrompido' } : {}),
        duracaoMs: Math.round(performance.now() - inicio),
      }),
    );
  });

  context.with(contexto, seguir);
}
