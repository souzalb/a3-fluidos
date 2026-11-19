import json
from pathlib import Path
from math import log10, sqrt
import pytest
from mecanica_fluidos import core as h

BASELINE = json.loads((Path(__file__).parent / 'typescript-baseline.json').read_text(encoding='utf-8'))
P = h.Pipe(.05, 80, .000045, 3.5)

def compare(actual, expected):
    if isinstance(expected, dict):
        for key, value in expected.items(): compare(actual[key], value)
    elif isinstance(expected, list):
        assert len(actual) == len(expected)
        for a, b in zip(actual, expected): compare(a, b)
    elif isinstance(expected, (float, int)):
        assert actual == pytest.approx(expected, rel=1e-9, abs=1e-10)
    else: assert actual == expected

@pytest.mark.parametrize('case', BASELINE)
def test_equivalence_with_original_typescript(case):
    data = case['input']; fluid = h.Fluid(**data['fluid'])
    if case['kind'] == 'pipe': result = h.pipe_result(data['q'], h.Pipe(**data['pipe']), fluid)
    elif case['kind'] == 'pump': result = h.operating_point(h.Pump(**data['pump']), h.Pipe(**data['pipe']), data['staticHead'], data['eta'], fluid)
    else: result = getattr(h, case['kind'])(data['q'], [h.Pipe(**p) for p in data['pipes']], fluid)
    compare(result, case['expected'])

def test_poiseuille_matches_darcy_and_profile():
    q = h.poiseuille(100, .01, 10)
    assert h.pipe_result(q, h.Pipe(.01,10,0,0))['pressure'] == pytest.approx(100)
    v = h.velocity(q,.01)
    assert h.laminar_profile(v,.01,0) == 2*v
    assert h.laminar_profile(v,.01,.005) == 0
    assert h.flow(v,.01) == pytest.approx(q)

def test_colebrook_residual():
    f = h.colebrook(1e5,.001)
    assert 1/sqrt(f) + 2*log10(.001/3.7+2.51/(1e5*sqrt(f))) == pytest.approx(0,abs=1e-10)

def test_conservation_in_network():
    pipes = [P,h.Pipe(.04,90,.000045,3.5)]
    r = h.parallel(.002,pipes)
    assert sum(r['flows']) == pytest.approx(.002,abs=1e-10)
    for q,p in zip(r['flows'],pipes): assert h.pipe_result(q,p)['total'] == pytest.approx(r['head'],abs=1e-7)

def test_auxiliary_equations():
    assert h.parallel_plates(10,.1,.001,1,h.Fluid(1000,.001))['q'] == pytest.approx(8.333333333e-8)
    q = h.venturi(10000,.1,.05,.98,998.2)
    assert (q/(.98*h.area(.05)))**2*998.2*(1-.5**4)/2 == pytest.approx(10000)
    assert h.required_head(1000,1000,2,3,15,5,2,1) == pytest.approx(20+1/h.G+1/(2*h.G))
    assert h.affinity(1,2,3,1000,2000) == dict(q=2,h=8,p=24)
    assert h.combined_pump(h.Pump(40,200000),2,'parallel') == h.Pump(40,50000)
    assert h.combined_pump(h.Pump(40,200000),2,'series') == h.Pump(80,400000)
    assert h.euler_head(5,0,20,12) == pytest.approx(240/h.G)
    assert h.efficiency(75,100) == .75

@pytest.mark.parametrize('fn', [
    lambda:h.area(0), lambda:h.area(float('nan')), lambda:h.Fluid(-1,.001),
    lambda:h.pipe_result(-1,P), lambda:h.colebrook(2000,0),
    lambda:h.poiseuille(1e6,.1,1), lambda:h.laminar_profile(1,.05,.03),
    lambda:h.shaft_power(100,1.1), lambda:h.venturi(1,.05,.1,1,1000),
    lambda:h.parallel_plates(10,.001,.001,1), lambda:h.combined_pump(h.Pump(40,1),0,'series'),
    lambda:h.operating_point(h.Pump(10,2e5),P,15,.75),
])
def test_invalid_domains(fn):
    with pytest.raises(ValueError): fn()
