import { Module } from '@nestjs/common';
import { IdentidadeModule } from './modulos/identidade/identidade.module.js';
import { ObservabilidadeModule } from './plataforma/observabilidade/observabilidade.module.js';
import { PostgresModule } from './plataforma/postgres/postgres.module.js';
import { SaudeController } from './plataforma/saude/saude.controller.js';

@Module({
  imports: [ObservabilidadeModule, PostgresModule, IdentidadeModule],
  controllers: [SaudeController],
})
export class AppModule {}
