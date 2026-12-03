"use client";

// Módulo 03 · Canales de ingesta: ningún canal se captura de la misma
// manera. Matriz diagnóstica rápida por mecanismo, formato y riesgo.

import { PALETTE } from "@/lib/palette";
import { useAccentMap } from "@/lib/theme";
import { Reveal, Slide, SlideModulo, BlockHeader, KeyIdea } from "./ui";

const C = PALETTE.purple;

const CANALES = [
  { n: "Google Workspace", mec: "Pull (API)", fmt: "JSON / REST", riesgo: "Pérdida de fecha de origen (requiere enriquecimiento adicional)", critico: false },
  { n: "ASC (voz fija)", mec: "Polling (NAS)", fmt: "XML + MP3", riesgo: "Ficheros huérfanos sin audio emparejado", critico: false },
  { n: "Recordia (voz unificada)", mec: "Polling (NAS)", fmt: "ZIP (CSV + MP3)", riesgo: "Colisión por sobreescritura del ZIP — riesgo crítico de pérdida", critico: true },
  { n: "Movius (voz y texto móvil)", mec: "Pull / Polling", fmt: "TAR.GZ", riesgo: "Separación de voz y texto; múltiples formatos de adjunto", critico: false },
];

export default function SeccionCanales() {
  const mapAccent = useAccentMap();
  return (
    <>
      <SlideModulo id="canales"
        n="03"
        color={C}
        title="Canales de ingesta"
        desc="Cuatro canales de voz y texto, cuatro mecanismos distintos de captura. Ningún canal se ingesta igual que otro."
      />

      <Slide id="canales-1">
        <BlockHeader color={C} kicker="Matriz diagnóstica" title="Mecanismo, formato y riesgo" />

        <Reveal className="mt-8 grid gap-3 sm:grid-cols-2">
          {CANALES.map((c) => (
            <div
              key={c.n}
              className={`rounded-2xl border p-4 backdrop-blur-sm ${c.critico ? "border-purple/50" : "border-white/10 bg-white/[0.045]"}`}
              style={c.critico ? { background: "rgba(150,148,255,0.12)" } : undefined}
            >
              <p className="font-display text-base font-bold text-sand">{c.n}</p>
              <p className="mt-1 text-[12px] font-bold uppercase tracking-wide" style={{ color: mapAccent(C) }}>
                {c.mec} · {c.fmt}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-sand/70">
                {c.critico && <span className="mr-1 font-bold" style={{ color: mapAccent(C) }}>Riesgo crítico —</span>}
                {c.riesgo}
              </p>
            </div>
          ))}
        </Reveal>

        <Reveal className="mt-6">
          <KeyIdea color={C}>
            El riesgo de Recordia es el único clasificado como crítico: si el ZIP se purga antes de confirmar el procesamiento, la
            unidad de recuperación se pierde por completo y no se puede reconstruir.
          </KeyIdea>
        </Reveal>
      </Slide>
    </>
  );
}
