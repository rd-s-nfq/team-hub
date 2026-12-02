"use client";

import { useState } from "react";
import { DATOS, importarFicheros, borrarLocales } from "@/lib/datosLocales";

/* Pantalla para cargar los datos de BBVA (Control-M, properties) desde un fichero de la persona.
   No se publican en la web: se guardan solo en este navegador. */
export default function CargarDatos({ claves, faltan, onCargado }) {
  const [encima, setEncima] = useState(false);
  const [estado, setEstado] = useState({ errores: [], hechos: [] });
  const pendientes = (faltan || claves).filter((k) => !estado.hechos.includes(k));

  const leer = async (files) => {
    const r = await importarFicheros(files, claves);
    const hechos = [...new Set([...estado.hechos, ...r.hechos])];
    setEstado({ errores: r.errores, hechos });
    if ((faltan || claves).every((k) => hechos.includes(k))) onCargado();
  };

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-white/12 bg-white/[0.055] p-7 backdrop-blur-md">
      <p className="font-display text-lg font-bold text-sand">Carga los datos para verlo</p>
      <p className="mt-2 text-sm leading-relaxed text-sand/70">
        Son datos internos de BBVA y no se publican en la web. Carga los ficheros que tiene el equipo (carpeta compartida de RDR):
        se guardan <b className="text-sand">solo en este navegador</b> y no se suben a ningún sitio.
      </p>
      <ul className="mt-3 space-y-1 text-sm">
        {claves.map((k) => (
          <li key={k} className={pendientes.includes(k) ? "text-sand/80" : "text-lime"}>
            {pendientes.includes(k) ? "○" : "✓"} {DATOS[k].nombre} · <span className="font-mono text-[12px] text-sand/60">{DATOS[k].fichero}</span>
          </li>
        ))}
      </ul>
      <label
        className={`mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-sm font-bold transition focus-within:ring-2 focus-within:ring-serene ${encima ? "border-serene bg-serene/10 text-serene" : "border-white/20 text-sand/80 hover:border-serene/60"}`}
        onDragOver={(e) => { e.preventDefault(); setEncima(true); }}
        onDragLeave={() => setEncima(false)}
        onDrop={(e) => { e.preventDefault(); setEncima(false); leer(e.dataTransfer.files); }}
      >
        <input type="file" accept=".json,application/json" multiple className="sr-only" onChange={(e) => { leer(e.target.files); e.target.value = ""; }} />
        Elige los ficheros o arrástralos aquí
      </label>
      {estado.errores.map((x) => <p key={x} role="alert" className="mt-2 text-[12.5px] font-bold text-mandarin">{x}</p>)}
      <button type="button" onClick={() => borrarLocales().then(() => setEstado({ errores: [], hechos: [] }))}
        className="mt-4 text-[12px] text-sand/50 underline decoration-dotted underline-offset-2 hover:text-sand">
        Borrar los datos guardados en este navegador
      </button>
    </div>
  );
}
