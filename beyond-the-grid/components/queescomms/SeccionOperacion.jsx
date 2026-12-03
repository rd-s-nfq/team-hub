"use client";

// Módulo 05 · Datos y principios: el ciclo E2E condensado en cuatro tablas
// y los tres pilares que explican casi cualquier decisión de diseño.

import { PALETTE } from "@/lib/palette";
import { useAccentMap } from "@/lib/theme";
import { Reveal, Slide, SlideModulo, BlockHeader, EdgeCard } from "./ui";

const C = PALETTE.aqua;

const CICLO = [
  { t: "Origen", d: "Descarga / ingesta bruta del canal." },
  { t: "Puente", d: "Dato normalizado, ya cruzado contra el perímetro de vigilancia." },
  { t: "Logística", d: "Estado de entrega hacia la plataforma de vigilancia." },
  { t: "Resultado", d: "Alertas de compliance detectadas, si las hay." },
];

const PILARES = [
  { t: "Ingesta descentralizada", color: PALETTE.serene, d: "Un proceso especializado por canal: un fallo en uno no bloquea a los demás." },
  { t: "Entrega centralizada", color: PALETTE.mandarin, d: "Un único embudo de salida garantiza un formato y una retención uniformes." },
  { t: "Trazabilidad absoluta", color: PALETTE.purple, d: "Reconciliación matemática en cada etapa: el ciclo no se cierra al enviar, se cierra al confirmar." },
];

export default function SeccionOperacion() {
  const mapAccent = useAccentMap();
  return (
    <>
      <SlideModulo id="operacion"
        n="05"
        color={C}
        title="Datos y principios"
        desc="El recorrido completo de una comunicación, de principio a fin, y los tres pilares que sostienen la arquitectura."
      />

      {/* ── El ciclo E2E en cuatro pasos ─────────────────────────── */}
      <Slide id="operacion-1">
        <BlockHeader color={C} kicker="Ciclo de vida" title="De principio a fin, en 4 pasos">
          Si sigues un identificador real a través de estos cuatro pasos, tienes la historia legal y técnica completa de cualquier
          comunicación.
        </BlockHeader>
        <Reveal className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CICLO.map((c, i) => (
            <div key={c.t} className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 backdrop-blur-sm" style={{ borderTop: `3px solid ${C}` }}>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: mapAccent(C) }}>Paso {i + 1}</p>
              <p className="mt-1 font-display text-base font-bold text-sand">{c.t}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-sand/70">{c.d}</p>
            </div>
          ))}
        </Reveal>
      </Slide>

      {/* ── Tres pilares ─────────────────────────────────────────── */}
      <Slide id="operacion-2">
        <BlockHeader color={C} kicker="Principios fundacionales" title="Tres pilares" />
        <Reveal className="mt-8 grid gap-3 md:grid-cols-3">
          {PILARES.map((p) => (
            <EdgeCard key={p.t} accent={p.color} title={p.t}>{p.d}</EdgeCard>
          ))}
        </Reveal>
      </Slide>
    </>
  );
}
