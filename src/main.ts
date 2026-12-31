import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { registrarQuedas } from './plataforma/observabilidade/quedas.js';
import { rastrearPedido } from './plataforma/observabilidade/rastreamento.js';
import { RegistroDoNest } from './plataforma/observabilidade/registro.js';

registrarQuedas();
const app = await NestFactory.create(AppModule, { logger: new RegistroDoNest() });
app.use(rastrearPedido);
// Fecha as conexões com o banco ao parar.
app.enableShutdownHooks();
// Só a própria máquina: nada fica aberto na rede de casa por engano (ADR 0006). A imagem Docker muda isso.
// O || cobre também a variável vazia, com que o Node abriria para todos.
await app.listen(Number(process.env['PORT'] ?? 3000), process.env['ESCUTAR_EM'] || '127.0.0.1');
