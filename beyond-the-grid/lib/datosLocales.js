/* Datos de BBVA que NO se publican (cadenas de Control-M, properties de GSProcess y su clasificación).
   El repositorio y la web son públicos: cada persona del equipo carga esos ficheros desde su equipo y se
   guardan SOLO en su navegador (IndexedDB). Nada se sube a ningún sitio. */

const DB = "rdr-datos-locales";
const ALMACEN = "ficheros";

export const DATOS = {
  procesos: { fichero: "procesos-rdr-data.json", nombre: "Inventario de procesos (Control-M)", valido: (d) => !!(d && typeof d === "object" && !Array.isArray(d) && d.chains) },
  clasificacion: { fichero: "clasificacion-rdr.json", nombre: "Clasificación de procesos", valido: (d) => !!(d && Array.isArray(d.categorias)) },
  properties: { fichero: "properties-data.json", nombre: "Properties de GSProcess", valido: (d) => Array.isArray(d) && (!d.length || ("fichero" in d[0] && "raw" in d[0])) },
};

export class SinDatos extends Error {
  constructor(faltan) {
    super("Faltan datos: " + faltan.join(", "));
    this.faltan = faltan;
  }
}

function abrir() {
  return new Promise((ok, mal) => {
    if (typeof indexedDB === "undefined") return mal(new Error("Este navegador no guarda datos locales."));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ALMACEN);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}

async function operar(modo, fn) {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const tx = db.transaction(ALMACEN, modo);
    const req = fn(tx.objectStore(ALMACEN));
    tx.oncomplete = () => { ok(req?.result); db.close(); };
    tx.onerror = () => { mal(tx.error); db.close(); };
  });
}

export const leerLocal = (clave) => operar("readonly", (s) => s.get(clave)).then((d) => d ?? null);
export const guardarLocal = (clave, datos) => operar("readwrite", (s) => s.put(datos, clave));
export const borrarLocales = () => operar("readwrite", (s) => s.clear());

/** Los datos pedidos (por clave de DATOS), o SinDatos con los que falten. */
export async function cargarDatos(claves) {
  const out = await Promise.all(claves.map((k) => leerLocal(k)));
  const faltan = claves.filter((k, i) => !out[i]);
  if (faltan.length) throw new SinDatos(faltan);
  return out;
}

/** Lee ficheros elegidos por la persona: reconoce cada uno por su contenido (no por el nombre). */
export async function importarFicheros(files, claves) {
  const hechos = [], errores = [];
  for (const f of [...(files || [])]) {
    try {
      if (f.size > 30 * 1024 * 1024) throw new Error("es demasiado grande");
      const d = JSON.parse(await f.text());
      const k = claves.find((c) => DATOS[c].valido(d));
      if (!k) throw new Error("no es ninguno de los ficheros que necesita esta página");
      await guardarLocal(k, d);
      hechos.push(k);
    } catch (e) {
      errores.push(`${f.name}: ${e instanceof SyntaxError ? "no es un JSON válido" : e.message}`);
    }
  }
  return { hechos, errores };
}
