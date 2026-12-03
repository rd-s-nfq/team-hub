"use client";

// Página "¿Qué es Comms Surveillance?" — presentación en deck horizontal, con
// el mismo modelo de navegación que /que-es-rdr: flechas, teclado (← →),
// rueda del ratón, deslizamiento táctil y puntos de navegación.
//
// Orden narrativo (más ligero que el deck HTML completo del equipo, que
// desarrolla cada módulo con mucho más detalle):
//   Portada → 00 Por qué existe → 01 El puente de confianza →
//   02 Arquitectura y stack → 03 Canales de ingesta → 04 Gobierno y entrega →
//   05 Datos y principios → Comms Surveillance en cifras → cierre.
//
// Cada sección aporta sus diapositivas (<Slide>); el deck las descubre solo.

import { PALETTE } from "@/lib/palette";
import { useAccentMap } from "@/lib/theme";
import { useLowPower } from "@/hooks/useLowPower";
import Deck, { useDeck } from "./Deck";
import { Slide } from "./ui";
import SeccionContexto from "./SeccionContexto";
import SeccionOverview from "./SeccionOverview";
import SeccionArquitectura from "./SeccionArquitectura";
import SeccionCanales from "./SeccionCanales";
import SeccionGobierno from "./SeccionGobierno";
import SeccionOperacion from "./SeccionOperacion";
import SeccionCierre from "./SeccionCierre";

// Índice de módulos de la portada: cada entrada salta a su diapositiva.
const MODULOS = [
  { n: "00", id: "contexto", t: "Por qué existe", color: PALETTE.serene },
  { n: "01", id: "overview", t: "El puente de confianza", color: PALETTE.canary },
  { n: "02", id: "arquitectura", t: "Arquitectura y stack", color: PALETTE.lime },
  { n: "03", id: "canales", t: "Canales de ingesta", color: PALETTE.purple },
  { n: "04", id: "gobierno", t: "Gobierno y entrega", color: PALETTE.mandarin },
  { n: "05", id: "operacion", t: "Datos y principios", color: PALETTE.aqua },
  { n: "★", id: "cifras", t: "Comms Surveillance en cifras", color: PALETTE.serene },
];

function AmbientBackground({ lite }) {
  if (lite) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-[-3%] -z-10 overflow-hidden">
      <span className="rdr-blob left-[-10%] top-[4%] h-80 w-80 opacity-40" style={{ background: PALETTE.royal }} />
      <span className="rdr-blob right-[-6%] top-[28%] h-72 w-72 opacity-30" style={{ background: PALETTE.canary, animationDelay: "-4s" }} />
      <span className="rdr-blob bottom-[-14%] left-[10%] h-96 w-96 opacity-30" style={{ background: PALETTE.purple, animationDelay: "-9s" }} />
    </div>
  );
}

/* Portada: titular, entradilla e índice de módulos (cada uno salta a su
   diapositiva separadora). */
function Portada() {
  const mapAccent = useAccentMap(); // número de módulo legible en claro; el borde-tinte conserva el hex original
  const { goToId } = useDeck();
  return (
    <Slide id="portada" wide>
      <div className="rdr-anim">
        <p className="font-sans text-xs font-bold uppercase tracking-[0.4em] text-serene/80">
          Comms Surveillance · BBVA CIB
        </p>
        <span aria-hidden className="mt-5 block h-px w-12 bg-serene/50" />
        <h1 className="mt-5 font-display text-5xl font-bold leading-[0.95] tracking-tight text-sand sm:text-7xl md:text-8xl">
          ¿Qué es
          <br />
          Comms Surveillance?
        </h1>
        <p className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-sand/75 sm:text-lg">
          El motor logístico de ingesta, empaquetado y entrega de comunicaciones corporativas: captura voz, email y chat, y los
          entrega de forma íntegra y trazada a la plataforma de vigilancia.
        </p>
      </div>

      <nav className="rdr-anim mt-8 sm:mt-10" style={{ "--rdr-d": "120ms" }} aria-label="Módulos de la presentación">
        <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {MODULOS.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => goToId(m.id)}
                className="group flex h-full w-full items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.045] px-3 py-2.5 text-left backdrop-blur-sm transition hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene sm:gap-3 sm:px-4 sm:py-3"
                style={{ borderLeft: `3px solid ${m.color}` }}
              >
                <span className="font-display text-xs font-bold tabular-nums" style={{ color: mapAccent(m.color) }}>{m.n}</span>
                <span className="flex-1 text-[13px] font-semibold leading-snug text-sand/85 transition group-hover:text-sand sm:text-sm">{m.t}</span>
                <span aria-hidden className="text-sand/35 transition-transform group-hover:translate-x-0.5 group-hover:text-sand/70">→</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <p className="rdr-anim mt-8 hidden items-center gap-2 text-xs text-sand/45 sm:flex" style={{ "--rdr-d": "200ms" }}>
        <span aria-hidden className="rounded border border-white/15 px-1.5 py-0.5 font-bold">←</span>
        <span aria-hidden className="rounded border border-white/15 px-1.5 py-0.5 font-bold">→</span>
        Avanza con las flechas del teclado, deslizando o con los botones de abajo
      </p>
    </Slide>
  );
}

export default function QueEsCommsRoute() {
  const lite = useLowPower();

  return (
    <main className="relative h-dvh overflow-hidden">
      <AmbientBackground lite={lite} />

      <Deck>
        <Portada />
        <SeccionContexto />
        <SeccionOverview />
        <SeccionArquitectura />
        <SeccionCanales />
        <SeccionGobierno />
        <SeccionOperacion />
        <SeccionCierre />
      </Deck>
    </main>
  );
}
