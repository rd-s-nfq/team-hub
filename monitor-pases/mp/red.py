"""El proxy de la red cuando Python no llega solo (solo librería estándar).

El navegador de la VDI sale por el proxy corporativo, a menudo con un script
de configuración automática (PAC), y Python no sabe leer un PAC: entonces
GitHub BBVA dice «No se encuentra el servidor» y la sesión de Jira que se abre
en el navegador nunca se recoge (la app no llega a Jira para comprobarla).

Aquí se buscan los proxies posibles (el de Git, las variables de entorno, el
del registro de Windows y los que nombra su PAC) y se prueba cada uno contra el
servidor que falla. El primero que contesta se guarda en Ajustes. Solo se
llama al propio servidor (GitHub BBVA o Jira) y al PAC de la red: nada más.
"""

import os
import re
import ssl
import subprocess
import urllib.error
import urllib.parse
import urllib.request

SIN_VENTANA = getattr(subprocess, "CREATE_NO_WINDOW", 0)
RE_PROXY_PAC = re.compile(r"\bPROXY\s+([A-Za-z0-9.\-]+:\d{2,5})")


def es_de_red(err):
    """¿Es un fallo de conexión (no de permisos ni de datos)?"""
    return bool(getattr(err, "red", False))


def _git_proxy():
    out = []
    for clave in ("https.proxy", "http.proxy"):
        try:
            r = subprocess.run(["git", "config", "--get", clave], capture_output=True, text=True, timeout=10,
                               creationflags=SIN_VENTANA)
            v = (r.stdout or "").strip()
            if v:
                out.append(v)
        except Exception:
            pass
    return out


def _registro_windows():
    """(ProxyServer, AutoConfigURL) de Internet Settings del usuario (Windows)."""
    if os.name != "nt":
        return "", ""
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Internet Settings") as k:
            def leer(n):
                try:
                    return str(winreg.QueryValueEx(k, n)[0] or "")
                except OSError:
                    return ""
            return leer("ProxyServer"), leer("AutoConfigURL")
    except Exception:
        return "", ""


def _proxies_del_pac(url_pac, timeout=8):
    """Los «PROXY host:puerto» que nombra el PAC (sin ejecutarlo: Python no tiene JavaScript)."""
    if not url_pac:
        return []
    try:
        if url_pac.lower().startswith("file:"):
            ruta = urllib.request.url2pathname(urllib.parse.urlparse(url_pac).path)
            with open(ruta, encoding="utf-8", errors="replace") as f:
                texto = f.read()
        else:
            sin_proxy = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            with sin_proxy.open(url_pac, timeout=timeout) as r:
                texto = r.read(500000).decode("utf-8", "replace")
    except Exception:
        return []
    vistos = []
    for p in RE_PROXY_PAC.findall(texto):
        if p not in vistos:
            vistos.append(p)
    return vistos[:8]


def _normal(p):
    p = str(p or "").strip()
    if not p:
        return ""
    if "=" in p:  # ProxyServer de Windows por protocolo: «http=host:80;https=host:443»
        partes = dict(x.split("=", 1) for x in p.split(";") if "=" in x)
        p = partes.get("https") or partes.get("http") or ""
    return p if re.match(r"^[a-z]+://", p) else "http://" + p


def candidatos():
    """Proxies posibles, sin repetir, en orden de confianza."""
    out = []
    for p in _git_proxy():
        out.append(p)
    for k in ("HTTPS_PROXY", "https_proxy", "HTTP_PROXY", "http_proxy"):
        if os.environ.get(k):
            out.append(os.environ[k])
    servidor, pac = _registro_windows()
    if servidor:
        out.append(servidor)
    out += _proxies_del_pac(pac)
    limpios = []
    for p in out:
        n = _normal(p)
        if n and n not in limpios:
            limpios.append(n)
    return limpios


def _contesta(url, proxy, ca="", timeout=8):
    """¿Llega una respuesta HTTP (cualquier código) desde `url` por ese proxy? ("" = sin proxy)."""
    ctx = ssl.create_default_context(cafile=ca) if ca else ssl.create_default_context()
    manejadores = [urllib.request.HTTPSHandler(context=ctx), urllib.request.ProxyHandler({"https": proxy, "http": proxy} if proxy else {})]
    abrir = urllib.request.build_opener(*manejadores)
    try:
        with abrir.open(urllib.request.Request(url, method="GET", headers={"User-Agent": "rdr-coding"}), timeout=timeout):
            return True
    except urllib.error.HTTPError:
        return True  # 401/403/404: el servidor contesta, que es lo que se busca
    except Exception:
        return False


def detectar(url, ca=""):
    """El proxy con el que se llega a `url`: "" si llega sin proxy, None si con ninguno. -> (proxy, probados)"""
    if _contesta(url, "", ca):
        return "", 0
    cands = candidatos()
    for i, p in enumerate(cands):
        if _contesta(url, p, ca):
            return p, i + 1
    return None, len(cands)
