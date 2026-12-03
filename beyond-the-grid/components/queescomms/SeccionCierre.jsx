"use client";

// Cierre: Comms Surveillance en cifras + coda con enlaces de continuación.

import { Link } from "next-view-transitions";
import { PALETTE } from "@/lib/palette";
import { Reveal, Slide, BlockHeader, Stat } from "./ui";
import { IconArrowRight } from "./icons";

const KPIS = [
  { value: "35", label: "Módulos", sub: "en 4 familias funcionales", color: PALETTE.serene },
  { value: "19", label: "Procesos catalogados", sub: "documentados uno a uno", color: PALETTE.lime },
  { value: "6+", label: "Canales de entrada", sub: "cada uno con su propio formato", color: PALETTE.purple },
  { value: "9", label: "CSVs diarios", sub: "de respuesta de la plataforma de vigilancia", color: PALETTE.mandarin },
  { value: "4", label: "Capas tecnológicas", sub: "exposición · proceso · datos · plataforma", color: PALETTE.aqua },
  { value: "4", label: "Tablas del ciclo E2E", sub: "origen → puente → logística → resultado", color: PALETTE.canary },
  { value: "3", label: "Pilares de arquitectura", sub: "descentralizada · centralizada · trazable", color: PALETTE.serene },
];

export default function SeccionCierre() {
  return (
    <>
      {/* ── Comms Surveillance en cifras ─────────────────────────── */}
      <Slide id="cifras">
        <BlockHeader color={PALETTE.serene} kicker="La escala del sistema" title="Comms Surveillance en cifras" />
        <Reveal className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {KPIS.map((k) => (
            <Stat key={k.label} {...k} />
          ))}
        </Reveal>
      </Slide>

      {/* ── Coda ──────────────────────────────────────────────────── */}
      <Slide id="cierre">
        <Reveal className="pb-4 text-center">
          <p className="font-sans text-xs font-bold uppercase tracking-[0.4em] text-serene/80">BBVA × NFQ</p>
          <h2 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-sand sm:text-4xl">
            Esto es Comms Surveillance.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-pretty text-sm text-sand/65">
            El punto de partida. Cuando toques tu primer identificador real, vuelve al catálogo de procesos del equipo y síguelo de
            principio a fin: es la forma más rápida de que esto deje de ser teoría.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/welcome-packs"
              className="group inline-flex items-center gap-2 rounded-full border border-serene/40 bg-serene/15 px-5 py-2.5 text-sm font-bold text-serene backdrop-blur-md transition hover:border-serene/70 hover:bg-serene/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene"
            >
              Volver a Welcome Packs
              <IconArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-bold text-sand/80 backdrop-blur-md transition hover:border-white/30 hover:text-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene"
            >
              Volver al inicio
            </Link>
          </div>
        </Reveal>
      </Slide>
    </>
  );
}
