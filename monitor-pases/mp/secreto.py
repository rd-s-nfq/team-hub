"""Secretos en disco cifrados con DPAPI de Windows (solo la misma persona, en el mismo equipo, puede
descifrarlos). Es lo que hacen el propio Windows y los navegadores. Solo librería estándar (ctypes).

En otros sistemas (pruebas, demo) se guardan tal cual, con permisos 600 en el fichero.
"""

import base64
import os

MARCA = "dpapi:"


def _dpapi(datos, cifrar):
    import ctypes
    from ctypes import wintypes

    class BLOB(ctypes.Structure):
        _fields_ = [("cbData", wintypes.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]

    crypt32, kernel32 = ctypes.windll.crypt32, ctypes.windll.kernel32
    buf = ctypes.create_string_buffer(datos, len(datos))
    entrada = BLOB(len(datos), ctypes.cast(buf, ctypes.POINTER(ctypes.c_char)))
    salida = BLOB()
    CRYPTPROTECT_UI_FORBIDDEN = 0x1
    f = crypt32.CryptProtectData if cifrar else crypt32.CryptUnprotectData
    if not f(ctypes.byref(entrada), None, None, None, None, CRYPTPROTECT_UI_FORBIDDEN, ctypes.byref(salida)):
        raise OSError("DPAPI no ha podido %s el secreto." % ("cifrar" if cifrar else "descifrar"))
    try:
        return ctypes.string_at(salida.pbData, salida.cbData)
    finally:
        kernel32.LocalFree(salida.pbData)


def proteger(texto):
    """Texto -> lo que se escribe en disco ("dpapi:…" en Windows)."""
    texto = str(texto or "")
    if not texto or os.name != "nt":
        return texto
    return MARCA + base64.b64encode(_dpapi(texto.encode("utf-8"), True)).decode("ascii")


def desproteger(valor):
    """Lo leído de disco -> el texto. Un valor sin cifrar (de versiones anteriores) se devuelve tal cual."""
    valor = str(valor or "")
    if not valor.startswith(MARCA):
        return valor
    if os.name != "nt":
        return ""
    try:
        return _dpapi(base64.b64decode(valor[len(MARCA):]), False).decode("utf-8")
    except (OSError, ValueError):
        return ""  # de otra persona u otro equipo: como si no hubiera
