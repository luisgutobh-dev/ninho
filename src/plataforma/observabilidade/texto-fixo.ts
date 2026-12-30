/** Aceita só texto escrito no código: uma variável, ou um texto montado com ela, não compila. */
export type TextoFixo<T extends string> = Record<never, never> extends Record<T, 1> ? never : T;
