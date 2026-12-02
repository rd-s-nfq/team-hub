"""Lo que se descarga para la web del equipo (Pases Calendados → «Importar DPs»).

La app NO se conecta a ningún GitHub de NFQ: nada sale de la VDI solo. La
persona descarga un fichero y lo importa ella en la web. El fichero lleva
SOLO lo que usa la web:

    {"formato": "rdr-coding/web-1", "generado": ISO, "app": versión,
     "grupos": [{"tipo": "dp" | "proyecto" | "pase", "titulo",
                 "cod", "repo" (solo el nombre corto), "release",
                 "feature", "nombre",
                 "componentes": [{"nom", "tipo", "subida", "cod", "resp"}]}]}

Nada de código, rutas de ficheros, commits, ramas ni usuarios.

Componentes de un proyecto: los ficheros que tocan los commits de sus
historias (y de la propia feature), agrupados en componentes con las mismas
reglas que los DPs. El DP de cada componente es el ÚLTIMO DP que lo instala;
sin ninguno, sale «sin DP».
"""

import datetime as dt
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from . import VERSION
from .clasificar import componentes
from .config import escribir_json
from .ghe import ErrorCuota, ErrorGHE
from .sincro import RE_CLAVE_JIRA, ficheros_reales

FORMATO = "rdr-coding/web-1"
MAX_COMMITS = 400


def _ahora():
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def _txt(v, n=200):
    return str(v if v is not None else "").strip()[:n]


def _corto(repo):
    return _txt(repo, 200).split("/")[-1]


def comp_web(nom, tipo, subida, cod, resp=""):
    return {"nom": _txt(nom), "tipo": _txt(tipo, 80), "subida": _txt(subida, 80), "cod": _txt(cod, 80), "resp": _txt(resp, 120)}


def documento(grupos):
    return {"formato": FORMATO, "generado": _ahora(), "app": VERSION, "grupos": grupos}


# ── DPs ─────────────────────────────────────────────────────────────────────
def grupo_dp(info, cfg):
    comps, _ = componentes(ficheros_reales(info), cfg.get("reglas") or [], (cfg.get("reposSubida") or {}).get(info["repo"], ""))
    return {"tipo": "dp", "titulo": info["cod"], "cod": _txt(info["cod"], 80), "repo": _corto(info["repo"]),
            "release": _txt(info.get("release"), 40), "feature": _txt((info.get("features") or [""])[0], 60), "nombre": "",
            "componentes": [comp_web(c["nombre"], c["tipo"], c["subida"], info["cod"]) for c in comps]}


def documento_dps(monitor, claves):
    """claves: [(repo, cod)] -> el documento con un grupo por DP."""
    cfg = monitor.cfg.get()
    monitor.descriptores_al_dia()
    grupos = []
    with monitor._cerrojo:
        infos = [dict(monitor.dps_info["%s|%s" % (repo, cod)]) for repo, cod in claves if "%s|%s" % (repo, cod) in monitor.dps_info]
    for info in infos:
        grupos.append(grupo_dp(info, cfg))
    if not grupos:
        raise KeyError("Ese DP no está entre los detectados.")
    return documento(grupos)


# ── El pase preparado en la app ─────────────────────────────────────────────
def documento_pase(limpio):
    """El pase (ya limpio, formato monitor-pases/1) como grupos de la web."""
    grupos = []
    for p in limpio.get("proyectos") or []:
        comps = [comp_web(c.get("nom"), c.get("tipo"), c.get("subida"), c.get("cod"), c.get("resp")) for c in p.get("componentes") or [] if c.get("nom")]
        grupos.append({"tipo": "pase", "titulo": _txt(p.get("nombre")) or _txt(p.get("feature"), 60) or "Proyecto sin nombre",
                       "cod": "", "repo": "", "release": "", "feature": _txt(p.get("feature"), 60), "nombre": _txt(p.get("nombre")),
                       "componentes": comps})
    return dict(documento(grupos), pase=_txt(limpio.get("pase"), 10))


# ── Componentes de un proyecto (commits de sus historias) ────────────────────
def componentes_proyecto(monitor, diffs, feature, historias):
    """-> {feature, commits, revisados, componentes: [...], sinDp, avisos}"""
    feature = _txt(feature, 60).upper()
    if not RE_CLAVE_JIRA.fullmatch(feature):
        raise ValueError("Código de proyecto no válido.")
    claves = {feature} | {k.upper() for k in historias or [] if RE_CLAVE_JIRA.fullmatch(str(k).upper())}
    cfg = monitor.cfg.get()
    reglas, subidas = cfg.get("reglas") or [], cfg.get("reposSubida") or {}
    p_dp = cfg["bbva"].get("patronDP") or ""
    with monitor._cerrojo:
        ramas = [dict(r) for r in monitor.ramas.values() if not r.get("esBase")]
        dps = [dict(v) for v in monitor.dps_info.values() if v.get("conclusion") in ("success", None)]

    # Commits: los de las ramas del propio proyecto y los que citan el proyecto o alguna de sus historias.
    commits, vistos = [], set()
    for r in ramas:
        propia = (r.get("feature") or "") == feature and not r.get("release")
        for c in r.get("commits") or []:
            msg = c.get("mensaje") or ""
            citadas = set(RE_CLAVE_JIRA.findall(re.sub(p_dp, " ", msg) if p_dp else msg)) & claves
            k = (r["repo"], c.get("sha") or "")
            if (propia or citadas) and k[1] and k not in vistos:
                vistos.add(k)
                commits.append({"repo": r["repo"], "sha": k[1], "fecha": c.get("fecha") or "", "historias": sorted(citadas)})
    commits.sort(key=lambda c: c["fecha"], reverse=True)
    avisos = []
    if len(commits) > MAX_COMMITS:
        avisos.append("Hay %d commits: se miran los %d más recientes." % (len(commits), MAX_COMMITS))
        commits = commits[:MAX_COMMITS]

    def ficheros(c):
        try:
            d = diffs.commit(c["repo"], c["sha"])
            return c, d, None
        except ErrorCuota as e:
            return c, None, str(e)
        except (ErrorGHE, ValueError) as e:
            return c, None, str(e)

    comps, errores = {}, 0
    with ThreadPoolExecutor(6) as ex:
        for c, d, err in ex.map(ficheros, commits):
            if d is None:
                errores += 1
                continue
            if len(d.get("padres") or []) > 1:
                continue  # los merges repiten lo que traen las ramas
            grupos, _ = componentes(d.get("ficheros") or [], reglas, subidas.get(c["repo"], ""))
            for g in grupos:
                k = "%s|%s" % (c["repo"], g["clave"])
                x = comps.get(k)
                if not x:
                    x = comps[k] = {"repo": c["repo"], "nom": g["nombre"], "tipo": g["tipo"], "subida": g["subida"],
                                    "ficheros": set(), "commits": set(), "historias": set(), "ultimo": "", "borrado": True}
                x["ficheros"].update(g["ficheros"])
                x["commits"].add(c["sha"][:7])
                x["historias"].update(c["historias"])
                x["ultimo"] = max(x["ultimo"], c["fecha"])
                if not g["borrado"]:
                    x["borrado"] = False
    if errores:
        avisos.append("No se han podido leer %d commits (se reintentará en la próxima consulta)." % errores)

    out = []
    for x in comps.values():
        # El DP del componente: el último (por fecha) que instala alguno de sus ficheros.
        cands = [d for d in dps if d["repo"] == x["repo"] and x["ficheros"] & {f["ruta"] for f in ficheros_reales(d)}]
        cands.sort(key=lambda d: d.get("fecha") or "", reverse=True)
        ult = cands[0] if cands else None
        out.append({"repo": x["repo"], "nom": x["nom"], "tipo": x["tipo"], "subida": x["subida"],
                    "cod": ult["cod"] if ult else "", "dps": [d["cod"] for d in cands],
                    "enProduccion": bool(ult and ult.get("congelado")), "release": (ult or {}).get("release") or "",
                    "borrado": x["borrado"], "ficheros": sorted(x["ficheros"]), "commits": sorted(x["commits"]),
                    "historias": sorted(x["historias"]), "ultimo": x["ultimo"]})
    out.sort(key=lambda c: (bool(c["cod"]), c["repo"], c["nom"].lower()))
    return {"feature": feature, "commits": len(commits), "componentes": out,
            "sinDp": sum(1 for c in out if not c["cod"]), "avisos": avisos}


def grupo_proyecto(res, nombre, incluir_produccion=False, solo_sin_dp=False):
    comps = [comp_web(c["nom"], c["tipo"], c["subida"], c["cod"]) for c in res["componentes"]
             if (incluir_produccion or not c["enProduccion"]) and not (solo_sin_dp and c["cod"])]
    return {"tipo": "proyecto", "titulo": _txt(nombre) or res["feature"], "cod": "", "repo": "", "release": "",
            "feature": res["feature"], "nombre": _txt(nombre), "componentes": comps}


# ── El fichero ──────────────────────────────────────────────────────────────
def carpeta_descargas(dir_datos):
    """La carpeta Descargas de la persona (en la VDI). Con MONITOR_PASES_DIR (pruebas y demo), una dentro."""
    if not os.environ.get("MONITOR_PASES_DIR"):
        d = Path.home() / "Downloads"
        if d.is_dir():
            return d
    d = Path(dir_datos) / "descargas"
    d.mkdir(parents=True, exist_ok=True)
    return d


def nombre_seguro(s):
    return re.sub(r"[^A-Za-z0-9._-]+", "_", s).strip("_")[:120] or "rdr-coding"


def guardar(dir_datos, nombre, doc):
    """Escribe el fichero en Descargas (sin pisar otro). -> ruta"""
    carpeta = carpeta_descargas(dir_datos)
    base = nombre_seguro(nombre)
    ruta, n = carpeta / (base + ".json"), 2
    while ruta.exists():
        ruta, n = carpeta / ("%s (%d).json" % (base, n)), n + 1
    escribir_json(ruta, doc)
    return ruta


def mostrar(ruta):
    """Abre la carpeta con el fichero seleccionado (Explorador de Windows)."""
    try:
        if os.name == "nt":
            subprocess.Popen(["explorer", "/select,", str(ruta)])
        elif sys.platform == "darwin":
            subprocess.Popen(["open", "-R", str(ruta)])
        else:
            subprocess.Popen(["xdg-open", str(Path(ruta).parent)])
    except Exception:
        pass
