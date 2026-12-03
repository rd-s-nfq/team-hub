"use client";

// Módulo 01 · El puente de confianza: seis fuentes heterogéneas de
// comunicación entran, un único flujo confiable sale hacia la plataforma de
// vigilancia. Incluye la slide de mensaje "el ciclo, en una frase".

import { PALETTE } from "@/lib/palette";
import { Reveal, Slide, SlideModulo, SlideMensaje, BlockHeader, Glass, EdgeCard, KeyIdea } from "./ui";

const C = PALETTE.canary;

const FUENTES = [
  { n: "Google Workspace", d: "Email corporativo. Pull vía API." },
  { n: "ASC (voz fija)", d: "Llamadas grabadas en oficinas de CIB. Polling sobre NAS (XML + MP3)." },
  { n: "Recordia", d: "Voz unificada. Polling sobre NAS (ZIP con CSV + MP3)." },
  { n: "Movius", d: "Voz y texto móvil corporativo. Pull / polling (TAR.GZ)." },
  { n: "Symphony", d: "Mensajería instantánea. Reconciliación de conteos." },
  { n: "Perímetro de vigilancia", d: "No es un canal: es el fichero diario que dice a quién vigilar." },
];

const PASOS = [
  { t: "Capturar", d: "Un proceso especializado por canal ingesta el dato en su formato nativo — cada proveedor tiene su propio formato, cadencia y mecanismo." },
  { t: "Empaquetar", d: "El contenido se normaliza y se agrupa en paquetes estructurados por geografía y fuente, listos para analizarse." },
  { t: "Supervisar", d: "El paquete se envía a la plataforma de vigilancia y se reconcilia cada acuse de recibo hasta cerrar el ciclo de vida." },
];

export default function SeccionOverview() {
  return (
    <>
      <SlideModulo id="overview"
        n="01"
        color={C}
        title="El puente de confianza"
        desc="Seis fuentes heterogéneas entran; un único flujo confiable sale hacia la plataforma de vigilancia."
      />

      {/* ── Seis fuentes de entrada ──────────────────────────────── */}
      <Slide id="overview-1">
        <BlockHeader color={C} kicker="Fuentes de entrada" title="Seis canales, cero uniformidad" />
        <Reveal className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FUENTES.map((f) => (
            <EdgeCard key={f.n} accent={C} title={f.n}>{f.d}</EdgeCard>
          ))}
        </Reveal>
      </Slide>

      {/* ── El flujo en tres pasos ───────────────────────────────── */}
      <Slide id="overview-2">
        <BlockHeader color={C} kicker="El flujo" title="Capturar · Empaquetar · Supervisar" />
        <Reveal className="mt-8 grid gap-3 md:grid-cols-3">
          {PASOS.map((p, i) => (
            <Glass key={p.t} accent={C}>
              <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-canary">Paso {i + 1}</p>
              <p className="mt-1 font-display text-lg font-bold text-sand">{p.t}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-sand/70">{p.d}</p>
            </Glass>
          ))}
        </Reveal>
        <Reveal className="mt-6">
          <KeyIdea color={C}>
            La plataforma de vigilancia es a la vez <strong className="text-sand">destino de entrega</strong> (recibe el contenido
            empaquetado) y <strong className="text-sand">origen de las alertas</strong> (devuelve el resultado del análisis). El
            ciclo se cierra, no solo se envía.
          </KeyIdea>
        </Reveal>
      </Slide>

      <SlideMensaje id="overview-mensaje" color={C} eyebrow="El ciclo, en una frase">
        Capturar sin perder nada, empaquetar sin romper nada, y no dar nada por entregado hasta que alguien lo confirma.
      </SlideMensaje>
    </>
  );
}
