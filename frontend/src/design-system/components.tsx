import { useState } from "react";
export function CaseDiagram({ module }: { module: string }) {
  return (
    <svg className="case-diagram" viewBox="0 0 280 80" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        {module === "pipes" ? (
          <>
            <path d="M12 24H268M12 56H268M30 18V62M36 18V62M244 18V62M250 18V62" />
            <path
              className="diagram-accent"
              d="M70 40H115L108 35M115 40L108 45M170 40H215L208 35M215 40L208 45"
            />
          </>
        ) : module === "pumps" ? (
          <>
            <path d="M12 32V66H60V32M220 8V42H268V8M60 54H118M158 54H202V30H220" />
            <circle cx="138" cy="54" r="20" />
            <path
              className="diagram-accent"
              d="M130 44L148 54L130 64ZM18 45H54M226 21H262"
            />
          </>
        ) : (
          <>
            <path d="M12 40H62V14H218V40H268M62 40V66H218V40" />
            <circle cx="62" cy="40" r="4" />
            <circle cx="218" cy="40" r="4" />
            <path
              className="diagram-accent"
              d="M116 14H160L153 9M160 14L153 19M116 66H160L153 61M160 66L153 71"
            />
          </>
        )}
      </g>
    </svg>
  );
}
export function TechnicalDiagram({
  length,
  diameter,
  q,
  loss,
}: {
  length: number;
  diameter: number;
  q: number;
  loss: number;
}) {
  const [zoom, setZoom] = useState(1);
  const n = (v: number) =>
    v.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  return (
    <figure className="technical-diagram">
      <div className="diagram-toolbar">
        <span>Modelo do trecho</span>
        <div>
          <button
            aria-label="Reduzir diagrama"
            disabled={zoom <= 1}
            onClick={() => setZoom((v) => Math.max(1, v - 0.25))}
          >
            −
          </button>
          <button
            aria-label="Restaurar zoom do diagrama"
            onClick={() => setZoom(1)}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            aria-label="Ampliar diagrama"
            disabled={zoom >= 2}
            onClick={() => setZoom((v) => Math.min(2, v + 0.25))}
          >
            +
          </button>
        </div>
      </div>
      <div
        className="diagram-viewport"
        tabIndex={0}
        aria-label="Diagrama de tubulação; use os controles para ampliar e role para explorar"
      >
        <svg
          style={{
            width: zoom * 100 + "%",
            maxWidth: "none",
            maxHeight: zoom * 280,
          }}
          viewBox="0 0 720 240"
          role="img"
          aria-label={
            "Tubo de " +
            n(length) +
            " metros, diâmetro " +
            n(diameter) +
            " milímetros, vazão " +
            n(q) +
            " litros por segundo. Perda " +
            n(loss) +
            " metros."
          }
        >
          <path
            d="M100 80H620V148H100Z"
            fill="var(--surface)"
            stroke="var(--secondary)"
            strokeWidth="2"
          />
          <path d="M100 92H620M100 136H620" stroke="var(--border)" />
          <path
            d="M120 72V156M132 72V156M588 72V156M600 72V156"
            stroke="var(--foreground)"
            strokeWidth="3"
          />
          <path
            d="M180 114H270L260 108M270 114L260 120M420 114H510L500 108M510 114L500 120"
            fill="none"
            stroke="var(--chart-a)"
            strokeWidth="2"
          />
          <path
            d="M120 184H600M120 176V192M600 176V192"
            stroke="var(--secondary)"
          />
          <circle
            cx="68"
            cy="114"
            r="16"
            fill="var(--surface-secondary)"
            stroke="var(--border-strong)"
          />
          <circle
            cx="652"
            cy="114"
            r="16"
            fill="var(--surface-secondary)"
            stroke="var(--border-strong)"
          />
          <text x="64" y="119">
            1
          </text>
          <text x="648" y="119">
            2
          </text>
          <text x="120" y="46">
            Q = {n(q)} L/s
          </text>
          <text x="480" y="46">
            D = {n(diameter)} mm
          </text>
          <text x="300" y="212">
            L = {n(length)} m
          </text>
        </svg>
      </div>
      <figcaption>
        <span>Esquema sem escala</span>
        <span>Δh = {n(loss)} m</span>
      </figcaption>
    </figure>
  );
}
export function DesignCatalog() {
  const [value, setValue] = useState("2");
  return (
    <div className="catalog">
      <section className="panel">
        <h2>Superfícies e cores semânticas</h2>
        <div className="swatches">
          {["surface", "surface-secondary", "selected"].map((token) => (
            <div
              className="swatch"
              key={token}
              style={{ background: `var(--${token})` }}
            >
              {token}
            </div>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Tipografia e valores</h2>
        <p>Geist Sans · parâmetros e instruções</p>
        <div className="metric">
          <span>Vazão volumétrica</span>
          <strong>
            2,000 <small>L/s</small>
          </strong>
        </div>
        <div className="formula-strip">Re = ρVD/μ · hL = f(L/D)V²/(2g)</div>
      </section>
      <section className="panel">
        <h2>Controles e estados</h2>
        <label className="field">
          <span>Vazão · L/s</span>
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <button className="btn" onClick={() => setValue("2")}>
          Restaurar exemplo
        </button>{" "}
        <button className="btn" disabled>
          Indisponível
        </button>
        <p className="input-note">
          Exemplos de estados, sem executar cálculos.
        </p>
        <div className="warning">
          O diâmetro interno deve ser maior que zero.
        </div>
        <div className="notice">Cenário salvo neste navegador.</div>
      </section>
      <section className="panel">
        <h2>Representação física</h2>
        <TechnicalDiagram length={80} diameter={50} q={2} loss={2.191} />
      </section>
      <section className="panel">
        <h2>Tabela técnica</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Grandeza</th>
                <th>Valor</th>
                <th>Unidade</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Diâmetro</td>
                <td>50,000</td>
                <td>mm</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
