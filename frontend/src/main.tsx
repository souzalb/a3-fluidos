import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Droplets,
  Sun,
  Moon,
  PanelLeftClose,
  Waves,
  Network,
  Gauge,
  BookOpen,
  FlaskConical,
  Download,
  RotateCcw,
  Plus,
  Trash2,
  Check,
  Menu,
  Activity,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceDot,
  AreaChart,
  Area,
} from "recharts";
import { useCalculation } from "./lib/useCalculation";
import { water } from "./lib/calculations";
import type {
  Pipe,
  PipeResult,
  PumpResult,
  NetworkResult,
} from "./lib/calculations";
import { calculators } from "./calculators";
import "./design-system/workspace.css";
import { CommandPalette } from "./design-system/CommandPalette";
import { FormulaBlock, equations } from "./design-system/FormulaBlock";
import {
  TechnicalDiagram,
  CaseDiagram,
} from "./design-system/components";

const fmt = (n: number, digits = 3) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: digits }).format(n);
const precise = (n: number) =>
  Math.abs(n) > 0 && Math.abs(n) < 0.001 ? n.toExponential(5) : fmt(n, 6);
const fluidPresets = [
  { id: "water", label: "Água · 20 °C", ...water },
  { id: "oil", label: "Óleo · exemplo didático", rho: 850, mu: 0.05 },
];
const materialPresets = [
  { value: 0.0000015, label: "PVC · 0,0015 mm" },
  { value: 0.000045, label: "Aço comercial · 0,045 mm" },
  { value: 0.00015, label: "Aço galvanizado · 0,15 mm" },
  { value: 0.00026, label: "Ferro fundido · 0,26 mm" },
];
// Ignore only floating-point noise from the displayed unit conversions.
const matchesReference = (value: number, reference: number) =>
  Math.abs(value - reference) <= Math.abs(reference) * 1e-10;
const defaultPipe: Pipe = {
  diameter: 0.05,
  length: 80,
  roughness: 0.000045,
  k: 3.5,
};
type State = {
  pipe: Pipe;
  q: number;
  rho: number;
  mu: number;
  staticHead: number;
  a: number;
  b: number;
  eta: number;
  pipes: Pipe[];
  mode: "series" | "parallel";
  count: number;
  pumpMode: "series" | "parallel";
};
const defaults: State = {
  pipe: defaultPipe,
  q: 0.002,
  rho: 998.2,
  mu: 0.001002,
  staticHead: 15,
  a: 40,
  b: 200000,
  eta: 0.75,
  pipes: [
    { ...defaultPipe, length: 60 },
    { ...defaultPipe, diameter: 0.04, length: 90 },
  ],
  mode: "parallel",
  count: 1,
  pumpMode: "series",
};
function initial(): State {
  try {
    const s = JSON.parse(localStorage.getItem("a3-fluidos-v1") || "null");
    if (
      s &&
      typeof s.q === "number" &&
      s.pipe &&
      Array.isArray(s.pipes) &&
      s.pipes.length
    )
      return { ...defaults, ...s };
  } catch {
    /* dados locais indisponíveis */
  }
  return structuredClone(defaults);
}
function Field({
  label,
  value,
  onChange,
  unit,
  min,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  unit?: string;
  min?: number;
}) {
  return (
    <label className="field">
      <span>
        {label}
        {unit && <small> · {unit}</small>}
      </span>
      <div>
        <input
          aria-invalid={
            !Number.isFinite(value) || (min !== undefined && value < min)
          }
          type="number"
          inputMode="decimal"
          step="any"
          min={min}
          value={Number.isFinite(value) ? Number(value.toPrecision(12)) : ""}
          onChange={(e) =>
            onChange(e.target.value === "" ? NaN : Number(e.target.value))
          }
        />
      </div>
    </label>
  );
}
function Metric({
  label,
  value,
  unit,
  accent = false,
}: {
  label: string;
  value: string;
  unit?: string;
  accent?: boolean;
}) {
  return (
    <div className={"metric " + (accent ? "accent" : "")}>
      <span>{label}</span>
      <strong>
        {value} <small>{unit}</small>
      </strong>
    </div>
  );
}
function ErrorBox({ message }: { message: string }) {
  return (
    <div className="warning" role="alert">
      {message}
    </div>
  );
}
function PipeFields({
  pipe,
  onChange,
}: {
  pipe: Pipe;
  onChange: (p: Pipe) => void;
}) {
  const set = (k: keyof Pipe, n: number) => onChange({ ...pipe, [k]: n });
  const material = materialPresets.find((preset) =>
    matchesReference(pipe.roughness, preset.value),
  );
  return (
    <>
      <div className="field-row">
        <Field
          label="Diâmetro interno"
          value={pipe.diameter * 1000}
          onChange={(v) => set("diameter", v / 1000)}
          unit="mm"
        />
        <Field
          label="Comprimento"
          value={pipe.length}
          onChange={(v) => set("length", v)}
          unit="m"
        />
      </div>
      <label className="field">
        <span>Material de referência</span>
        <select
          className="reference-select"
          data-selected={!!material}
          value={material?.value ?? ""}
          onChange={(e) => {
            if (e.target.value) set("roughness", Number(e.target.value));
          }}
        >
          <option value="" disabled>Rugosidade personalizada</option>
          {materialPresets.map((preset) => (
            <option key={preset.value} value={preset.value}>{preset.label}</option>
          ))}
        </select>
      </label>
      <div className="field-row">
        <Field
          label="Rugosidade ε"
          value={pipe.roughness * 1000}
          onChange={(v) => set("roughness", v / 1000)}
          unit="mm"
        />
        <Field
          label="Conexões · soma de K"
          value={pipe.k}
          onChange={(v) => set("k", v)}
          unit="—"
        />
      </div>
    </>
  );
}
function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("a3-modern-theme") || "dark";
    } catch {
      return "dark";
    }
  });
  const [compact, setCompact] = useState(false);
  const [view, setView] = useState("parameters");
  const [stackedWorkspace, setStackedWorkspace] = useState(
    () => window.matchMedia("(max-width: 1000px)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(max-width: 1000px)");
    const sync = () => setStackedWorkspace(query.matches);
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("a3-modern-theme", theme);
    } catch {}
  }, [theme]);
  const [s, setS] = useState<State>(initial),
    [tab, setTab] = useState("pipes"),
    [notice, setNotice] = useState(""),
    [menu, setMenu] = useState(false),
    [resetVersion, setResetVersion] = useState(0);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const update = (patch: Partial<State>) => {
    setS((prev) => ({ ...prev, ...patch }));
    setNotice("");
  };
  const fluid = { rho: s.rho, mu: s.mu };
  const fluidPreset = fluidPresets.find((preset) =>
    matchesReference(s.rho, preset.rho) && matchesReference(s.mu, preset.mu),
  );
  const pipe = useCalculation(
    "pipes",
    { q: s.q, pipe: s.pipe, fluid },
    tab === "pipes",
  );
  const pump = useCalculation(
    "pumps",
    {
      pipe: s.pipe,
      fluid,
      a: s.a,
      b: s.b,
      staticHead: s.staticHead,
      eta: s.eta,
      count: s.count,
      pumpMode: s.pumpMode,
    },
    tab === "pumps",
  );
  const net = useCalculation(
    "networks",
    { q: s.q, pipes: s.pipes, fluid, mode: s.mode },
    tab === "networks",
  );
  const active = tab === "pumps" ? pump : tab === "networks" ? net : pipe;
  const items = [
    { id: "pipes", label: "Tubulações", icon: Waves },
    { id: "pumps", label: "Bombas hidráulicas", icon: Gauge },
    { id: "networks", label: "Redes de distribuição", icon: Network },
    { id: "equations", label: "Calculadoras", icon: BookOpen },
    { id: "cases", label: "Estudos de caso", icon: FlaskConical },
  ];
  const titles: Record<string, string> = {
    pipes: "Análise de tubulações",
    pumps: "Sistemas de bombeamento",
    networks: "Redes de distribuição",
    equations: "Calculadoras de engenharia",
    cases: "Estudos de caso",
  };
  function save() {
    try {
      localStorage.setItem("a3-fluidos-v1", JSON.stringify(s));
      setNotice("Cenário salvo neste navegador.");
    } catch {
      setNotice("Não foi possível salvar no navegador.");
    }
  }
  function download() {
    const r = tab === "pumps" ? pump : tab === "networks" ? net : pipe;
    if (r.loading || !r.result || r.error) {
      setNotice("Aguarde um resultado válido antes de exportar.");
      return;
    }
    const data = {
      titulo: "A3 Fluidos",
      modulo: tab,
      unidades: "SI: m, m³/s, Pa, W, kg/m³, Pa·s",
      entradas: s,
      resultados: r.result,
      hipoteses:
        "Fluido newtoniano incompressível, regime permanente. Transição interpolada. Curva de bomba didática.",
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `a3-fluidos-${tab}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Resultados exportados em JSON.");
  }
  const r = pipe.result;
  return (
    <div className={compact ? "app compact" : "app"}>
      <a className="skip-link" href="#workspace">
        Ir para o conteúdo
      </a>
      {menu && (
        <button
          className="menu-backdrop"
          aria-label="Fechar navegação"
          onClick={() => setMenu(false)}
        />
      )}
      <aside id="main-navigation" className={menu ? "sidebar open" : "sidebar"}>
        <a
          className="brand"
          href="#"
          aria-label="A3 Fluidos — início"
          title="A3 Fluidos"
          onClick={(e) => {
            e.preventDefault();
            setTab("pipes");
          }}
        >
          <span className="logo">
            <Droplets size={24} />
          </span>
          <span>
            A3 <b>Fluidos</b>
            <small>Mecânica dos fluidos</small>
          </span>
        </a>
        <div className="workspace-label">Ferramentas</div>
        <nav>
          {items.map((i) => (
            <button
              title={i.label}
              aria-label={i.label}
              key={i.id}
              className={tab === i.id ? "active" : ""}
              aria-current={tab === i.id ? "page" : undefined}
              onClick={() => {
                setTab(i.id);
                setMenu(false);
                setNotice("");
              }}
            >
              <i.icon size={19} />
              <span>{i.label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <div className="main">
        <header className="topbar">
          <button
            className="mobile-menu"
            aria-label={menu ? "Fechar menu" : "Abrir navegação"}
            aria-expanded={menu}
            aria-controls="main-navigation"
            onClick={() => setMenu(!menu)}
          >
            <Menu />
          </button>
          <span className="topbar-label">Laboratório de hidráulica</span>
          <CommandPalette
            actions={[
              ...items.map((i) => ({
                label: i.label,
                run: () => {
                  setTab(i.id);
                  setMenu(false);
                  setNotice("");
                },
              })),
              { label: "Salvar cenário", run: save },
              {
                label: "Exportar resultados",
                run: download,
                disabled:
                  !["pipes", "pumps", "networks"].includes(tab) ||
                  !!active.error ||
                  !active.result,
              },
              {
                label:
                  theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro",
                run: () => setTheme(theme === "dark" ? "light" : "dark"),
              },
            ]}
          />
          <span className="academic">SI</span>
          <button
            className="collapse-button"
            aria-label={compact ? "Expandir navegação" : "Recolher navegação"}
            onClick={() => setCompact(!compact)}
          >
            <PanelLeftClose size={18} />
          </button>
          <button
            className="theme-button"
            aria-label={
              theme === "light" ? "Ativar tema escuro" : "Ativar tema claro"
            }
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            <span>{theme === "light" ? "Escuro" : "Claro"}</span>
          </button>
        </header>
        <main id="workspace" data-view={view}>
          <div className="page-head">
            <div>
              <h1>{titles[tab]}</h1>
            </div>
            <button
              className="btn secondary"
              aria-label="Restaurar parâmetros"
              title="Restaurar parâmetros"
              onClick={() => {
                setS(structuredClone(defaults));
                setResetVersion((v) => v + 1);
                setNotice("Parâmetros restaurados.");
              }}
            >
              <RotateCcw size={16} /> Restaurar
            </button>
          </div>
          {notice && (
            <div className="notice" role="status">
              <Check size={16} />
              {notice}
            </div>
          )}
          {(tab === "pipes" || tab === "pumps" || tab === "networks") && (
            <div className="toolbar">
              <div className="live">
                <span />{" "}
                {active.loading
                  ? "Calculando…"
                  : active.error
                    ? "Verifique os parâmetros"
                    : "Cálculo atualizado"}
              </div>
              <div>
                <button onClick={save}>Salvar cenário</button>
                <button
                  onClick={download}
                  disabled={active.loading || !!active.error || !active.result}
                >
                  <Download size={15} /> Exportar resultados
                </button>
              </div>
            </div>
          )}
          {["pipes", "pumps", "networks"].includes(tab) && active.loading && (
            <div className="notice" role="status">
              Calculando resultados…
            </div>
          )}

          {(tab === "pipes" || tab === "pumps") && (
            <div className="workspace-switch" aria-label="Área de trabalho">
              <button
                aria-pressed={view === "parameters"}
                onClick={() => setView("parameters")}
              >
                Parâmetros
              </button>
              <button
                aria-pressed={view === "results"}
                onClick={() => setView("results")}
              >
                Modelo e resultados
              </button>
            </div>
          )}
          {(tab === "pipes" || tab === "pumps") && (
            <div className="sim-grid">
              <section className="panel inputs">
                <div className="panel-heading">
                  <h2>Parâmetros de entrada</h2>
                </div>
                <div className="section-label">FLUIDO</div>
                <label className="field">
                  <span>Fluido de referência</span>
                  <select
                    className="reference-select"
                    data-selected={!!fluidPreset}
                    value={fluidPreset?.id ?? ""}
                    onChange={(e) => {
                      const preset = fluidPresets.find((p) => p.id === e.target.value);
                      if (preset) update({ rho: preset.rho, mu: preset.mu });
                    }}
                  >
                    <option value="" disabled>Fluido personalizado</option>
                    {fluidPresets.map((preset) => (
                      <option key={preset.id} value={preset.id}>{preset.label}</option>
                    ))}
                  </select>
                </label>
                <div className="field-row">
                  <Field
                    label="Massa específica ρ"
                    value={s.rho}
                    onChange={(rho) => update({ rho })}
                    unit="kg/m³"
                  />
                  <Field
                    label="Viscosidade μ"
                    value={s.mu}
                    onChange={(mu) => update({ mu })}
                    unit="Pa·s"
                  />
                </div>
                <div className="section-label">TUBULAÇÃO</div>
                <PipeFields
                  pipe={s.pipe}
                  onChange={(pipe) => update({ pipe })}
                />
                {tab === "pipes" ? (
                  <Field
                    label="Vazão volumétrica Q"
                    value={s.q * 1000}
                    onChange={(q) => update({ q: q / 1000 })}
                    unit="L/s"
                  />
                ) : (
                  <>
                    <div className="section-label">BOMBA E INSTALAÇÃO</div>
                    <div className="field-row">
                      <Field
                        label="Altura estática"
                        value={s.staticHead}
                        onChange={(staticHead) => update({ staticHead })}
                        unit="m"
                      />
                      <Field
                        label="Rendimento"
                        value={s.eta * 100}
                        onChange={(eta) => update({ eta: eta / 100 })}
                        unit="%"
                      />
                    </div>
                    <div className="field-row">
                      <Field
                        label="Altura de fechamento a"
                        value={s.a}
                        onChange={(a) => update({ a })}
                        unit="m"
                      />
                      <Field
                        label="Coeficiente b"
                        value={s.b}
                        onChange={(b) => update({ b })}
                        unit="s²/m⁵"
                      />
                    </div>
                    <div className="field-row">
                      <Field
                        label="Bombas idênticas"
                        value={s.count}
                        onChange={(count) => update({ count })}
                      />
                      <label className="field">
                        <span>Associação</span>
                        <select
                          className="reference-select"
                          data-selected="true"
                          value={s.pumpMode}
                          onChange={(e) =>
                            update({
                              pumpMode: e.target.value as "series" | "parallel",
                            })
                          }
                        >
                          <option value="series">Em série</option>
                          <option value="parallel">Em paralelo</option>
                        </select>
                      </label>
                    </div>
                  </>
                )}
                <p className="input-note">
                  Unidades convertidas automaticamente para SI. Rugosidades
                  típicas são editáveis; confirme as condições da tubulação.
                </p>
              </section>
              {(!stackedWorkspace || view === "results") && (
                <div className="results">
                  {tab === "pipes" ? (
                    <>
                      {pipe.error && <ErrorBox message={pipe.error} />}{" "}
                      {r && (
                        <>
                          <div className="metrics">
                            <Metric
                              label="Perda de carga total"
                              value={fmt(r.total)}
                              unit="m"
                              accent
                            />
                            <Metric
                              label="Queda de pressão"
                              value={fmt(r.pressure / 1000)}
                              unit="kPa"
                            />
                            <Metric
                              label="Velocidade média"
                              value={fmt(r.velocity)}
                              unit="m/s"
                            />
                          </div>
                          <section className="panel">
                            <div className="panel-heading">
                              <div>
                                <h2>Perda de carga ao longo do tubo</h2>
                              </div>
                              <span className="pill">{r.regime}</span>
                            </div>
                            <TechnicalDiagram
                              length={s.pipe.length}
                              diameter={s.pipe.diameter * 1000}
                              q={s.q * 1000}
                              loss={Number(r.total.toFixed(3))}
                            />
                            <div className="chart">
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart
                                  data={r.lossCurve}
                                  margin={{
                                    left: 8,
                                    right: 25,
                                    top: 15,
                                    bottom: 20,
                                  }}
                                >
                                  <CartesianGrid
                                    strokeDasharray="3 5"
                                    vertical={false}
                                  />
                                  <XAxis
                                    stroke="var(--secondary)"
                                    tickLine={false}
                                    dataKey="x"
                                    type="number"
                                    tickCount={5}
                                    domain={[0, s.pipe.length]}
                                    tickFormatter={(v) => fmt(v, 1)}
                                    label={{
                                      value: "Comprimento (m)",
                                      position: "bottom",
                                      offset: 0,
                                    }}
                                  />
                                  <YAxis
                                    stroke="var(--secondary)"
                                    tickLine={false}
                                    tickFormatter={(v) => fmt(v, 1)}
                                    label={{
                                      value: "hf (m)",
                                      angle: -90,
                                      position: "insideLeft",
                                    }}
                                  />
                                  <Tooltip
                                    formatter={(v) => [
                                      fmt(Number(v)) + " m",
                                      "Perda distribuída",
                                    ]}
                                    labelFormatter={(v) =>
                                      `${fmt(Number(v))} m de tubulação`
                                    }
                                  />
                                  <Area
                                    type="linear"
                                    dataKey="h"
                                    stroke="var(--chart-b)"
                                    strokeWidth={3}
                                    fill="var(--chart-fill)"
                                    isAnimationActive={false}
                                  />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                            <div className="chart-foot">
                              <span>
                                <i /> Perda distribuída
                              </span>
                              <small>
                                Perdas localizadas contabilizadas separadamente:{" "}
                                {fmt(r.local)} m
                              </small>
                            </div>
                          </section>
                          <section className="panel">
                            <div className="panel-heading">
                              <h2>Memória de cálculo</h2>
                              <span className="subtle">Darcy–Weisbach</span>
                            </div>
                            <div className="detail-grid">
                              {[
                                ["Número de Reynolds", fmt(r.reynolds, 0)],
                                [
                                  "Fator de atrito de Darcy",
                                  fmt(r.friction, 6),
                                ],
                                [
                                  "Perda distribuída",
                                  fmt(r.distributed) + " m",
                                ],
                                ["Perda localizada", fmt(r.local) + " m"],
                                ["Área interna", precise(r.area) + " m²"],
                                [
                                  "Cisalhamento na parede",
                                  fmt(r.shear) + " Pa",
                                ],
                              ].map(([a, b]) => (
                                <div key={a}>
                                  <span>{a}</span>
                                  <strong>{b}</strong>
                                </div>
                              ))}
                            </div>
                            {r.warning && <ErrorBox message={r.warning} />}
                            <div className="formula-strip">
                              hL = f · (L/D) · V²/(2g) + ΣK · V²/(2g)
                            </div>
                          </section>
                          {r.reynolds > 0 && r.reynolds < 2300 && (
                            <section className="panel">
                              <div className="panel-heading">
                                <h2>Perfil laminar de velocidade</h2>
                              </div>
                              <div className="chart small">
                                <ResponsiveContainer width="100%" height="100%">
                                  <LineChart data={r.profile}>
                                    <CartesianGrid strokeDasharray="3 5" />
                                    <XAxis
                                      stroke="var(--secondary)"
                                      tickLine={false}
                                      dataKey="r"
                                      tickFormatter={(v) => fmt(v, 1)}
                                      label={{
                                        value: "Raio (mm)",
                                        position: "insideBottom",
                                        offset: -5,
                                      }}
                                    />
                                    <YAxis
                                      stroke="var(--secondary)"
                                      tickLine={false}
                                    />
                                    <Tooltip />
                                    <Line
                                      dataKey="u"
                                      name="Velocidade (m/s)"
                                      stroke="var(--chart-b)"
                                      dot={false}
                                    />
                                  </LineChart>
                                </ResponsiveContainer>
                              </div>
                            </section>
                          )}
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      {pump.error && <ErrorBox message={pump.error} />}{" "}
                      {pump.result && <PumpResults result={pump.result} />}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
          {tab === "networks" && (
            <>
              <section className="panel network-controls">
                <div className="panel-heading">
                  <h2>Configuração da rede</h2>
                  <div className="segmented">
                    <button
                      className={s.mode === "series" ? "selected" : ""}
                      onClick={() => update({ mode: "series" })}
                    >
                      Série
                    </button>
                    <button
                      className={s.mode === "parallel" ? "selected" : ""}
                      onClick={() => update({ mode: "parallel" })}
                    >
                      Paralelo
                    </button>
                  </div>
                </div>
                <div className="field-row">
                  <Field
                    label="Vazão total"
                    value={s.q * 1000}
                    onChange={(q) => update({ q: q / 1000 })}
                    unit="L/s"
                  />
                  <Field
                    label="Massa específica"
                    value={s.rho}
                    onChange={(rho) => update({ rho })}
                    unit="kg/m³"
                  />
                  <Field
                    label="Viscosidade"
                    value={s.mu}
                    onChange={(mu) => update({ mu })}
                    unit="Pa·s"
                  />
                </div>
                <div className="network-pipes">
                  {s.pipes.map((p, i) => (
                    <div className="branch" key={i}>
                      <div className="panel-heading">
                        <h3>
                          {s.mode === "parallel" ? "Ramal" : "Trecho"}{" "}
                          {String(i + 1).padStart(2, "0")}
                        </h3>
                        <button
                          aria-label={`Excluir trecho ${i + 1}`}
                          disabled={s.pipes.length <= 2}
                          onClick={() =>
                            update({ pipes: s.pipes.filter((_, j) => j !== i) })
                          }
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <PipeFields
                        pipe={p}
                        onChange={(p) =>
                          update({
                            pipes: s.pipes.map((old, j) => (j === i ? p : old)),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
                <button
                  className="btn secondary"
                  disabled={s.pipes.length >= 8}
                  onClick={() =>
                    update({ pipes: [...s.pipes, { ...defaultPipe }] })
                  }
                >
                  <Plus size={16} /> Adicionar{" "}
                  {s.mode === "parallel" ? "ramal" : "trecho"}
                </button>
              </section>
              {net.error && <ErrorBox message={net.error} />}{" "}
              {net.result && (
                <section className="panel network-results">
                  <div className="panel-heading">
                    <h2>Distribuição e balanço</h2>
                    <span className="pill">
                      {s.mode === "parallel"
                        ? "Mesma perda em cada ramal"
                        : "Mesma vazão em cada trecho"}
                    </span>
                  </div>
                  <div className="metrics">
                    <Metric
                      label={
                        s.mode === "parallel"
                          ? "Perda de carga comum"
                          : "Perda total da rede"
                      }
                      value={fmt(
                        net.result.kind === "parallel"
                          ? net.result.head
                          : net.result.total,
                      )}
                      unit="m"
                      accent
                    />
                    <Metric
                      label="Vazão total"
                      value={fmt(s.q * 1000)}
                      unit="L/s"
                    />
                    <Metric
                      label="Resíduo de massa"
                      value={
                        net.result.kind === "parallel"
                          ? net.result.residual.toExponential(2)
                          : "0"
                      }
                      unit="m³/s"
                    />
                  </div>
                  <div
                    className="table-wrap"
                    tabIndex={0}
                    role="region"
                    aria-label="Resultados da rede; deslize horizontalmente para ver todas as colunas"
                  >
                    <table>
                      <thead>
                        <tr>
                          <th>Trecho</th>
                          <th>Vazão (L/s)</th>
                          <th>Velocidade (m/s)</th>
                          <th>Reynolds</th>
                          <th>Regime</th>
                          <th>Perda (m)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {net.result.branches.map((b, i) => {
                          const q = b.q;
                          return (
                            <tr key={i}>
                              <td>{i + 1}</td>
                              <td>{fmt(q * 1000)}</td>
                              <td>{fmt(b.velocity)}</td>
                              <td>{fmt(b.reynolds, 0)}</td>
                              <td>{b.regime}</td>
                              <td>{fmt(b.total)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p className="input-note">
                    Ramais ligam os mesmos dois nós. A transição usa
                    interpolação didática; resultados nesse regime são
                    aproximados. O solver conserva massa e iguala as perdas
                    entre ramais.
                  </p>
                </section>
              )}
            </>
          )}
          {tab === "equations" && <Calculators key={resetVersion} />}
          {tab === "cases" && (
            <div className="cases">
              {[
                {
                  n: "01",
                  title: "Perdas em uma tubulação",
                  desc: "Água em um tubo de 80 m e 50 mm, com vazão de 2 L/s. Investigue Reynolds, atrito e queda de pressão.",
                  module: "pipes",
                  patch: { ...defaults },
                },
                {
                  n: "02",
                  title: "Bomba entre reservatórios",
                  desc: "Desnível de 15 m e tubulação de 100 m. Encontre a interseção das curvas e a potência no eixo.",
                  module: "pumps",
                  patch: { ...defaults, pipe: { ...defaultPipe, length: 100 } },
                },
                {
                  n: "03",
                  title: "Dois caminhos para a água",
                  desc: "Dois ramais com diâmetros e comprimentos diferentes. Verifique a conservação de massa e a perda comum.",
                  module: "networks",
                  patch: { ...defaults },
                },
              ].map((c) => (
                <button
                  className="case panel"
                  key={c.n}
                  onClick={() => {
                    setS(structuredClone(c.patch));
                    setTab(c.module);
                  }}
                >
                  <CaseDiagram module={c.module} />
                  <h2>{c.title}</h2>
                  <p>{c.desc}</p>
                  <span className="case-link">Abrir estudo</span>
                </button>
              ))}
              <div className="panel case-note">
                <h2>Sobre os dados dos estudos</h2>
                <p>
                  Os enunciados do documento deixam alguns parâmetros em aberto.
                  Rugosidade, coeficientes K, propriedades da água, curva da
                  bomba e dimensões dos ramais foram completados com valores
                  didáticos, todos editáveis.
                </p>
                <p>
                  Modelo permanente e incompressível. Não contempla cavitação,
                  transientes, seleção comercial ou redes malhadas. Consulte o
                  README para o mapeamento das 26 funcionalidades.
                </p>
                <a
                  href="https://usepa.github.io/EPANET2.2/3_network_model.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  Referência complementar: modelo de redes do EPANET ↗
                </a>
              </div>
            </div>
          )}
          <footer>
            <span>
              <Activity size={14} /> A3 Fluidos
            </span>
            <span>g = 9,80665 m/s² · Modelo didático</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
function PumpResults({ result: r }: { result: PumpResult }) {
  const data = r.points;
  return (
    <>
      <div className="metrics">
        <Metric
          label="Vazão de operação"
          value={fmt(r.q * 3600)}
          unit="m³/h"
          accent
        />
        <Metric label="Altura manométrica" value={fmt(r.h)} unit="m" />
        <Metric
          label="Potência no eixo"
          value={fmt(r.shaft / 1000)}
          unit="kW"
        />
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Curvas da bomba e do sistema</h2>
          </div>
          <span className="pill">Ponto de operação</span>
        </div>
        <div className="chart pump-chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ left: 12, right: 30, top: 25, bottom: 25 }}
            >
              <CartesianGrid strokeDasharray="3 5" vertical={false} />
              <XAxis
                stroke="var(--secondary)"
                tickLine={false}
                dataKey="q"
                type="number"
                domain={[0, r.maxQ]}
                tickFormatter={(v) => fmt(v, 1)}
                label={{ value: "Vazão (m³/h)", position: "bottom", offset: 0 }}
              />
              <YAxis
                stroke="var(--secondary)"
                tickLine={false}
                tickFormatter={(v) => fmt(v, 1)}
                label={{
                  value: "Altura (m)",
                  angle: -90,
                  position: "insideLeft",
                }}
              />
              <Tooltip
                labelFormatter={(v) => `${fmt(Number(v))} m³/h`}
                formatter={(v) => `${fmt(Number(v))} m`}
              />
              <Line
                type="linear"
                dataKey="bomba"
                name="Bomba"
                stroke="var(--chart-a)"
                strokeWidth={3}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="linear"
                dataKey="sistema"
                name="Sistema"
                strokeDasharray="6 4"
                stroke="var(--chart-b)"
                strokeWidth={3}
                dot={false}
                isAnimationActive={false}
              />
              <ReferenceDot
                x={r.q * 3600}
                y={r.h}
                r={7}
                fill="var(--foreground)"
                stroke="var(--surface)"
                strokeWidth={3}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-foot">
          <span>
            <i style={{ borderColor: "var(--chart-a)" }} /> Bomba
          </span>
          <span>
            <i style={{ borderStyle: "dashed" }} /> Sistema
          </span>
          <span>
            ● Operação: {fmt(r.q * 3600)} m³/h · {fmt(r.h)} m
          </span>
        </div>
      </section>
      <section className="panel">
        <div className="panel-heading">
          <h2>Energia e desempenho</h2>
        </div>
        <div className="detail-grid">
          <div>
            <span>Potência hidráulica</span>
            <strong>{fmt(r.hydraulic / 1000)} kW</strong>
          </div>
          <div>
            <span>Potência no eixo</span>
            <strong>{fmt(r.shaft / 1000)} kW</strong>
          </div>
          <div>
            <span>Vazão em SI</span>
            <strong>{precise(r.q)} m³/s</strong>
          </div>
          <div>
            <span>Resíduo HB − HS</span>
            <strong>{r.residual.toExponential(2)} m</strong>
          </div>
        </div>
        <div className="formula-strip">
          HB(Q) = a − bQ² · HS(Q) = Hest + hL(Q)
        </div>
        <p className="input-note">
          Curva quadrática didática; Q em m³/s no cálculo. Associação restrita a
          bombas idênticas. Reservatórios com pressão atmosférica e velocidades
          superficiais desprezíveis.
        </p>
        {r.warning && <ErrorBox message={r.warning} />}
      </section>
    </>
  );
}
function Calculators() {
  const [index, setIndex] = useState(0),
    [values, setValues] = useState(calculators[0].fields.map((f) => f[2]));
  const c = calculators[index];
  const r = useCalculation("calculators", {
    index,
    values,
  });
  return (
    <div className="calculator-layout">
      <section className="panel calc-list">
        {calculators.map((c, i) => (
          <button
            className={i === index ? "selected" : ""}
            key={c.title}
            onClick={() => {
              setIndex(i);
              setValues(c.fields.map((f) => f[2]));
            }}
          >
            {c.title}
          </button>
        ))}
      </section>
      <section className="panel calculator">
        <div className="panel-heading">
          <h2>{c.title}</h2>
        </div>
        <FormulaBlock tex={equations[index]} />
        <p>{c.note}</p>
        <div className="calculator-fields">
          {c.fields.map((f, i) => (
            <Field
              key={`${index}-${f[0]}`}
              label={f[1]}
              value={values[i]}
              onChange={(v) =>
                setValues(values.map((old, j) => (i === j ? v : old)))
              }
            />
          ))}
        </div>
        {r.loading && (
          <div className="notice" role="status">
            Calculando…
          </div>
        )}
        {r.error && (
          <>
            <ErrorBox message={r.error} />
          </>
        )}{" "}
        {r.result && (
          <div className="calc-results">
            {Object.entries(r.result).map(([key, value]) => (
              <Metric key={key} label={key} value={precise(value)} accent />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
