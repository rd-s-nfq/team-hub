"use client";

// Módulo 04 · Gobierno y entrega: el perímetro de vigilancia (quién se
// monitoriza) y la máquina de estados de entrega hacia la plataforma de
// vigilancia (asimetría estructural: sale contenido, vuelven alertas).

import { PALETTE } from "@/lib/palette";
import { Reveal, Slide, SlideModulo, BlockHeader, Glass, KeyIdea, DotList, Pill } from "./ui";

const C = PALETTE.mandarin;

const ESTADOS = ["SENT", "PENDING", "IACK", "ACK", "PROCESSING", "PROCESSED"];

export default function SeccionGobierno() {
  return (
    <>
      <SlideModulo id="gobierno"
        n="04"
        color={C}
        title="Gobierno y entrega"
        desc="Quién se vigila lo decide un fichero de perímetro externo; qué pasa con lo enviado lo certifica una máquina de estados."
      />

      {/* ── El perímetro de vigilancia ───────────────────────────── */}
      <Slide id="gobierno-1">
        <BlockHeader color={C} kicker="Gobierno del perímetro" title="Quién está bajo vigilancia" />
        <Reveal className="mt-8">
          <Glass accent={C}>
            <DotList
              color={C}
              items={[
                "Un fichero diario externo define qué empleados deben estar monitorizados y en qué canales.",
                "No solo registra el perímetro: ejecuta altas y bajas reales contra los sistemas externos (email, grabadoras de voz).",
                "Un proceso de conciliación diaria compara el perímetro declarado contra el efectivamente monitorizado, y notifica discrepancias.",
              ]}
            />
          </Glass>
        </Reveal>
        <Reveal className="mt-6">
          <KeyIdea color={C}>
            El perímetro no es solo un dato de configuración: es un <strong className="text-sand">disparador operativo</strong>
            sobre sistemas productivos externos.
          </KeyIdea>
        </Reveal>
      </Slide>

      {/* ── La máquina de estados de entrega ─────────────────────── */}
      <Slide id="gobierno-2">
        <BlockHeader color={C} kicker="Asimetría estructural" title="Camino feliz y camino de error" />
        <Reveal className="mt-8 flex flex-wrap items-center gap-2">
          {ESTADOS.map((e, i) => (
            <span key={e} className="flex items-center gap-2">
              <Pill color={C}>{e}</Pill>
              {i < ESTADOS.length - 1 && <span aria-hidden className="text-sand/40">→</span>}
            </span>
          ))}
        </Reveal>
        <Reveal className="mt-4 flex items-center gap-2">
          <Pill color={PALETTE.purple}>PENDING</Pill>
          <span aria-hidden className="text-sand/40">→</span>
          <Pill color={PALETTE.purple}>REJECTED</Pill>
          <span className="ml-2 text-[13px] text-sand/60">si se detecta un fallo en la confirmación</span>
        </Reveal>
        <Reveal className="mt-6">
          <KeyIdea color={C}>
            Sin la respuesta de la plataforma de vigilancia, el sistema no sabría si una comunicación quedó realmente custodiada —
            no basta con enviar, hay que verificar que se confirma.
          </KeyIdea>
        </Reveal>
      </Slide>
    </>
  );
}
