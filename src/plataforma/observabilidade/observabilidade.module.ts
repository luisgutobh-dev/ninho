import { Module } from '@nestjs/common';
import { Rastreamento } from './rastreamento.js';

@Module({ providers: [Rastreamento] })
export class ObservabilidadeModule {}
