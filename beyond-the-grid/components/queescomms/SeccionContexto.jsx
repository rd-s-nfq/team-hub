"use client";

// Módulo 00 · Por qué existe: el mandato regulatorio (MiFID II + MAR) y qué
// es (y qué no es) Comms Surveillance / EFON dentro de BBVA CIB.

import { PALETTE } from "@/lib/palette";
import { Reveal, Slide, SlideModulo, BlockHeader, Glass, KeyIdea, DotList } from "./ui";

const C = PALETTE.serene;

export default function SeccionContexto() {
  return (
    <>
      <SlideModulo id="contexto"
        n="00"
        color={C}
        title="Por qué existe"
        desc="Dos obligaciones regulatorias de los mercados financieros europeos son el origen de todo el proyecto."
      />

      {/* ── El mandato regulatorio ───────────────────────────────── */}
      <Slide id="contexto-1">
        <BlockHeader color={C} kicker="Marco normativo" title="MiFID II + MAR">
          La normativa europea impone conservar y poder recuperar las comunicaciones de quienes operan con instrumentos
          financieros, y vigilar que no haya abuso de mercado.
        </BlockHeader>

        <Reveal className="mt-8 grid gap-4 sm:grid-cols-2">
          <Glass accent={C}>
            <p className="font-display text-lg font-bold text-sand">MiFID II</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-sand/70">
              Exige conservar (<em>Record Keeping</em>) los registros de comunicaciones relacionadas con la prestación de servicios
              de inversión, recuperables íntegramente ante la petición de un supervisor.
            </p>
          </Glass>
          <Glass accent={C}>
            <p className="font-display text-lg font-bold text-sand">MAR</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-sand/70">
              Regula el abuso de mercado (información privilegiada, manipulación) y exige capacidad de vigilancia y trazabilidad
              sobre las comunicaciones del personal que opera con instrumentos financieros.
            </p>
          </Glass>
        </Reveal>

        <Reveal className="mt-6">
          <KeyIdea color={C}>
            El Control Interno de CIB necesita <strong className="text-sand">un sistema efectivo para monitorizar las
            comunicaciones corporativas</strong> — a escala, en todos los canales del banco.
          </KeyIdea>
        </Reveal>
      </Slide>

      {/* ── Qué es (y qué no es) ─────────────────────────────────── */}
      <Slide id="contexto-2">
        <BlockHeader color={C} kicker="Alcance" title="Qué es (y qué no es)" />

        <Reveal className="mt-8 grid gap-4 md:grid-cols-2">
          <Glass accent={C}>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-serene">El motor logístico</p>
            <DotList
              color={C}
              className="mt-3"
              items={[
                "Captura voz, email y chat de las personas bajo vigilancia",
                "Empaqueta ese contenido de forma homogénea",
                "Lo entrega de forma íntegra y trazada a la plataforma de vigilancia",
              ]}
            />
          </Glass>
          <Glass accent={PALETTE.mandarin}>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-mandarin">Lo que no decide</p>
            <DotList
              color={PALETTE.mandarin}
              className="mt-3"
              items={[
                "No analiza ni decide si una comunicación es sospechosa — eso lo hace la plataforma de vigilancia",
                "No graba el audio ni el texto en sí — eso lo hacen los proveedores externos",
                "No es una base de datos de analítica de negocio — su modelo de datos es para trazabilidad y reconciliación",
              ]}
            />
          </Glass>
        </Reveal>
      </Slide>
    </>
  );
}
