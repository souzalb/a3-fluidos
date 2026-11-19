import pytest
from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)
PIPE = dict(diameter=.05,length=80,roughness=.000045,k=3.5)

def test_health_and_frontend():
    assert client.get('/api/health').json()['engine'] == 'python'
    assert client.get('/').status_code == 200
    assert 'root' in client.get('/').text
    assert client.get('/api/missing').status_code == 404

def test_pipe_chart_and_laminar_profile():
    r=client.post('/api/pipes',json=dict(q=.002,pipe=PIPE))
    assert r.status_code == 200
    result=r.json()
    assert result['total'] == pytest.approx(2.1906112621795173,rel=1e-9)
    assert len(result['lossCurve']) == 21
    assert result['lossCurve'][-1]['h'] == result['distributed']
    assert result['profile'] == []
    result=client.post('/api/pipes',json=dict(q=.000001,pipe=PIPE)).json()
    assert len(result['profile']) == 41
    assert result['profile'][20]['u'] == pytest.approx(2*result['velocity'])

def test_pump_chart():
    r=client.post('/api/pumps',json=dict(pipe=PIPE,a=40,b=200000,staticHead=15,eta=.75))
    assert r.status_code == 200
    result=r.json()
    assert len(result['points']) == 81
    assert abs(result['residual']) < 1e-7
    assert result['points'][0]['bomba'] == 40
    assert result['points'][0]['sistema'] == 15

@pytest.mark.parametrize('mode',['series','parallel'])
def test_network_rows(mode):
    r=client.post('/api/networks',json=dict(q=.002,pipes=[PIPE,PIPE],mode=mode))
    assert r.status_code == 200
    result=r.json()
    assert len(result['branches']) == 2
    assert result['branches'][0]['q'] == pytest.approx(.001 if mode=='parallel' else .002)

@pytest.mark.parametrize('index,values',[
    (0,[.05,.002,998.2,.001002]),(1,[.01,10,100,.001002,998.2,0]),
    (2,[.1,.001,1,10,.001002,998.2]),(3,[100000,.001,998.2,1]),
    (4,[0,998.2,0,0,15,5,1,1]),(5,[.1,.05,10000,.98,998.2]),
    (6,[.005,25,998.2,.75]),(7,[.005,25,2000,1750,1450]),(8,[5,0,20,12]),
])
def test_all_calculators(index,values):
    r=client.post('/api/calculators',json=dict(index=index,values=values))
    assert r.status_code == 200
    assert all(isinstance(x,(int,float)) for x in r.json().values())

@pytest.mark.parametrize('endpoint,payload',[
    ('pipes',dict(q=None,pipe=PIPE)), ('pipes',dict(q=-1,pipe=PIPE)),
    ('pipes',dict(q=.002,pipe={**PIPE,'diameter':0})),
    ('networks',dict(q=.002,pipes=[PIPE]*9,mode='parallel')),
    ('networks',dict(q=.002,pipes=[PIPE],mode='invalid')),
    ('pumps',dict(pipe=PIPE,a=40,b=200000,staticHead=50,eta=.75)),
    ('pumps',dict(pipe=PIPE,a=40,b=200000,staticHead=15,eta=0)),
    ('calculators',dict(index=3,values=[3000,.001,998.2,1])),
    ('calculators',dict(index=2,values=[1,2,3,4])),
    ('calculators',dict(index=9,values=[1,2,3,4])),
])
def test_validation_is_useful_json(endpoint,payload):
    r=client.post('/api/'+endpoint,json=payload)
    assert r.status_code == 422
    assert isinstance(r.json()['detail'],str)

def test_zero_power_does_not_fail():
    r=client.post('/api/calculators',json=dict(index=6,values=[0,25,998.2,.75]))
    assert r.status_code == 200
    assert r.json()['Potência no eixo · W'] == 0
