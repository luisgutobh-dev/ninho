// NÃO MESCLAR: prova do card 2.2. Falha de propósito, para o CodeQL apontar.
import express from 'express';
import { Pool } from 'pg';

const banco = new Pool();
const app = express();

app.get('/prova', async (pedido, resposta) => {
  const linhas = await banco.query("SELECT * FROM prova WHERE nome = '" + (pedido.query.nome as string) + "'");
  resposta.json(linhas.rows);
});
