import { useState } from 'react';
export function TechnicalDiagram({ length, diameter, q, loss }: {length:number;diameter:number;q:number;loss:number}) {
 return <figure className="technical-diagram"><svg viewBox="0 0 600 140" role="img" aria-label={`Tubo de ${length} metros, diâmetro ${diameter} milímetros, vazão ${q} litros por segundo. Perda ${loss.toLocaleString("pt-BR")} metros.`}>
 <path d="M70 45H530M70 85H530M90 36V94M510 36V94" fill="none" stroke="currentColor" strokeWidth="2"/>
 <path d="M150 65H210L202 60M210 65L202 70M360 65H420L412 60M420 65L412 70" fill="none" stroke="var(--chart-a)" strokeWidth="2"/>
 <path d="M90 108H510M90 102V114M510 102V114" stroke="var(--secondary)"/>
 <text x="90" y="24">Q = {q} L/s</text><text x="390" y="24">D = {diameter} mm</text><text x="250" y="128">L = {length} m</text>
 <text x="12" y="69">1</text><text x="572" y="69">2</text></svg><figcaption>Esquema sem escala · Perda de carga: {loss.toLocaleString("pt-BR")} m</figcaption></figure>;
}
export function DesignCatalog() {
 const [value,setValue]=useState('2');
 return <div className="catalog"><section className="panel"><h2>Superfícies e cores semânticas</h2><div className="swatches">{['surface','surface-secondary','selected'].map(token=><div className="swatch" key={token} style={{background:`var(--${token})`}}>{token}</div>)}</div></section>
 <section className="panel"><h2>Tipografia e valores</h2><p>IBM Plex Sans · parâmetros e instruções</p><div className="metric"><span>Vazão volumétrica</span><strong>2,000 <small>L/s</small></strong></div><div className="formula-strip">Re = ρVD/μ · hL = f(L/D)V²/(2g)</div></section>
 <section className="panel"><h2>Controles e estados</h2><label className="field"><span>Vazão · L/s</span><input type="number" value={value} onChange={e=>setValue(e.target.value)}/></label><button className="btn" onClick={()=>setValue('2')}>Restaurar exemplo</button> <button className="btn" disabled>Indisponível</button><p className="input-note">Exemplos de estados, sem executar cálculos.</p><div className="warning">O diâmetro interno deve ser maior que zero.</div><div className="notice">Cenário salvo neste navegador.</div></section>
 <section className="panel"><h2>Representação física</h2><TechnicalDiagram length={80} diameter={50} q={2} loss={2.191}/></section>
 <section className="panel"><h2>Tabela técnica</h2><div className="table-wrap"><table><thead><tr><th>Grandeza</th><th>Valor</th><th>Unidade</th></tr></thead><tbody><tr><td>Diâmetro</td><td>50,000</td><td>mm</td></tr></tbody></table></div></section></div>;
}
