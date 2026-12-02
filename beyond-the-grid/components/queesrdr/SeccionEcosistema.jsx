"use client";

// Módulo 05 · Ecosistema de integración (slides 29–31 del deck legacy):
// sistemas conectados (IN/OUT/bidireccional) y la caída de una operación
// (Front → RDR, Front → Back y Back → RDR sobre un mismo diagrama).

import { useState } from "react";
import { PALETTE } from "@/lib/palette";
import { rgba, solido } from "@/lib/ui";
import { useAccentMap, useTheme } from "@/lib/theme";
import { Reveal, Slide, SlideModulo, BlockHeader, Glass } from "./ui";

const C = PALETTE.aqua;

const DIR = {
  in: { label: "→ IN", color: PALETTE.lime, legend: "Entrada (IN)" },
  out: { label: "← OUT", color: PALETTE.serene, legend: "Salida (OUT)" },
  bio: { label: "↔ IN / OUT", color: PALETTE.canary, legend: "Bidireccional" },
};

const SISTEMAS = [
  { n: "Bloomberg", dir: "in", d: "Instrumentos, ratings. Feed diario SFTP (DLML). Principal fuente de datos de mercado." },
  { n: "Refinitiv / LSEG", dir: "in", d: "Ratings y datos de referencia alternativos. SFTP periódico." },
  { n: "Calypso", dir: "bio", d: "Principal back-office. Se les envían instrucciones de liquidación y confirmación." },
  { n: "Murex 3", dir: "bio", d: "Maestro de cestas, pero sobre todo, el principal Front-office." },
  { n: "STAR", dir: "out", d: "Otro front-office que también consume contrapartidas." },
  { n: "MENTOR", dir: "out", d: "Plataforma de gestión de riesgo. Lo principal que reciben es contratos." },
  { n: "ALGORITHMICS", dir: "out", d: "Motor de cálculo de riesgo de mercado, IRC, etc. Reciben contrapartidas." },
  { n: "DUCO", dir: "out", d: "Plataforma de reconciliación. Recibe datos de referencia para comparación con sistemas externos." },
  { n: "SOLAR", dir: "out", d: "Plataforma analytics y datalake corporativo. Requiere LEI + Murex ID + Branch 0182/1145." },
  { n: "ALERT MIRROR", dir: "bio", d: "Comunicación para descarga de información de fondos, gestoras e instrucciones de liquidación por el circuito de CTM." },
  { n: "DEAL MANAGER", dir: "out", d: <>Trade Matching para renta variable y bonos. RDR almacena el <em>DTCCID</em> de la contraparte en la SCIS para facilitar el routing.</> },
  { n: "Salesforce", dir: "out", d: "CRM y gestión comercial. Recibe datos de contrapartidas vía DATIO con latencia D+2." },
];

// Caída de una operación (slide 31): tres relaciones sobre un mismo diagrama.
// Los números de las flechas son el orden en el tiempo; cada relación se puede
// resaltar sola. Front = Murex, Back = Calypso, el ESB en medio y RDR arriba.
const FLUJOS = [
  {
    id: "front-rdr", nombre: "Front → RDR", color: PALETTE.lime, pasos: [2],
    titulo: "Traducción de entrada",
    d: <>Por cada <strong className="text-sand">ID de Murex</strong> (contrapartida, divisa, índice, portfolio, producto), el ESB pide a RDR su <strong className="text-sand">ID canónico</strong>.</>,
  },
  {
    id: "front-back", nombre: "Front → Back", color: PALETTE.serene, pasos: [1, 4],
    titulo: "La operación",
    d: <>Murex contrata y manda la operación al ESB, que la entrega en Calypso <strong className="text-sand">con los IDs de Calypso</strong>.</>,
  },
  {
    id: "back-rdr", nombre: "Back → RDR", color: PALETTE.canary, pasos: [3, 5],
    titulo: "Traducción de salida",
    d: <>Por cada canónico, el ESB pide a RDR el <strong className="text-sand">ID de Calypso</strong>. Calypso ya tiene de RDR las <strong className="text-sand">SDIs, SCIs y Legal Agreements</strong> para liquidar y confirmar.</>,
  },
];
const FLUJO_DE = Object.fromEntries(FLUJOS.flatMap((f) => f.pasos.map((n) => [n, f])));

function Nodo({ x, y, w = 200, h = 84, rol, nombre, color, core }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="16" fill={rgba(color, core ? 0.16 : 0.08)} stroke={rgba(color, core ? 0.85 : 0.45)} strokeWidth={core ? 2 : 1.5} />
      <text x={x + w / 2} y={y + 32} textAnchor="middle" className="fill-current text-sand/60" style={{ fontSize: 12, letterSpacing: "0.14em", fontWeight: 700 }}>{rol}</text>
      <text x={x + w / 2} y={y + 60} textAnchor="middle" className="fill-current text-sand" style={{ fontSize: 24, fontWeight: 700, fontFamily: "var(--font-display, serif)" }}>{nombre}</text>
    </g>
  );
}

function Flecha({ n, d, activo, etiqueta, ex, ey, ancla = "middle", doble }) {
  const f = FLUJO_DE[n];
  const m = "url(#punta-" + f.id + ")";
  // Número sobre el círculo: Electric sobre el acento (oscuro); en claro el círculo ya es azul y va en Sand.
  const claro = useTheme().theme === "light";
  const on = activo === "todo" || activo === f.id;
  return (
    <g className={f.id === "front-rdr" ? "text-lime" : f.id === "back-rdr" ? "text-canary" : "text-serene"} style={{ opacity: on ? 1 : 0.16, transition: "opacity .25s" }}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray={n === 5 ? "7 6" : undefined}
        markerEnd={m} markerStart={doble ? m : undefined} />
      <circle cx={ex} cy={ey} r="14" fill="currentColor" />
      <text x={ex} y={ey + 4.5} textAnchor="middle" style={{ fontSize: 14, fontWeight: 700 }} fill={claro ? "#F7F8F8" : "#001391"}>{n}</text>
      {etiqueta && (
        <text x={ex + (ancla === "end" ? -20 : ancla === "start" ? 20 : 0)} y={ancla === "middle" ? ey - 22 : ey + 4.5} textAnchor={ancla}
          className="fill-current" style={{ fontSize: 16, fontWeight: 700 }}>{etiqueta}</text>
      )}
    </g>
  );
}

function FlujoCaida() {
  const [activo, setActivo] = useState("todo");
  const mapAccent = useAccentMap();
  const sel = FLUJOS.find((f) => f.id === activo);
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Resaltar una relación">
        {[{ id: "todo", nombre: "Todo el flujo", color: PALETTE.aqua }, ...FLUJOS].map((f) => {
          const on = activo === f.id;
          return (
            <button key={f.id} type="button" aria-pressed={on} onClick={() => setActivo(f.id)}
              className="rounded-full border px-4 py-1.5 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene"
              style={on ? { background: f.color, borderColor: f.color, color: "#001391" } : { borderColor: rgba(f.color, 0.55), color: mapAccent(f.color) }}>
              {f.nombre}
            </button>
          );
        })}
      </div>

      <svg viewBox="0 0 960 330" className="mx-auto mt-3 block w-full max-w-[780px]" role="img"
        aria-label="Murex manda la operación al ESB; el ESB traduce con RDR los IDs de Murex a canónicos y los canónicos a IDs de Calypso, y la entrega en Calypso, que ya tiene de RDR contrapartidas, SDIs, SCIs y Legal Agreements.">
        <defs>
          {/* Una punta por relación, de su color (context-stroke no lo pinta Chrome). */}
          {FLUJOS.map((f) => (
            <marker key={f.id} id={"punta-" + f.id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill={mapAccent(f.color)} />
            </marker>
          ))}
        </defs>
        {/* Flechas debajo de las cajas */}
        <Flecha n={1} activo={activo} d="M222 268 H376" ex={299} ey={268} etiqueta="sale la operación" />
        <Flecha n={2} activo={activo} doble d="M430 120 V230" ex={430} ey={175} etiqueta="ID Murex → canónico" ancla="end" />
        <Flecha n={3} activo={activo} doble d="M530 120 V230" ex={530} ey={175} etiqueta="canónico → ID Calypso" ancla="start" />
        <Flecha n={4} activo={activo} d="M582 268 H736" ex={659} ey={268} etiqueta="llega con IDs de Calypso" />
        <Flecha n={5} activo={activo} d="M582 62 C 760 62, 840 120, 840 222" ex={760} ey={78} etiqueta="publica SDIs · SCIs · LA" ancla="start" />
        <Nodo x={380} y={30} nombre="RDR" rol="REFERENCE DATA" color={PALETTE.aqua} core />
        <Nodo x={20} y={226} nombre="Murex" rol="FRONT" color={PALETTE.serene} />
        <Nodo x={380} y={226} nombre="ESB" rol="BUS" color={PALETTE.serene} />
        <Nodo x={740} y={226} nombre="Calypso" rol="BACK" color={PALETTE.lime} />
      </svg>

      <div className="mt-3 grid gap-3 md:grid-cols-3" aria-live="polite">
        {(sel ? [sel] : FLUJOS).map((f) => (
          <div key={f.id} className={`rounded-2xl border border-white/10 bg-white/[0.045] px-4 py-3 backdrop-blur-sm ${sel ? "md:col-span-3" : ""}`} style={{ borderTop: `3px solid ${f.color}` }}>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: mapAccent(f.color) }}>{f.nombre} · {f.pasos.length > 1 ? "pasos " + f.pasos.join(" y ") : "paso " + f.pasos[0]}</p>
            <p className="mt-1 font-display text-base font-bold text-sand">{f.titulo}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-sand/70">{f.d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SeccionEcosistema() {
  const mapAccent = useAccentMap(); // leyenda/dirección como TEXTO legible en claro; puntos-swatch con hex original
  return (
    <>
      <SlideModulo id="ecosistema"
        n="05"
        color={C}
        title="Ecosistema de integración"
        desc="Más de 20 sistemas conectados: proveedores de datos externos, sistemas de trading y plataformas de distribución."
      />

      {/* ── Sistemas conectados (slide 30) ──────────────────────── */}
      <Slide id="ecosistema-1">
        <BlockHeader color={C} kicker="Integraciones" title="Sistemas conectados" />

        <Reveal className="mt-6 flex flex-wrap gap-x-5 gap-y-1.5">
          {Object.values(DIR).map((d) => (
            <span key={d.legend} className="flex items-center gap-2 text-xs" style={{ color: mapAccent(d.color) }}>
              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: solido(d.color) }} />
              {d.legend}
            </span>
          ))}
        </Reveal>

        <Reveal className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SISTEMAS.map((s) => {
            const dir = DIR[s.dir];
            return (
              <div key={s.n} className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 backdrop-blur-sm" style={{ borderTop: `3px solid ${dir.color}` }}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-display text-base font-bold text-sand">{s.n}</p>
                  <p className="shrink-0 text-[11px] font-bold uppercase tracking-wide" style={{ color: mapAccent(dir.color) }}>{dir.label}</p>
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-sand/65">{s.d}</p>
              </div>
            );
          })}
        </Reveal>

      </Slide>

      {/* ── Flujo Murex → Calypso (slide 31) ────────────────────── */}
      <Slide id="ecosistema-2">
        <BlockHeader color={C} kicker="Ejemplo real · Servicio Petición/Respuesta" title="Caída de una operación" />
        <Reveal className="mt-6">
          <Glass accent={C} className="p-4 sm:p-6">
            <FlujoCaida />
          </Glass>
        </Reveal>
      </Slide>
    </>
  );
}
