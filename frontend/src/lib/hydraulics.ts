/** Biblioteca independente de React. Todas as entradas e saídas usam SI. */
export const G = 9.80665;
export type Fluid = { rho: number; mu: number };
export type Pipe = {
  diameter: number;
  length: number;
  roughness: number;
  k: number;
};
export type Pump = { a: number; b: number };
export const water: Fluid = { rho: 998.2, mu: 0.001002 };
export function positive(value: number, name: string, zero = false) {
  if (!Number.isFinite(value) || (zero ? value < 0 : value <= 0))
    throw new Error(
      `${name} deve ser ${zero ? "não negativo" : "maior que zero"} e finito.`,
    );
  return value;
}
export function finite(value: number, name: string) {
  if (!Number.isFinite(value)) throw new Error(`${name} deve ser finito.`);
  return value;
}
export function validateFluid(fluid: Fluid) {
  positive(fluid.rho, "Massa específica");
  positive(fluid.mu, "Viscosidade");
}
export function validatePipe(p: Pipe) {
  positive(p.diameter, "Diâmetro");
  positive(p.length, "Comprimento");
  positive(p.roughness, "Rugosidade", true);
  positive(p.k, "Coeficiente K", true);
  if (p.roughness / p.diameter > 0.05)
    throw new Error(
      "Rugosidade relativa acima de 0,05: fora do domínio adotado.",
    );
}
export function area(d: number) {
  return (Math.PI * positive(d, "Diâmetro") ** 2) / 4;
}
export function velocity(q: number, d: number) {
  return positive(q, "Vazão", true) / area(d);
}
export function flow(v: number, d: number) {
  return positive(v, "Velocidade", true) * area(d);
}
export function reynolds(v: number, d: number, fluid: Fluid = water) {
  validateFluid(fluid);
  return (
    (fluid.rho * positive(v, "Velocidade", true) * positive(d, "Diâmetro")) /
    fluid.mu
  );
}
export function regime(re: number) {
  positive(re, "Reynolds", true);
  return re === 0
    ? "Sem escoamento"
    : re < 2300
      ? "Laminar"
      : re < 4000
        ? "Transição"
        : "Turbulento";
}
export function bisect(fn: (x: number) => number, lo: number, hi: number) {
  let a = finite(fn(lo), "Resíduo"),
    b = finite(fn(hi), "Resíduo");
  if (a === 0) return lo;
  if (b === 0) return hi;
  if (a * b > 0) throw new Error("Não existe raiz no intervalo informado.");
  for (let i = 0; i < 100; i++) {
    const m = (lo + hi) / 2,
      y = finite(fn(m), "Resíduo");
    if (Math.abs(y) < 1e-12 || hi - lo < 1e-14) return m;
    if (a * y <= 0) {
      hi = m;
      b = y;
    } else {
      lo = m;
      a = y;
    }
  }
  throw new Error("O método numérico não convergiu.");
}
export function colebrook(re: number, relativeRoughness: number) {
  positive(re, "Reynolds");
  positive(relativeRoughness, "Rugosidade relativa", true);
  if (re < 4000 || relativeRoughness > 0.05)
    throw new Error("Colebrook requer Re ≥ 4.000 e ε/D ≤ 0,05.");
  const x = bisect(
    (x) => x + 2 * Math.log10(relativeRoughness / 3.7 + (2.51 * x) / re),
    0.01,
    100,
  );
  return 1 / x ** 2;
}
export function laminarFriction(re: number) {
  positive(re, "Reynolds");
  if (re >= 2300) throw new Error("64/Re requer regime laminar (Re < 2.300).");
  return 64 / re;
}
export function friction(re: number, rr: number) {
  positive(re, "Reynolds", true);
  positive(rr, "Rugosidade relativa", true);
  if (rr > 0.05) throw new Error("ε/D deve ser ≤ 0,05.");
  if (!re) return 0;
  if (re < 2300) return laminarFriction(re);
  if (re >= 4000) return colebrook(re, rr);
  // Interpolação didática, contínua, explicitamente sinalizada na interface.
  const t = (re - 2300) / 1700;
  return ((1 - t) * 64) / 2300 + t * colebrook(4000, rr);
}
export function distributedLoss(f: number, l: number, d: number, v: number) {
  return (
    (((positive(f, "Atrito", true) * positive(l, "Comprimento", true)) /
      positive(d, "Diâmetro")) *
      positive(v, "Velocidade", true) ** 2) /
    (2 * G)
  );
}
export function localLoss(k: number, v: number) {
  return (
    (positive(k, "K", true) * positive(v, "Velocidade", true) ** 2) / (2 * G)
  );
}
export function totalLoss(losses: number[]) {
  return losses.reduce((s, h) => s + positive(h, "Perda", true), 0);
}
export function pressureDrop(h: number, rho: number) {
  return positive(rho, "Massa específica") * G * positive(h, "Perda", true);
}
export function wallShear(f: number, rho: number, v: number) {
  return (
    (positive(f, "Atrito", true) *
      positive(rho, "Massa específica") *
      positive(v, "Velocidade", true) ** 2) /
    8
  );
}
export function pipeResult(q: number, p: Pipe, fluid: Fluid = water) {
  validatePipe(p);
  validateFluid(fluid);
  const v = velocity(q, p.diameter),
    re = reynolds(v, p.diameter, fluid),
    f = friction(re, p.roughness / p.diameter);
  const distributed = distributedLoss(f, p.length, p.diameter, v),
    local = localLoss(p.k, v),
    total = distributed + local;
  return {
    q,
    area: area(p.diameter),
    velocity: v,
    reynolds: re,
    regime: regime(re),
    friction: f,
    distributed,
    local,
    total,
    pressure: pressureDrop(total, fluid.rho),
    shear: wallShear(f, fluid.rho, v),
    warning:
      regime(re) === "Transição"
        ? "Regime de transição: fator de atrito estimado por interpolação linear entre Re = 2.300 e 4.000. Resultado aproximado."
        : "",
  };
}
export function poiseuille(
  dp: number,
  d: number,
  l: number,
  fluid: Fluid = water,
) {
  validateFluid(fluid);
  positive(d, "Diâmetro");
  positive(l, "Comprimento");
  positive(dp, "Δp", true);
  const q = (Math.PI * d ** 4 * dp) / (128 * fluid.mu * l);
  if (reynolds(velocity(q, d), d, fluid) >= 2300)
    throw new Error(
      "Hagen–Poiseuille não se aplica: o resultado não é laminar.",
    );
  return q;
}
export function laminarProfile(
  v: number,
  d: number,
  r: number,
  fluid: Fluid = water,
) {
  if (Math.abs(finite(r, "Raio")) > positive(d, "Diâmetro") / 2)
    throw new Error("Ponto fora do tubo.");
  if (reynolds(v, d, fluid) >= 2300)
    throw new Error("Perfil parabólico disponível apenas para regime laminar.");
  return 2 * v * (1 - ((2 * r) / d) ** 2);
}
export function parallelPlates(
  dp: number,
  b: number,
  h: number,
  l: number,
  fluid: Fluid = water,
) {
  validateFluid(fluid);
  positive(dp, "Δp", true);
  positive(b, "Largura");
  positive(h, "Separação");
  positive(l, "Comprimento");
  if (b / h < 10)
    throw new Error("A aproximação de placas largas requer b/h ≥ 10.");
  const q = (b * h ** 3 * dp) / (12 * fluid.mu * l),
    re = reynolds(q / (b * h), 2 * h, fluid);
  if (re >= 1000)
    throw new Error(
      "Fora do domínio laminar conservador adotado: Re (Dh = 2h) < 1.000.",
    );
  return { q, reynolds: re };
}
export function requiredHead(
  dp: number,
  rho: number,
  v1: number,
  v2: number,
  dz: number,
  loss: number,
  alpha1 = 1,
  alpha2 = 1,
) {
  positive(rho, "Massa específica");
  positive(v1, "V1", true);
  positive(v2, "V2", true);
  positive(alpha1, "α1");
  positive(alpha2, "α2");
  return (
    finite(dp, "Δp") / (rho * G) +
    (alpha2 * v2 ** 2 - alpha1 * v1 ** 2) / (2 * G) +
    finite(dz, "Δz") +
    positive(loss, "Perda", true)
  );
}
export function series(q: number, pipes: Pipe[], fluid: Fluid = water) {
  if (!pipes.length) throw new Error("Adicione um trecho.");
  const branches = pipes.map((p) => pipeResult(q, p, fluid));
  return { branches, total: totalLoss(branches.map((p) => p.total)) };
}
export function parallel(q: number, pipes: Pipe[], fluid: Fluid = water) {
  positive(q, "Vazão", true);
  if (!pipes.length) throw new Error("Adicione um ramal.");
  pipes.forEach(validatePipe);
  validateFluid(fluid);
  if (!q) return { head: 0, flows: pipes.map(() => 0), residual: 0 };
  const atHead = (h: number, p: Pipe) =>
    h === 0 ? 0 : bisect((x) => pipeResult(x, p, fluid).total - h, 0, q);
  const upper = Math.min(...pipes.map((p) => pipeResult(q, p, fluid).total));
  const head = bisect(
    (h) => pipes.reduce((s, p) => s + atHead(h, p), 0) - q,
    0,
    upper,
  );
  const flows = pipes.map((p) => atHead(head, p));
  return { head, flows, residual: flows.reduce((s, x) => s + x, 0) - q };
}
export function venturi(
  dp: number,
  d1: number,
  d2: number,
  cd: number,
  rho: number,
) {
  positive(dp, "Δp", true);
  positive(rho, "Massa específica");
  positive(d1, "Diâmetro de entrada");
  positive(d2, "Garganta");
  positive(cd, "Cd");
  if (d2 >= d1 || cd > 1)
    throw new Error("Venturi requer D2 < D1 e 0 < Cd ≤ 1.");
  return cd * area(d2) * Math.sqrt((2 * dp) / (rho * (1 - (d2 / d1) ** 4)));
}
export function pumpHead(q: number, pump: Pump) {
  positive(q, "Vazão", true);
  positive(pump.a, "H de fechamento");
  positive(pump.b, "Coeficiente da bomba");
  return pump.a - pump.b * q ** 2;
}
export function systemHead(
  q: number,
  p: Pipe,
  staticHead: number,
  fluid: Fluid = water,
) {
  return (
    positive(staticHead, "Altura estática", true) +
    pipeResult(q, p, fluid).total
  );
}
export function hydraulicPower(q: number, h: number, rho: number) {
  return (
    positive(rho, "Massa específica") *
    G *
    positive(q, "Vazão", true) *
    positive(h, "Altura", true)
  );
}
export function shaftPower(ph: number, eta: number) {
  positive(ph, "Potência", true);
  positive(eta, "Rendimento");
  if (eta > 1) throw new Error("Rendimento deve ser ≤ 100%.");
  return ph / eta;
}
export function efficiency(ph: number, shaft: number) {
  positive(ph, "Potência hidráulica", true);
  positive(shaft, "Potência no eixo");
  if (ph > shaft)
    throw new Error("Potência hidráulica não pode superar a potência no eixo.");
  return ph / shaft;
}
export function operatingPoint(
  pump: Pump,
  p: Pipe,
  staticHead: number,
  eta: number,
  fluid: Fluid = water,
) {
  pumpHead(0, pump);
  systemHead(0, p, staticHead, fluid);
  shaftPower(0, eta);
  if (pump.a <= staticHead)
    throw new Error(
      "A bomba não vence a altura estática. Não há ponto de operação com vazão positiva.",
    );
  const q = bisect(
    (q) => pumpHead(q, pump) - systemHead(q, p, staticHead, fluid),
    0,
    Math.sqrt(pump.a / pump.b),
  );
  const h = pumpHead(q, pump),
    hydraulic = hydraulicPower(q, h, fluid.rho);
  return {
    q,
    h,
    hydraulic,
    shaft: shaftPower(hydraulic, eta),
    residual: h - systemHead(q, p, staticHead, fluid),
    ...{ warning: pipeResult(q, p, fluid).warning },
  };
}
export function affinity(
  q: number,
  h: number,
  p: number,
  n1: number,
  n2: number,
) {
  positive(n1, "Rotação inicial");
  positive(n2, "Rotação final");
  positive(q, "Vazão", true);
  positive(h, "Altura", true);
  positive(p, "Potência", true);
  const r = n2 / n1;
  return { q: q * r, h: h * r ** 2, p: p * r ** 3 };
}
/** Associação de bombas idênticas, na mesma rotação. */
export function combinedPump(
  pump: Pump,
  count: number,
  mode: "series" | "parallel",
): Pump {
  pumpHead(0, pump);
  if (!Number.isInteger(count) || count < 1)
    throw new Error("Quantidade deve ser um inteiro positivo.");
  return mode === "series"
    ? { a: pump.a * count, b: pump.b * count }
    : { a: pump.a, b: pump.b / count ** 2 };
}
export function eulerHead(u1: number, vt1: number, u2: number, vt2: number) {
  [u1, vt1, u2, vt2].forEach((x) => finite(x, "Velocidade"));
  return (u2 * vt2 - u1 * vt1) / G;
}
