import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

const app = await NestFactory.create(AppModule);
// Fecha as conexões com o banco ao parar.
app.enableShutdownHooks();
// Só a própria máquina: nada fica aberto na rede de casa por engano (ADR 0006).
await app.listen(Number(process.env['PORT'] ?? 3000), '127.0.0.1');
