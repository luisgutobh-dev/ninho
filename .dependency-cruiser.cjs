// As seis regras de fronteira do ADR 0011. testes/fronteiras.test.ts prova que cada uma falha.
// Pacote que não está instalado aparece só pelo nome; instalado, com node_modules/ na frente.
const pacote = (nomes) => `(^|node_modules/)(${nomes})(/|$)`;
const PRISMA = pacote('@prisma|prisma|\\.prisma');
// Onde o card do ambiente local (#118) gera o cliente do Prisma; o ADR 0010 só pede plataforma/postgres/.
const PRISMA_GERADO = '^src/plataforma/postgres/gerado/';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'fronteira',
      comment: 'De outro módulo, importe só a pasta publica/ (ADR 0011).',
      severity: 'error',
      from: { path: '^src/modulos/([^/]+)/' },
      to: {
        path: '^src/modulos/',
        pathNot: ['^src/modulos/$1/', '^src/modulos/[^/]+/publica/'],
      },
    },
    {
      name: 'publica-sem-implementacao',
      comment: 'publica/ só declara: não importa domínio, aplicação nem adaptador do próprio módulo.',
      severity: 'error',
      from: { path: '^src/modulos/([^/]+)/publica/' },
      to: { path: '^src/modulos/$1/(dominio|aplicacao|adaptadores)/' },
    },
    {
      name: 'dominio-limpo',
      comment: 'dominio/ não importa framework, ORM, plataforma nem outro módulo.',
      severity: 'error',
      from: { path: '^src/modulos/([^/]+)/dominio/' },
      to: {
        path: [
          '^src/plataforma/',
          '^src/modulos/',
          PRISMA,
          pacote('@nestjs|express|rxjs|reflect-metadata|@supabase|pg'),
        ],
        pathNot: '^src/modulos/$1/',
      },
    },
    {
      name: 'aplicacao-sem-adaptador',
      comment: 'aplicacao/ fala com portas, nunca com adaptadores (ADR 0007).',
      severity: 'error',
      from: { path: '^src/modulos/[^/]+/aplicacao/' },
      to: { path: '^src/modulos/[^/]+/adaptadores/' },
    },
    {
      name: 'plataforma-neutra',
      comment: 'Os módulos usam a plataforma, nunca o contrário.',
      severity: 'error',
      from: { path: '^src/plataforma/' },
      to: { path: '^src/modulos/' },
    },
    {
      name: 'orm-contido',
      comment: 'O Prisma só aparece em adaptadores/saida/ e em plataforma/postgres/ (ADR 0010).',
      severity: 'error',
      from: {
        path: '^src/',
        pathNot: ['^src/modulos/[^/]+/adaptadores/saida/', '^src/plataforma/postgres/'],
      },
      to: { path: [PRISMA, PRISMA_GERADO] },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    // Conta também o import que é só de tipo, que some na compilação.
    tsPreCompilationDeps: true,
  },
};
