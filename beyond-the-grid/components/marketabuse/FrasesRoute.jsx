"use client";

import { useState } from "react";
import { PALETTE } from "@/lib/palette";
import { activo, rgba } from "@/lib/ui";
import { IconRefresh } from "@/components/icons";
import { FRASES } from "./frases";

/* Market Abuse · Frases para la entrega (spec: specs/market-abuse/frases-entrega).
   Frase destacada con «Otra frase» (nunca repite la actual) y, debajo, todas.
   Acento de Market Abuse: Lime (lib/equipos.js). */
const LIME = PALETTE.lime;

/** Índice al azar distinto del actual. */
function otra(actual) {
  const n = Math.floor(Math.random() * (FRASES.length - 1));
  return n >= actual ? n + 1 : n;
}

function Cita({ frase, grande }) {
  return (
    <figure className="flex h-full flex-col gap-3">
      <blockquote
        className={
          grande
            ? "text-balance font-display text-[clamp(26px,3.6vw,44px)] font-bold leading-[1.15] tracking-[-0.015em] text-sand"
            : "text-pretty font-display text-[19px] font-semibold leading-snug text-sand"
        }
      >
        <p>
          <span aria-hidden className="text-lime">«</span>
          {frase.texto}
          <span aria-hidden className="text-lime">»</span>
        </p>
      </blockquote>
      <figcaption className={`mt-auto ${grande ? "text-[15px]" : "text-[13px]"}`}>
        <span className="font-bold text-lime">{frase.autor}</span>
        <cite className="block not-italic text-sand/65">{frase.fuente}</cite>
      </figcaption>
    </figure>
  );
}

export default function FrasesRoute() {
  const [i, setI] = useState(0);
  const frase = FRASES[i];

  return (
    <main className="relative min-h-dvh w-full">
      <div className="mx-auto w-full max-w-6xl px-4 pb-24 pt-cabecera sm:px-6">
        <header className="mb-6 pt-4 sm:pt-2">
          <p className="text-[13px] font-bold uppercase tracking-[0.05em] text-lime">Market Abuse</p>
          <h1 className="mt-2 font-display text-4xl font-bold leading-none tracking-tight text-sand sm:text-5xl">Frases para la entrega</h1>
          <p className="mt-3 max-w-2xl text-pretty text-sm text-sand/65">
            Para cerrar el proyecto con buen ánimo: frases célebres, cada una con su autor y su fuente.
          </p>
        </header>

        <section
          aria-label="Frase destacada"
          className="relative overflow-hidden rounded-2xl border p-6 sm:p-10"
          style={{ borderColor: rgba(LIME, 0.45), background: rgba(LIME, 0.08) }}
        >
          <span aria-hidden className="absolute inset-y-0 left-0 w-1.5" style={{ background: rgba(LIME, 0.9) }} />
          <div aria-live="polite" key={i} className="rdr-rise">
            <Cita frase={frase} grande />
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setI(otra(i))}
              className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold transition-transform hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene focus-visible:ring-offset-2 focus-visible:ring-offset-midnight motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              style={activo(LIME)}
            >
              <IconRefresh size={16} /> Otra frase
            </button>
            <span className="text-[13px] text-sand/55">{i + 1} de {FRASES.length}</span>
          </div>
        </section>

        <section aria-labelledby="todas" className="mt-12">
          <h2 id="todas" className="mb-4 font-display text-2xl font-bold text-sand">Todas las frases</h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FRASES.map((f, n) => (
              <li
                key={f.autor + n}
                className={`rounded-2xl border p-5 transition-colors ${n === i ? "bg-lime/10" : "bg-white/[0.04]"}`}
                style={{ borderColor: n === i ? rgba(LIME, 0.55) : "rgb(var(--c-sand) / 0.12)" }}
              >
                <Cita frase={f} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
