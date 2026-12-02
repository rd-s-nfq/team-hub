"""Transporte alternativo con curl (viene con Windows 10/11 en System32).

Sirve cuando el proxy de la VDI pide autenticación de Windows (NTLM/Kerberos),
que urllib no sabe hacer: `--proxy-user :` hace que curl use tu sesión de
Windows. En Windows curl usa además el almacén de certificados del sistema.
"""

import os
import re
import shutil
import subprocess
import tempfile

_VERSION = {}


def _exe():
    # En Windows, el curl del sistema (System32) antes que cualquier otro del PATH.
    sistema = os.path.join(os.environ.get("SystemRoot", r"C:\Windows"), "System32", "curl.exe") if os.name == "nt" else ""
    if sistema and os.path.isfile(sistema):
        return sistema
    for nombre in ("curl.exe", "curl"):
        r = shutil.which(nombre)
        if r:
            return r
    return None


def _version(exe):
    """(mayor, menor) de curl, para saber qué opciones entiende."""
    if exe not in _VERSION:
        try:
            r = subprocess.run([exe, "-V"], capture_output=True, text=True, timeout=10,
                               creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            m = re.match(r"curl (\d+)\.(\d+)", r.stdout or "")
            _VERSION[exe] = (int(m.group(1)), int(m.group(2))) if m else (0, 0)
        except Exception:
            _VERSION[exe] = (0, 0)
    return _VERSION[exe]


def peticion_curl(metodo, url, cabeceras, datos, seguir, proxy, ca, timeout):
    from .ghe import ErrorGHE

    exe = _exe()
    if not exe:
        raise ErrorGHE("No se encuentra curl en este equipo.", pista="Vuelve al transporte «python» en Ajustes → Conexión.")
    # Carpeta temporal privada (solo la persona): ahí van las cabeceras (con el token) y el cuerpo.
    tmp = tempfile.mkdtemp(prefix="mp-")
    f_cab, f_cuerpo, f_datos, f_envio = (os.path.join(tmp, n) for n in ("cab", "cuerpo", "datos", "envio"))
    args = [exe, "-sS", "-X", metodo, "--max-time", str(timeout), "-D", f_cab, "-o", f_cuerpo]
    if not (url.startswith("http://127.0.0.1") or url.startswith("http://localhost")):
        args += ["--proto", "=https", "--proto-redir", "=https"]  # nunca en claro
    if seguir:
        args.append("-L")  # curl (7.58+) no reenvía la cabecera Authorization a otro servidor
    if proxy:
        args += ["--proxy", proxy, "--proxy-anyauth", "--proxy-user", ":"]
    if ca:
        args += ["--cacert", ca]
    if os.name == "nt":
        # Revocación: «best effort» (no falla si el proxy corporativo impide consultarla, pero sí si el
        # certificado está revocado). Un curl antiguo (< 7.70) no lo entiende: entonces no la comprueba.
        args.append("--ssl-revoke-best-effort" if _version(exe) >= (7, 70) else "--ssl-no-revoke")
    # Las cabeceras (con el token) van en un fichero y no en la línea de comandos, que ven otros procesos.
    with open(f_envio, "w", encoding="utf-8") as f:
        for k, v in cabeceras.items():
            f.write("%s: %s\n" % (k, str(v).replace("\r", "").replace("\n", "")))
    args += ["-H", "@" + f_envio]
    if datos is not None:
        with open(f_datos, "wb") as f:
            f.write(datos)
        args += ["--data-binary", "@" + f_datos]
    try:
        r = subprocess.run(args, capture_output=True, timeout=timeout + 10,
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        if r.returncode != 0:
            msg = r.stderr.decode("utf-8", "replace").strip()
            raise ErrorGHE("curl no pudo conectar: " + msg, url=url,
                           pista="Revisa el proxy y el certificado en Ajustes → Conexión.")
        with open(f_cab, "rb") as f:
            bloques = [b for b in f.read().decode("latin-1").replace("\r\n", "\n").split("\n\n") if b.strip()]
        ultimo = bloques[-1].split("\n") if bloques else ["HTTP/1.1 000"]
        try:
            estado = int(ultimo[0].split()[1])
        except (IndexError, ValueError):
            estado = 0
        cab = {}
        for linea in ultimo[1:]:
            if ":" in linea:
                k, v = linea.split(":", 1)
                cab[k.strip().lower()] = v.strip()
        with open(f_cuerpo, "rb") as f:
            cuerpo = f.read()
        return estado, cab, cuerpo
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
