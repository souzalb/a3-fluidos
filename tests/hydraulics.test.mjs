import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as h from '../frontend/src/lib/hydraulics.ts';
import * as c from '../frontend/src/lib/calculations.ts';
import { calculators } from '../frontend/src/calculators.ts';
const cases = JSON.parse(readFileSync(new URL('./typescript-baseline.json', import.meta.url)));
const pipe = { diameter: .05, length: 80, roughness: .000045, k: 3.5 };
function compare(a, e) {
  if (typeof e === 'number') assert.ok(Math.abs(a-e) <= Math.max(1e-10, Math.abs(e)*1e-9), `${a} != ${e}`);
  else if (e && typeof e === 'object') for (const k of Object.keys(e)) compare(a[k],e[k]);
  else assert.equal(a,e);
}
for (const [i,item] of cases.entries()) test(`Referencia ${i+1}: ${item.kind}`, () => {
  const d=item.input;
  const r=item.kind==='pipe'?h.pipeResult(d.q,d.pipe,d.fluid):item.kind==='pump'?h.operatingPoint(d.pump,d.pipe,d.staticHead,d.eta,d.fluid):h[item.kind](d.q,d.pipes,d.fluid);
  compare(r,item.expected);
});
for (const [index,calc] of calculators.entries()) test(calc.title, () => {
  assert.ok(Object.values(c.calculateCalculator({index,values:calc.fields.map(f=>f[2])})).every(Number.isFinite));
});
test('Poiseuille equivale a Darcy; perfil respeita parede e centro',()=>{
  const q=h.poiseuille(100,.01,10), v=h.velocity(q,.01);
  compare(h.pipeResult(q,{diameter:.01,length:10,roughness:0,k:0}).pressure,100);
  assert.equal(h.laminarProfile(v,.01,0),2*v); assert.equal(h.laminarProfile(v,.01,.005),0);
});
test('Colebrook satisfaz a equacao',()=>{
  const f=h.colebrook(100000,.001);
  assert.ok(Math.abs(1/Math.sqrt(f)+2*Math.log10(.001/3.7+2.51/(100000*Math.sqrt(f))))<1e-10);
});
test('Graficos de perda e perfil calculados localmente',()=>{
  const r=c.calculatePipe({q:.000001,pipe,fluid:h.water});
  assert.equal(r.lossCurve.length,21); assert.equal(r.profile.length,41);
  compare(r.lossCurve.at(-1).h,r.distributed); compare(r.profile[20].u,2*r.velocity);
});
test('Bombas associadas: intersecao e potencia',()=>{
  for(const pumpMode of ['series','parallel']) {
    const r=c.calculatePump({pipe,fluid:h.water,a:40,b:200000,staticHead:15,eta:.75,count:2,pumpMode});
    assert.equal(r.points.length,81); assert.ok(Math.abs(r.residual)<1e-7); compare(r.shaft*.75,r.hydraulic);
  }
});
test('Redes conservam massa e igualam perdas',()=>{
  const r=c.calculateNetwork({q:.002,pipes:[pipe,{...pipe,diameter:.04}],fluid:h.water,mode:'parallel'});
  compare(r.flows.reduce((a,b)=>a+b),.002); r.branches.forEach(b=>compare(b.total,r.head));
});
test('Entradas invalidas e limites fisicos',()=>{
  assert.throws(()=>h.pipeResult(.002,{...pipe,diameter:0}));
  assert.throws(()=>h.colebrook(3000,.001));
  assert.throws(()=>h.operatingPoint({a:40,b:200000},pipe,50,.75));
  assert.throws(()=>c.calculateCalculator({index:3,values:[3000,.001,998,1]}));
  assert.throws(()=>c.calculateCalculator({index:0,values:[NaN,.002,998,.001]}));
  assert.throws(()=>c.calculateCalculator({index:3,values:[100,-.01,998,1]}));
});
test('Potencia zero preserva rendimento',()=>{
  compare(c.calculateCalculator({index:6,values:[0,25,998.2,.75]}),{'Potência hidráulica · W':0,'Potência no eixo · W':0,Rendimento:.75});
});
