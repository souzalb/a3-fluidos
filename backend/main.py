"""FastAPI: cálculos e frontend no mesmo servidor, sem autenticação."""
import os
from dataclasses import asdict
from pathlib import Path
from typing import Annotated, Literal
from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, FiniteFloat
from mecanica_fluidos import core as h

class Input(BaseModel):
    model_config = ConfigDict(extra='forbid', allow_inf_nan=False)

class FluidInput(Input):
    rho: Annotated[FiniteFloat, Field(gt=0)] = 998.2
    mu: Annotated[FiniteFloat, Field(gt=0)] = .001002
    def domain(self): return h.Fluid(**self.model_dump())

class PipeInput(Input):
    diameter: Annotated[FiniteFloat, Field(gt=0)]
    length: Annotated[FiniteFloat, Field(gt=0)]
    roughness: Annotated[FiniteFloat, Field(ge=0)]
    k: Annotated[FiniteFloat, Field(ge=0)]
    def domain(self): return h.Pipe(**self.model_dump())

class PipeRequest(Input):
    q: Annotated[FiniteFloat, Field(ge=0)]
    pipe: PipeInput
    fluid: FluidInput = Field(default_factory=FluidInput)

class PumpRequest(Input):
    pipe: PipeInput
    fluid: FluidInput = Field(default_factory=FluidInput)
    a: Annotated[FiniteFloat, Field(gt=0)]
    b: Annotated[FiniteFloat, Field(gt=0)]
    staticHead: Annotated[FiniteFloat, Field(ge=0)]
    eta: Annotated[FiniteFloat, Field(gt=0, le=1)]
    count: Annotated[int, Field(strict=True, ge=1, le=100)] = 1
    pumpMode: Literal['series', 'parallel'] = 'series'

class NetworkRequest(Input):
    q: Annotated[FiniteFloat, Field(ge=0)]
    pipes: Annotated[list[PipeInput], Field(min_length=1, max_length=8)]
    fluid: FluidInput = Field(default_factory=FluidInput)
    mode: Literal['series', 'parallel']

class CalculatorRequest(Input):
    index: Annotated[int, Field(strict=True, ge=0, le=8)]
    values: Annotated[list[FiniteFloat], Field(min_length=4, max_length=8)]

app = FastAPI(title='A3 Fluidos API', version='2.0.0', description='Biblioteca Python de mecânica dos fluidos. Entradas e resultados em SI.')

@app.exception_handler(RequestValidationError)
async def validation_error(_request, exc):
    fields = ', '.join('.'.join(str(x) for x in e['loc'][1:]) for e in exc.errors())
    return JSONResponse(status_code=422, content={'detail': f'Confira os campos obrigatórios, seus valores e limites: {fields}.'})

@app.exception_handler(ValueError)
async def domain_error(_request, exc):
    return JSONResponse(status_code=422, content={'detail': str(exc)})

@app.exception_handler(OverflowError)
async def overflow_error(_request, _exc):
    return JSONResponse(status_code=422, content={'detail': 'Valores fora da faixa numérica suportada.'})

@app.exception_handler(ZeroDivisionError)
async def underflow_error(_request, _exc):
    return JSONResponse(status_code=422, content={'detail': 'Valores muito pequenos para a precisão numérica disponível.'})

@app.get('/api/health')
def health(): return {'status': 'ok', 'engine': 'python', 'version': '2.0.0'}

@app.post('/api/pipes')
def pipes(data: PipeRequest):
    p, fluid = data.pipe.domain(), data.fluid.domain()
    r = h.pipe_result(data.q, p, fluid)
    r['lossCurve'] = [dict(x=p.length*i/20, h=r['distributed']*i/20) for i in range(21)]
    r['profile'] = [dict(r=(i/40-.5)*p.diameter*1000, u=h.laminar_profile(r['velocity'],p.diameter,(i/40-.5)*p.diameter,fluid)) for i in range(41)] if 0 < r['reynolds'] < 2300 else []
    return r

@app.post('/api/pumps')
def pumps(data: PumpRequest):
    p, fluid = data.pipe.domain(), data.fluid.domain()
    curve = h.combined_pump(h.Pump(data.a, data.b), data.count, data.pumpMode)
    result = h.operating_point(curve, p, data.staticHead, data.eta, fluid)
    max_q = (curve.a/curve.b)**.5
    result['curve'] = asdict(curve)
    result['maxQ'] = max_q * 3600
    result['points'] = [dict(q=(q:=max_q*i/80)*3600, bomba=max(0,h.pump_head(q,curve)), sistema=h.system_head(q,p,data.staticHead,fluid)) for i in range(81)]
    return result

@app.post('/api/networks')
def networks(data: NetworkRequest):
    ps, fluid = [p.domain() for p in data.pipes], data.fluid.domain()
    if data.mode == 'series':
        return {**h.series(data.q,ps,fluid), 'kind':'series', 'residual':0}
    result = h.parallel(data.q,ps,fluid)
    return {**result, 'kind':'parallel', 'branches':[h.pipe_result(q,p,fluid) for q,p in zip(result['flows'],ps)]}

@app.post('/api/calculators')
def calculators(data: CalculatorRequest):
    i, v = data.index, data.values
    lengths = [4,6,6,4,8,5,4,5,4]
    if len(v) != lengths[i]: raise ValueError(f'Esta calculadora requer {lengths[i]} valores.')
    if i == 0:
        d,q,rho,mu=v
        return {'Área · m²':h.area(d),'Velocidade · m/s':h.velocity(q,d),'Reynolds':h.reynolds(h.velocity(q,d),d,h.Fluid(rho,mu))}
    if i == 1:
        d,length,dp,mu,rho,r=v; fluid=h.Fluid(rho,mu)
        q=h.poiseuille(dp,d,length,fluid)
        return {'Vazão · m³/s':q,'Velocidade local · m/s':h.laminar_profile(h.velocity(q,d),d,r,fluid)}
    if i == 2:
        b,gap,length,dp,mu,rho=v
        result=h.parallel_plates(dp,b,gap,length,h.Fluid(rho,mu))
        return {'Vazão · m³/s':result['q'],'Reynolds (Dh = 2h)':result['reynolds']}
    if i == 3:
        re,rr,rho,vel=v
        h.positive(rr,'Rugosidade relativa',True)
        if rr>.05: raise ValueError('ε/D deve ser ≤ 0,05.')
        if 2300<=re<4000: raise ValueError('Regime de transição: equações puras não aplicáveis.')
        f=h.laminar_friction(re) if re<2300 else h.colebrook(re,rr)
        return {'Fator de Darcy':f,'Cisalhamento · Pa':h.wall_shear(f,rho,vel)}
    if i == 4: return {'Altura requerida · m':h.required_head(*v)}
    if i == 5:
        d1,d2,dp,cd,rho=v
        return {'Vazão · m³/s':h.venturi(dp,d1,d2,cd,rho)}
    if i == 6:
        q,head,rho,eta=v
        ph=h.hydraulic_power(q,head,rho); pe=h.shaft_power(ph,eta)
        return {'Potência hidráulica · W':ph,'Potência no eixo · W':pe,'Rendimento':h.efficiency(ph,pe) if pe else eta}
    if i == 7:
        result=h.affinity(*v)
        return {'Vazão final · m³/s':result['q'],'Altura final · m':result['h'],'Potência final · W':result['p']}
    return {'Altura teórica · m':h.euler_head(*v)}

# API routes are registered before the frontend. Unknown API paths stay JSON 404.
@app.api_route('/api/{path:path}', methods=['GET','POST','PUT','DELETE','PATCH'])
def api_not_found(path: str): raise HTTPException(404, 'Endpoint não encontrado.')

dist = Path(os.environ.get('FRONTEND_DIST', Path(__file__).resolve().parents[1] / 'frontend' / 'dist'))
if (dist / 'index.html').exists():
    app.mount('/', StaticFiles(directory=dist, html=True), name='frontend')
