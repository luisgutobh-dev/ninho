import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { RastrearPedido, Rastreamento } from './rastreamento.js';

@Module({ providers: [Rastreamento] })
export class ObservabilidadeModule implements NestModule {
  configure(consumidor: MiddlewareConsumer) {
    consumidor.apply(RastrearPedido).forRoutes('{*rota}');
  }
}
