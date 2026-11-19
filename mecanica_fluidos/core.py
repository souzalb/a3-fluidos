"""Escoamento permanente, newtoniano e incompressível; fator de Darcy.

Funções puras sem dependências web. Transição interpolada conforme o modelo
didático original; equações e limitações documentadas no manual.
"""
from dataclasses import dataclass
from math import isfinite, log10, pi, sqrt
from typing import Callable

G = 9.80665

def finite(value: float, name: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not isfinite(value):
        raise ValueError(f"{name} deve ser finito.")
    return value

def positive(value: float, name: str, zero: bool = False) -> float:
    finite(value, name)
    if value < 0 or (value == 0 and not zero):
        raise ValueError(f"{name} deve ser {'não negativo' if zero else 'maior que zero'}.")
    return value

@dataclass(frozen=True)
class Fluid:
    rho: float = 998.2
    mu: float = 0.001002
    def __post_init__(self):
        positive(self.rho, 'Massa específica')
        positive(self.mu, 'Viscosidade')

@dataclass(frozen=True)
class Pipe:
    diameter: float
    length: float
    roughness: float = 0.000045
    k: float = 0
    def __post_init__(self):
        positive(self.diameter, 'Diâmetro')
        positive(self.length, 'Comprimento')
        positive(self.roughness, 'Rugosidade', True)
        positive(self.k, 'Coeficiente K', True)
        if self.roughness / self.diameter > .05:
            raise ValueError('Rugosidade relativa acima de 0,05: fora do domínio adotado.')

@dataclass(frozen=True)
class Pump:
    a: float
    b: float
    def __post_init__(self):
        positive(self.a, 'Altura de fechamento')
        positive(self.b, 'Coeficiente da bomba')

WATER = Fluid()

def area(d: float) -> float:
    return pi * positive(d, 'Diâmetro') ** 2 / 4

def velocity(q: float, d: float) -> float:
    return positive(q, 'Vazão', True) / area(d)

def flow(v: float, d: float) -> float:
    return positive(v, 'Velocidade', True) * area(d)

def reynolds(v: float, d: float, fluid: Fluid = WATER) -> float:
    return fluid.rho * positive(v, 'Velocidade', True) * positive(d, 'Diâmetro') / fluid.mu

def regime(re: float) -> str:
    positive(re, 'Reynolds', True)
    if re == 0: return 'Sem escoamento'
    if re < 2300: return 'Laminar'
    if re < 4000: return 'Transição'
    return 'Turbulento'

def bisect(fn: Callable[[float], float], lo: float, hi: float) -> float:
    a, b = finite(fn(lo), 'Resíduo'), finite(fn(hi), 'Resíduo')
    if a == 0: return lo
    if b == 0: return hi
    if a * b > 0: raise ValueError('Não existe raiz no intervalo informado.')
    for _ in range(100):
        m = (lo + hi) / 2
        y = finite(fn(m), 'Resíduo')
        if abs(y) < 1e-12 or hi - lo < 1e-14: return m
        if a * y <= 0: hi = m
        else: lo, a = m, y
    raise ValueError('O método numérico não convergiu.')

def colebrook(re: float, relative_roughness: float) -> float:
    positive(re, 'Reynolds')
    positive(relative_roughness, 'Rugosidade relativa', True)
    if re < 4000 or relative_roughness > .05:
        raise ValueError('Colebrook requer Re ≥ 4.000 e ε/D ≤ 0,05.')
    x = bisect(lambda x: x + 2 * log10(relative_roughness / 3.7 + 2.51 * x / re), .01, 100)
    return 1 / x ** 2

def laminar_friction(re: float) -> float:
    positive(re, 'Reynolds')
    if re >= 2300: raise ValueError('64/Re requer regime laminar (Re < 2.300).')
    return 64 / re

def friction(re: float, rr: float) -> float:
    positive(re, 'Reynolds', True)
    positive(rr, 'Rugosidade relativa', True)
    if rr > .05: raise ValueError('ε/D deve ser ≤ 0,05.')
    if re == 0: return 0
    if re < 2300: return laminar_friction(re)
    if re >= 4000: return colebrook(re, rr)
    t = (re - 2300) / 1700
    return (1 - t) * 64 / 2300 + t * colebrook(4000, rr)

def distributed_loss(f: float, length: float, d: float, v: float) -> float:
    return positive(f, 'Atrito', True) * positive(length, 'Comprimento', True) / positive(d, 'Diâmetro') * positive(v, 'Velocidade', True) ** 2 / (2 * G)

def local_loss(k: float, v: float) -> float:
    return positive(k, 'K', True) * positive(v, 'Velocidade', True) ** 2 / (2 * G)

def total_loss(losses: list[float]) -> float:
    return sum(positive(h, 'Perda', True) for h in losses)

def pressure_drop(h: float, rho: float) -> float:
    return positive(rho, 'Massa específica') * G * positive(h, 'Perda', True)

def wall_shear(f: float, rho: float, v: float) -> float:
    return positive(f, 'Atrito', True) * positive(rho, 'Massa específica') * positive(v, 'Velocidade', True) ** 2 / 8

def pipe_result(q: float, p: Pipe, fluid: Fluid = WATER) -> dict:
    v = velocity(q, p.diameter)
    re = reynolds(v, p.diameter, fluid)
    f = friction(re, p.roughness / p.diameter)
    distributed = distributed_loss(f, p.length, p.diameter, v)
    local = local_loss(p.k, v)
    total = distributed + local
    return dict(q=q, area=area(p.diameter), velocity=v, reynolds=re, regime=regime(re),
                friction=f, distributed=distributed, local=local, total=total,
                pressure=pressure_drop(total, fluid.rho), shear=wall_shear(f, fluid.rho, v),
                warning='Regime de transição: fator de atrito estimado por interpolação linear entre Re = 2.300 e 4.000. Resultado aproximado.' if regime(re) == 'Transição' else '')

def poiseuille(dp: float, d: float, length: float, fluid: Fluid = WATER) -> float:
    positive(d, 'Diâmetro'); positive(length, 'Comprimento'); positive(dp, 'Δp', True)
    q = pi * d ** 4 * dp / (128 * fluid.mu * length)
    if reynolds(velocity(q, d), d, fluid) >= 2300:
        raise ValueError('Hagen–Poiseuille não se aplica: o resultado não é laminar.')
    return q

def laminar_profile(v: float, d: float, r: float, fluid: Fluid = WATER) -> float:
    if abs(finite(r, 'Raio')) > positive(d, 'Diâmetro') / 2: raise ValueError('Ponto fora do tubo.')
    if reynolds(v, d, fluid) >= 2300: raise ValueError('Perfil parabólico disponível apenas para regime laminar.')
    return 2 * v * (1 - (2 * r / d) ** 2)

def parallel_plates(dp: float, b: float, h: float, length: float, fluid: Fluid = WATER) -> dict:
    positive(dp, 'Δp', True); positive(b, 'Largura'); positive(h, 'Separação'); positive(length, 'Comprimento')
    if b / h < 10: raise ValueError('A aproximação de placas largas requer b/h ≥ 10.')
    q = b * h ** 3 * dp / (12 * fluid.mu * length)
    re = reynolds(q / (b * h), 2 * h, fluid)
    if re >= 1000: raise ValueError('Fora do domínio laminar conservador adotado: Re (Dh = 2h) < 1.000.')
    return dict(q=q, reynolds=re)

def required_head(dp: float, rho: float, v1: float, v2: float, dz: float, loss: float, alpha1: float = 1, alpha2: float = 1) -> float:
    positive(rho, 'Massa específica'); positive(v1, 'V1', True); positive(v2, 'V2', True)
    positive(alpha1, 'α1'); positive(alpha2, 'α2')
    return finite(dp, 'Δp') / (rho * G) + (alpha2 * v2 ** 2 - alpha1 * v1 ** 2) / (2 * G) + finite(dz, 'Δz') + positive(loss, 'Perda', True)

def series(q: float, pipes: list[Pipe], fluid: Fluid = WATER) -> dict:
    if not pipes: raise ValueError('Adicione um trecho.')
    branches = [pipe_result(q, p, fluid) for p in pipes]
    return dict(branches=branches, total=total_loss([p['total'] for p in branches]))

def parallel(q: float, pipes: list[Pipe], fluid: Fluid = WATER) -> dict:
    positive(q, 'Vazão', True)
    if not pipes: raise ValueError('Adicione um ramal.')
    if q == 0: return dict(head=0, flows=[0 for _ in pipes], residual=0)
    def at_head(head, p):
        return 0 if head == 0 else bisect(lambda x: pipe_result(x, p, fluid)['total'] - head, 0, q)
    upper = min(pipe_result(q, p, fluid)['total'] for p in pipes)
    head = bisect(lambda h: sum(at_head(h, p) for p in pipes) - q, 0, upper)
    flows = [at_head(head, p) for p in pipes]
    return dict(head=head, flows=flows, residual=sum(flows) - q)

def venturi(dp: float, d1: float, d2: float, cd: float, rho: float) -> float:
    positive(dp, 'Δp', True); positive(rho, 'Massa específica'); positive(d1, 'Diâmetro de entrada'); positive(d2, 'Garganta'); positive(cd, 'Cd')
    if d2 >= d1 or cd > 1: raise ValueError('Venturi requer D2 < D1 e 0 < Cd ≤ 1.')
    return cd * area(d2) * sqrt(2 * dp / (rho * (1 - (d2 / d1) ** 4)))

def pump_head(q: float, pump: Pump) -> float:
    return pump.a - pump.b * positive(q, 'Vazão', True) ** 2

def system_head(q: float, p: Pipe, static_head: float, fluid: Fluid = WATER) -> float:
    return positive(static_head, 'Altura estática', True) + pipe_result(q, p, fluid)['total']

def hydraulic_power(q: float, h: float, rho: float) -> float:
    return positive(rho, 'Massa específica') * G * positive(q, 'Vazão', True) * positive(h, 'Altura', True)

def shaft_power(ph: float, eta: float) -> float:
    positive(ph, 'Potência', True); positive(eta, 'Rendimento')
    if eta > 1: raise ValueError('Rendimento deve ser ≤ 100%.')
    return ph / eta

def efficiency(ph: float, shaft: float) -> float:
    positive(ph, 'Potência hidráulica', True); positive(shaft, 'Potência no eixo')
    if ph > shaft: raise ValueError('Potência hidráulica não pode superar a potência no eixo.')
    return ph / shaft

def operating_point(pump: Pump, p: Pipe, static_head: float, eta: float, fluid: Fluid = WATER) -> dict:
    system_head(0, p, static_head, fluid); shaft_power(0, eta)
    if pump.a <= static_head: raise ValueError('A bomba não vence a altura estática. Não há ponto de operação com vazão positiva.')
    q = bisect(lambda q: pump_head(q, pump) - system_head(q, p, static_head, fluid), 0, sqrt(pump.a / pump.b))
    head = pump_head(q, pump)
    hydraulic = hydraulic_power(q, head, fluid.rho)
    return dict(q=q, h=head, hydraulic=hydraulic, shaft=shaft_power(hydraulic, eta),
                residual=head - system_head(q, p, static_head, fluid), warning=pipe_result(q, p, fluid)['warning'])

def affinity(q: float, h: float, p: float, n1: float, n2: float) -> dict:
    positive(n1, 'Rotação inicial'); positive(n2, 'Rotação final'); positive(q, 'Vazão', True); positive(h, 'Altura', True); positive(p, 'Potência', True)
    ratio = n2 / n1
    return dict(q=q * ratio, h=h * ratio ** 2, p=p * ratio ** 3)

def combined_pump(pump: Pump, count: int, mode: str) -> Pump:
    if isinstance(count, bool) or not isinstance(count, int) or count < 1: raise ValueError('Quantidade deve ser um inteiro positivo.')
    if mode == 'series': return Pump(pump.a * count, pump.b * count)
    if mode == 'parallel': return Pump(pump.a, pump.b / count ** 2)
    raise ValueError('Associação deve ser series ou parallel.')

def euler_head(u1: float, vt1: float, u2: float, vt2: float) -> float:
    for v in (u1, vt1, u2, vt2): finite(v, 'Velocidade')
    return (u2 * vt2 - u1 * vt1) / G
