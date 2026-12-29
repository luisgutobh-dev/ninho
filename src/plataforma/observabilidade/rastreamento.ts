import { Injectable, type NestMiddleware, type OnModuleDestroy } from '@nestjs/common';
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

/** Abre um span por pedido e grava uma linha de log no fim. Só a rota aparece: o endereço pode ter dado pessoal. */
@Injectable()
export class RastrearPedido implements NestMiddleware {
  private readonly registro = new Registro('plataforma');

  use(pedido: Request, resposta: Response, seguir: NextFunction) {
    const inicio = performance.now();
    const span = trace.getTracer('ninho').startSpan(pedido.method, { kind: SpanKind.SERVER });
    const contexto = trace.setSpan(context.active(), span);

    resposta.once('close', () => {
      const rota = (pedido.route as { path?: string } | undefined)?.path ?? 'desconhecida';
      const status = resposta.statusCode;
      span.updateName(`${pedido.method} ${rota}`);
      span.setAttributes({ 'http.request.method': pedido.method, 'http.route': rota, 'http.response.status_code': status });
      if (status >= 500) span.setStatus({ code: SpanStatusCode.ERROR });
      span.end();
      context.with(contexto, () =>
        this.registro.log('pedido', { metodo: pedido.method, rota, status, duracaoMs: Math.round(performance.now() - inicio) }),
      );
    });

    context.with(contexto, seguir);
  }
}
