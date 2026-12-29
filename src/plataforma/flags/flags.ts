/** Todo módulo novo entra atrás de uma flag (RNT-19). Some daqui quando o módulo estiver liberado. */
export type Flag = 'identidade-e-familia';

/** Lê a flag da variável FLAG_<NOME>. Só o valor "true" liga; sem valor ou com outro, fica desligada. */
export function flagLigada(flag: Flag): boolean {
  return process.env[`FLAG_${flag.toUpperCase().replaceAll('-', '_')}`] === 'true';
}
