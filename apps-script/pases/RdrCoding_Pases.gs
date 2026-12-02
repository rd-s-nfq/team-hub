/* ╔══════════════════════════════════════════════════════════════════════════╗
   ║  RdrCoding_Pases.gs · Pases Calendados ← RDR Coding (rd-s-nfq/pases-datos) ║
   ╚══════════════════════════════════════════════════════════════════════════╝

   RDR Coding (la app de la VDI, monitor-pases/) publica en el repositorio
   privado rd-s-nfq/pases-datos solo DPs, releases, features y nombres de
   componentes (nunca código):
     dps/<repositorio>/<DP>.json     un fichero por DP
     pases/pase-AAAA-MM-DD.json      el pase preparado en la app para esa fecha

   La web de pases los lee por aquí (el repositorio es privado: el token no
   puede ir en el navegador) y los mete en la hoja con agregarComponentes.

   Propiedad del script (obligatoria para esta parte):
     PASES_DATOS_TOKEN = token fine-grained de GitHub, propietario rd-s-nfq,
                         SOLO el repositorio pases-datos, permiso
                         Contents: Read-only.

   Acciones (doPostPases):
     rdrCodingPase  { fechaStr: "dd/MM/yyyy" } → { configurado, hay, fecha, generado, proyectos }
     rdrCodingDps   { }                        → { configurado, dps: [{ cod, repo }] }
     rdrCodingDp    { cod }                    → { configurado, dp: { cod, repo, release, rama, fecha, features, componentes } }
   Solo salen los campos de la hoja (nom, tipo, subida, cod, resp, us, com) y
   el repositorio/release de cada DP.
*/

const RDRC_REPO = "rd-s-nfq/pases-datos";
const RDRC_RAMA = "main";
const RDRC_CACHE_ARBOL = "rdrc:arbol";

function _rdrcToken() {
  return PropertiesService.getScriptProperties().getProperty("PASES_DATOS_TOKEN") || "";
}

/** GET a la API de GitHub. → { codigo, texto } */
function _rdrcGet(ruta, crudo) {
  const r = UrlFetchApp.fetch("https://api.github.com/repos/" + RDRC_REPO + "/" + ruta, {
    method: "get",
    headers: {
      Authorization: "Bearer " + _rdrcToken(),
      Accept: crudo ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    muteHttpExceptions: true,
  });
  const codigo = r.getResponseCode();
  if (codigo === 401 || codigo === 403) {
    throw new Error("GitHub no deja leer pases-datos (" + codigo + "): revisa la propiedad PASES_DATOS_TOKEN del Apps Script (token de rd-s-nfq/pases-datos, Contents: Read-only).");
  }
  return { codigo: codigo, texto: r.getContentText() };
}

function _rdrcTxt(v, n) {
  return String(v == null ? "" : v).trim().slice(0, n || 300);
}

function _rdrcComp(c, codDefecto) {
  return {
    nom: _rdrcTxt(c.nom), tipo: _rdrcTxt(c.tipo, 80), subida: _rdrcTxt(c.subida, 80),
    cod: _rdrcTxt(c.cod || codDefecto, 80), resp: _rdrcTxt(c.resp, 120), us: _rdrcTxt(c.us),
    com: _rdrcTxt(c.com), repo: _rdrcTxt(c.repo, 160),
  };
}

/** El pase que RDR Coding ha preparado para esa fecha (pases/pase-AAAA-MM-DD.json). */
function rdrCodingPase(fechaStr) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(fechaStr || "").trim());
  if (!m) throw new Error("Fecha del pase no válida: " + fechaStr);
  const iso = m[3] + "-" + m[2] + "-" + m[1];
  if (!_rdrcToken()) return { configurado: false, fecha: iso };
  const r = _rdrcGet("contents/pases/pase-" + iso + ".json?ref=" + RDRC_RAMA, true);
  if (r.codigo === 404) return { configurado: true, hay: false, fecha: iso };
  if (r.codigo !== 200) throw new Error("GitHub respondió " + r.codigo + " al leer el pase de RDR Coding.");
  const d = JSON.parse(r.texto);
  return {
    configurado: true, hay: true, fecha: iso, generado: _rdrcTxt(d.generado, 40),
    proyectos: (d.proyectos || []).map(function (p) {
      return {
        nombre: _rdrcTxt(p.nombre, 200), feature: _rdrcTxt(p.feature, 60),
        componentes: (p.componentes || []).map(function (c) { return _rdrcComp(c, ""); }).filter(function (c) { return c.nom; }),
        dps: (p.dps || []).map(function (x) { return { cod: _rdrcTxt(x.cod, 80), repo: _rdrcTxt(x.repo, 160) }; }),
      };
    }),
  };
}

/** Todos los DPs publicados: { cod, repo, ruta }, del árbol del repositorio (caché de 5 minutos). */
function _rdrcIndice() {
  const cache = CacheService.getScriptCache();
  const guardado = cache.get(RDRC_CACHE_ARBOL);
  if (guardado) { try { return JSON.parse(guardado); } catch (_) {} }
  const r = _rdrcGet("git/trees/" + RDRC_RAMA + "?recursive=1", false);
  if (r.codigo !== 200) throw new Error("GitHub respondió " + r.codigo + " al listar los DPs de RDR Coding.");
  const arbol = JSON.parse(r.texto).tree || [];
  const out = [];
  arbol.forEach(function (x) {
    const mm = x.type === "blob" && /^dps\/(.+)\/([^\/]+)\.json$/.exec(x.path || "");
    if (mm) out.push({ cod: mm[2], repo: mm[1], ruta: x.path });
  });
  try { cache.put(RDRC_CACHE_ARBOL, JSON.stringify(out), 300); } catch (_) {} // >100 KB: sin caché
  return out;
}

function rdrCodingDps() {
  if (!_rdrcToken()) return { configurado: false, dps: [] };
  return { configurado: true, dps: _rdrcIndice().map(function (x) { return { cod: x.cod, repo: x.repo }; }) };
}

/** Un DP concreto por su código: sus componentes (los que instala, según RDR Coding). */
function rdrCodingDp(cod) {
  const c = _rdrcTxt(cod, 80).toUpperCase();
  if (!c) throw new Error("Falta el código del DP.");
  if (!_rdrcToken()) return { configurado: false };
  const x = _rdrcIndice().filter(function (i) { return i.cod.toUpperCase() === c; })[0];
  if (!x) return { configurado: true, dp: null };
  const r = _rdrcGet("contents/" + x.ruta.split("/").map(encodeURIComponent).join("/") + "?ref=" + RDRC_RAMA, true);
  if (r.codigo !== 200) throw new Error("GitHub respondió " + r.codigo + " al leer " + x.cod + ".");
  const d = JSON.parse(r.texto);
  return {
    configurado: true,
    dp: {
      cod: _rdrcTxt(d.cod || x.cod, 80), repo: _rdrcTxt(d.repo || x.repo, 160), release: _rdrcTxt(d.release, 40),
      rama: _rdrcTxt(d.rama, 160), fecha: _rdrcTxt(d.fecha, 40),
      features: (d.features || []).map(function (f) { return _rdrcTxt(f, 60); }),
      componentes: (d.componentes || []).map(function (k) { return _rdrcComp(k, d.cod || x.cod); }).filter(function (k) { return k.nom; }),
    },
  };
}
