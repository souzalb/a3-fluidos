import { useMemo } from 'react';
import { calculations } from './calculations';

type Calculation = keyof typeof calculations;
type Result<K extends Calculation> = { result?: ReturnType<typeof calculations[K]>; error?: string; loading: false };

/** All calculations run locally. No HTTP request or server is required. */
export function useCalculation<K extends Calculation>(kind: K, payload: Parameters<typeof calculations[K]>[0], enabled = true): Result<K> {
  const key = JSON.stringify(payload);
  return useMemo(() => {
    if (!enabled) return { loading: false };
    try {
      const run = calculations[kind] as (input: typeof payload) => ReturnType<typeof calculations[K]>;
      return { result: run(payload), loading: false };
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Confira os parâmetros.', loading: false };
    }
  }, [kind, key, enabled]);
}
