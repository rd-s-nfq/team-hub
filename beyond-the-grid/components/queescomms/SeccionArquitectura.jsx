"use client";

// Módulo 02 · Arquitectura y stack: cuatro familias funcionales en pipeline,
// y las cuatro capas tecnológicas sobre BBVA NOVA.

import { PALETTE } from "@/lib/palette";
import { useAccentMap } from "@/lib/theme";
import { Reveal, Slide, SlideModulo, BlockHeader, Glass, KeyIdea } from "./ui";

const C = PALETTE.lime;

const FAMILIAS = [
  { t: "Ingesta", color: PALETTE.serene, d: "Un proceso por canal: Google, ASC, Recordia, Movius. Un fallo en uno no bloquea a los demás." },
  { t: "Gobierno", color: PALETTE.purple, d: "Define quién está bajo vigilancia y activa o desactiva la captura en los sistemas externos." },
  { t: "Entrega", color: PALETTE.mandarin, d: "Embudo único de salida: empaqueta todo lo capturado y lo entrega a la plataforma de vigilancia." },
  { t: "Exposición", color: PALETTE.aqua, d: "La ventana hacia las personas: Compliance y Soporte consultan el estado del pipeline." },
];

const CAPAS = [
  { t: "Exposición", d: "UI y contrato de integración hacia el exterior." },
  { t: "Procesamiento", d: "Toda la lógica de negocio del pipeline." },
  { t: "Persistencia", d: "Fuente única de verdad del dominio." },
  { t: "Plataforma base", d: "Despliegue, orquestación y scheduling." },
];

export default function SeccionArquitectura() {
  const mapAccent = useAccentMap();
  return (
    <>
      <SlideModulo id="arquitectura"
        n="02"
        color={C}
        title="Arquitectura y stack"
        desc="Decenas de procesos agrupados en cuatro familias funcionales que forman un pipeline lineal, sobre un stack de cuatro capas."
      />

      {/* ── Cuatro familias, un pipeline ─────────────────────────── */}
      <Slide id="arquitectura-1">
        <BlockHeader color={C} kicker="Macro arquitectura" title="Cuatro familias, un pipeline">
          Ingesta → Gobierno → Entrega → Exposición.
        </BlockHeader>
        <Reveal className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FAMILIAS.map((f) => (
            <div key={f.t} className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 backdrop-blur-sm" style={{ borderTop: `3px solid ${f.color}` }}>
              <p className="font-display text-lg font-bold" style={{ color: mapAccent(f.color) }}>{f.t}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-sand/70">{f.d}</p>
            </div>
          ))}
        </Reveal>
      </Slide>

      {/* ── Stack sobre BBVA NOVA ────────────────────────────────── */}
      <Slide id="arquitectura-2">
        <BlockHeader color={C} kicker="Stack tecnológico" title="Cuatro capas sobre BBVA NOVA" />
        <Reveal className="mt-8 grid gap-3 md:grid-cols-4">
          {CAPAS.map((c) => (
            <Glass key={c.t} accent={C}>
              <p className="font-display text-base font-bold text-sand">{c.t}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-sand/70">{c.d}</p>
            </Glass>
          ))}
        </Reveal>
        <Reveal className="mt-6">
          <KeyIdea color={C}>
            Cada proceso transaccional va emparejado 1:1 con un pequeño disparador externo (cron). Así se puede cambiar la cadencia,
            desplegar por separado, o relanzar manualmente — sin tocar la lógica de negocio.
          </KeyIdea>
        </Reveal>
      </Slide>
    </>
  );
}
