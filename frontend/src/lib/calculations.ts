import * as h from './hydraulics.ts';
import { calculators } from '../calculators.ts';
export { water } from './hydraulics.ts';
export type { Pipe } from './hydraulics.ts';

type PipeInput = { q: number; pipe: h.Pipe; fluid: h.Fluid };
type PumpInput = { pipe: h.Pipe; fluid: h.Fluid; a: number; b: number; staticHead: number; eta: number; count: number; pumpMode: 'series' | 'parallel' };
type NetworkInput = { q: number; pipes: h.Pipe[]; fluid: h.Fluid; mode: 'series' | 'parallel' };

export function calculatePipe({ q, pipe: p, fluid }: PipeInput) {
  const result = h.pipeResult(q, p, fluid);
  return {
    ...result,
    lossCurve: Array.from({ length: 21 }, (_, i) => ({ x: p.length * i / 20, h: result.distributed * i / 20 })),
    profile: result.reynolds > 0 && result.reynolds < 2300
      ? Array.from({ length: 41 }, (_, i) => {
        const radius = (i / 40 - .5) * p.diameter;
        return { r: radius * 1000, u: h.laminarProfile(result.velocity, p.diameter, radius, fluid) };
      }) : [],
  };
}
export function calculatePump(data: PumpInput) {
  const curve = h.combinedPump({ a: data.a, b: data.b }, data.count, data.pumpMode);
  const result = h.operatingPoint(curve, data.pipe, data.staticHead, data.eta, data.fluid);
  const maxQ = Math.sqrt(curve.a / curve.b);
  return { ...result, curve, maxQ: maxQ * 3600,
    points: Array.from({ length: 81 }, (_, i) => {
      const q = maxQ * i / 80;
      return { q: q * 3600, bomba: Math.max(0, h.pumpHead(q, curve)), sistema: h.systemHead(q, data.pipe, data.staticHead, data.fluid) };
    }),
  };
}
export function calculateNetwork(data: NetworkInput) {
  if (data.mode === 'series') return { ...h.series(data.q, data.pipes, data.fluid), kind: 'series' as const, residual: 0 };
  const result = h.parallel(data.q, data.pipes, data.fluid);
  return { ...result, kind: 'parallel' as const, branches: result.flows.map((q, i) => h.pipeResult(q, data.pipes[i], data.fluid)) };
}
export function calculateCalculator({ index, values }: { index: number; values: number[] }) {
  const calculator = calculators[index];
  if (!calculator || !Number.isInteger(index)) throw new Error('Calculadora inválida.');
  if (values.length !== calculator.fields.length) throw new Error('Confira os campos da calculadora.');
  values.forEach(v => h.finite(v, 'Valor'));
  return calculator.run(values);
}
export const calculations = { pipes: calculatePipe, pumps: calculatePump, networks: calculateNetwork, calculators: calculateCalculator };
export type PipeResult = ReturnType<typeof calculatePipe>;
export type PumpResult = ReturnType<typeof calculatePump>;
export type NetworkResult = ReturnType<typeof calculateNetwork>;
