import { Module } from '@nestjs/common';
import { IdentidadeModule } from './modulos/identidade/identidade.module.js';
import { SaudeController } from './plataforma/saude/saude.controller.js';

@Module({
  imports: [IdentidadeModule],
  controllers: [SaudeController],
})
export class AppModule {}
