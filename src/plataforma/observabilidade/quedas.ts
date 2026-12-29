import { Registro } from './registro.js';

/** O erro que ninguém tratou também passa pelo Registro. Vale para promessa rejeitada, que o Node trata igual. */
export function registrarQuedas() {
  const registro = new Registro('plataforma');
  process.on('uncaughtException', (erro) => {
    registro.erro('o Ninho caiu', erro);
    process.exit(1);
  });
}
