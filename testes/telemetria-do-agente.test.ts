import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

// Card 3.3 (RNT-24): tokens e custo do Claude Code no Grafana local. Só números, e só nesta máquina.

const ler = (caminho: string) => readFileSync(join(resolve(import.meta.dirname, '..'), caminho), 'utf8');
const env = () => (JSON.parse(ler('observabilidade/claude-code.json')) as { env: Record<string, string> }).env;

it('a telemetria só vai para a própria máquina', () => {
  const enderecos = Object.entries(env()).filter(([nome]) => nome.endsWith('_ENDPOINT'));
  // O endereço próprio das métricas venceria o geral: sem ele aqui, um que já existisse no PC valeria.
  expect(enderecos).toEqual([
    ['OTEL_EXPORTER_OTLP_ENDPOINT', 'http://127.0.0.1:4318'],
    ['OTEL_EXPORTER_OTLP_METRICS_ENDPOINT', 'http://127.0.0.1:4318/v1/metrics'],
  ]);
  expect(ler('compose.yaml')).not.toMatch(/OTEL_EXPORTER|GF_AUTH|https?:/);
  expect(ler('observabilidade/otelcol.yaml')).not.toMatch(/exporters|endpoint/);
});

it('só saem métricas: os eventos e traces, onde o texto dos prompts poderia ir, ficam desligados', () => {
  expect(env()).toMatchObject({
    CLAUDE_CODE_ENABLE_TELEMETRY: '1',
    OTEL_METRICS_EXPORTER: 'otlp',
    OTEL_LOGS_EXPORTER: 'none',
    OTEL_TRACES_EXPORTER: 'none',
  });
  for (const conteudo of ['USER_PROMPTS', 'ASSISTANT_RESPONSES', 'TOOL_DETAILS', 'TOOL_CONTENT', 'RAW_API_BODIES']) {
    expect(env()[`OTEL_LOG_${conteudo}`], conteudo).toBe('0');
  }
});

it('cada envio traz só o que foi gasto desde o anterior, que é como o painel soma', () => {
  expect(env()['OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE']).toBe('delta');
  expect(ler('compose.yaml')).toContain('otlp-native-delta-ingestion');
  expect(ler('observabilidade/painel-do-agente.json')).not.toMatch(/increase\(|rate\(/);
});

it('o coletor apaga o e-mail e a conta de quem roda o Claude Code', () => {
  const coletor = ler('observabilidade/otelcol.yaml');
  for (const dado of ['user.email', 'user.id', 'user.account_uuid', 'user.account_id', 'organization.id']) {
    expect(coletor, dado).toContain(`{ key: ${dado}, action: delete }`);
  }
  expect(coletor).toMatch(/metrics:\s+processors: \[attributes\/sem-conta, resource\/sem-conta, batch\]/);
});

it('o Grafana local carrega o painel, com tokens e custo por sessão', () => {
  expect(ler('compose.yaml')).toContain('./observabilidade/');
  const painel = ler('observabilidade/painel-do-agente.json');
  for (const trecho of ['claude_code_token_usage', 'claude_code_cost_usage', 'session_id']) expect(painel).toContain(trecho);
});
