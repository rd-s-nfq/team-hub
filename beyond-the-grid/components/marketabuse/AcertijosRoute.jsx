"use client";

import { useState } from "react";
import { PALETTE } from "@/lib/palette";
import { activo, rgba } from "@/lib/ui";
import { ACERTIJOS } from "./acertijos";

/* Market Abuse · Acertijos con solución (spec: specs/market-abuse/acertijos).
   Cada tarjeta oculta su solución hasta pulsar «Ver solución»; arriba, un
   botón para mostrarlas u ocultarlas todas. Acento de Market Abuse: Lime. */
const LIME = PALETTE.lime;
const n2 = (n) => String(n).padStart(2, "0");

function Acertijo({ a, n, abierta, alternar }) {
  const id = `solucion-${n}`;
  return (
    <li
      className={`flex flex-col gap-3 rounded-2xl border p-5 transition-colors ${abierta ? "bg-lime/10" : "bg-white/[0.04]"}`}
      style={{ borderColor: abierta ? rgba(LIME, 0.55) : "rgb(var(--c-sand) / 0.12)" }}
    >
      <div className="flex items-baseline gap-3">
        <span className="font-display text-[15px] font-bold text-lime">{n2(n + 1)}</span>
        <h3 className="font-display text-[19px] font-semibold leading-snug text-sand">{a.titulo}</h3>
      </div>
      <p className="text-pretty text-[15px] leading-relaxed text-sand/85">{a.enunciado}</p>
      <div className="mt-auto pt-1">
        {abierta && (
          <div id={id} className="rdr-rise mb-3 rounded-xl border p-4" style={{ borderColor: rgba(LIME, 0.35), background: rgba(LIME, 0.08) }}>
            <p className="text-[15px] font-bold text-sand">{a.solucion}</p>
            <p className="mt-1.5 text-pretty text-[13px] leading-relaxed text-sand/70">{a.explicacion}</p>
          </div>
        )}
        <button
          type="button"
          onClick={alternar}
          aria-expanded={abierta}
          aria-controls={id}
          className="rounded-full border px-4 py-2 text-[13px] font-bold text-lime transition-colors hover:bg-lime/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene focus-visible:ring-offset-2 focus-visible:ring-offset-midnight"
          style={{ borderColor: rgba(LIME, 0.55) }}
        >
          {abierta ? "Ocultar solución" : "Ver solución"}
        </button>
      </div>
    </li>
  );
}

export default function AcertijosRoute() {
  const [abiertas, setAbiertas] = useState(() => new Set());
  const todas = abiertas.size === ACERTIJOS.length;
  const alternar = (n) =>
    setAbiertas((s) => {
      const t = new Set(s);
      t.has(n) ? t.delete(n) : t.add(n);
      return t;
    });

  return (
    <main className="relative min-h-dvh w-full">
      <div className="mx-auto w-full max-w-6xl px-4 pb-24 pt-cabecera sm:px-6">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4 pt-4 sm:pt-2">
          <div>
            <p className="text-[13px] font-bold uppercase tracking-[0.05em] text-lime">Market Abuse</p>
            <h1 className="mt-2 font-display text-4xl font-bold leading-none tracking-tight text-sand sm:text-5xl">Acertijos</h1>
            <p className="mt-3 max-w-2xl text-pretty text-sm text-sand/65">
              Diez clásicos de lógica para desconectar un rato. Piénsalo antes de mirar la solución.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAbiertas(todas ? new Set() : new Set(ACERTIJOS.map((_, n) => n)))}
            className="rounded-full border px-5 py-2.5 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene focus-visible:ring-offset-2 focus-visible:ring-offset-midnight"
            style={activo(LIME)}
          >
            {todas ? "Ocultar todas" : "Mostrar todas las soluciones"}
          </button>
        </header>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {ACERTIJOS.map((a, n) => (
            <Acertijo key={a.titulo} a={a} n={n} abierta={abiertas.has(n)} alternar={() => alternar(n)} />
          ))}
        </ul>
      </div>
    </main>
  );
}
