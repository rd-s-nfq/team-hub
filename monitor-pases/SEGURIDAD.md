# RDR Coding · Seguridad

Documento para la revisión de ciberseguridad del plugin **RDR Coding** (VS Code, `RDR-Coding-<versión>.vsix`) y de su variante `MonitorPases.exe`. Describe qué hace la aplicación, qué datos toca, por dónde salen, qué controles tiene y cómo comprobarlos.

Versión documentada: **2.9.0**.

## 1. Qué es y dónde se ejecuta

- Herramienta interna del equipo RDR (NFQ para BBVA CIB) que se ejecuta **dentro de la VDI de BBVA**, con la identidad de la persona que la usa.
- Lee **GitHub BBVA** (`bbva.ghe.com`) y **Jira de BBVA** para seguir ramas, releases, DPs (paquetes de despliegue) y proyectos, y prepara el listado de componentes de un pase.
- Se compone de:

| Parte | Tecnología | Dónde |
|---|---|---|
| Plugin de VS Code | JavaScript, **sin dependencias** (`vscode/extension.js`, `vscode/motor.js`) | Proceso de extensiones de VS Code |
| Motor | Python 3.8+, **solo librería estándar** (`monitor.py`, `mp/`) | Proceso hijo, con el Python de la VDI |
| Interfaz | HTML/JS estático (`web/`) con Preact + htm incluidos en el paquete | Panel (webview) de VS Code o navegador |

- **No hay ningún servidor propio ni servicio externo de NFQ.** Desde la versión 2.8.0, la app no se conecta a ningún GitHub de NFQ: lo que necesita la web del equipo se **descarga** a la carpeta Descargas y la persona lo lleva a mano (§4).
- **Nada se descarga de internet en tiempo de ejecución**: no hay CDN, fuentes ni scripts remotos. La app **no instala software**.

## 2. Límites de confianza

```
 VS Code (persona) ──spawn──► Motor Python (127.0.0.1:puerto) ──HTTPS──► GitHub BBVA (API)
        │  clave por stdout          │      ▲                     └─HTTPS──► Jira BBVA (REST)
        │                            │      │ X-Monitor-Clave
        └── panel (iframe) ──────────┘──────┘
                                     ├──spawn──► git (credenciales: Git Credential Manager)
                                     ├──spawn──► Copilot CLI (opcional; permisos cerrados, §5.6)
                                     └──spawn──► Chrome/Edge (solo para iniciar sesión en Jira, §5.7)
```

Se considera **no confiable**:
- cualquier otro proceso o usuario de la misma máquina (VDI multiusuario);
- cualquier web abierta en el navegador;
- el contenido de los repositorios (ficheros XML, mensajes de commit, descripciones de PR);
- la configuración de un repositorio abierto en VS Code (`.vscode/settings.json`).

## 3. Datos que maneja

| Dato | De dónde | Dónde queda |
|---|---|---|
| Token de GitHub BBVA | Git Credential Manager (lo pide Git; la app no lo guarda) o, si la persona lo pega, Ajustes | En memoria. Si se pega a mano: `config.json` **cifrado con DPAPI** |
| Token o sesión de Jira | Git Credential Manager o la sesión del navegador (cookie) | En memoria. Token pegado a mano: cifrado con DPAPI. La cookie no se escribe a disco |
| Metadatos de GitHub (ramas, commits, DPs, ficheros cambiados) | API de GitHub BBVA | `%USERPROFILE%\.monitor-pases` (caché local) |
| Código fuente | Solo al usar Copilot o al ver diferencias | Copias locales en `%USERPROFILE%\.monitor-pases\repos` |
| Datos de Jira (historias, releases) | API de Jira | `%USERPROFILE%\.monitor-pases\jira.json` |

`%USERPROFILE%` es privado de cada usuario de Windows (ACL por defecto). Ningún dato se guarda en el repositorio ni en el paquete.

## 4. Qué sale de la VDI

| Destino | Qué | Cuándo |
|---|---|---|
| GitHub BBVA (`bbva.ghe.com`) | Lecturas de la API. **Escritura solo** al confirmar a mano un cambio revisado de Copilot (`git push` a la rama de la feature, §5.6) | Siempre (lectura) / a petición (push) |
| Jira BBVA | Solo lecturas (la app no escribe en Jira) | Siempre |
| GitHub Copilot (servicio corporativo) | La pregunta, el contexto de la rama o DP (nombres de ficheros, commits) y el código de la copia local que lea Copilot | Solo si la persona usa la pestaña Copilot o el chat de ayuda |
| Fichero en Descargas | Para Pases Calendados: código del DP, nombre corto del repo, release, feature y nombre/tipo/subida de cada componente. **Ni código, ni rutas, ni commits, ni personas** | Solo al pulsar «Descargar» (lo lleva la persona) |

No hay telemetría, ni registro remoto, ni actualizaciones automáticas.

## 5. Controles

### 5.1 Servidor local (`mp/servidor.py`)
- Escucha **solo en `127.0.0.1`**.
- **Cabecera `Host` obligatoria** (`127.0.0.1:puerto` o `localhost:puerto`): impide el *DNS rebinding*.
- **Clave de sesión** de 256 bits (`secrets.token_urlsafe(32)`) en cada llamada a `/api` (cabecera `X-Monitor-Clave`), comparada en tiempo constante (`hmac.compare_digest`).
  - **No se sirve por HTTP.** El plugin la recibe por la salida estándar del motor; el navegador, en el fragmento de la URL (`#clave=…`), que no viaja al servidor. La página la guarda en `sessionStorage` y la quita de la barra.
  - Para reutilizar un motor ya abierto se guarda en `%USERPROFILE%\.monitor-pases\sesion.json`, que solo puede leer la persona.
  - `/ping` solo devuelve el nombre, la versión y una **huella** de la clave (SHA-256, 16 caracteres): el plugin y `monitor.py` comprueban que el motor que contesta en el puerto es el suyo y no el de otro usuario.
- Contra CSRF: la cabecera personalizada obliga a una petición *preflight* que el servidor no acepta. Además se rechaza un `Origin` ajeno. `/api/adios` (`sendBeacon`, sin cabeceras) exige la clave en la URL.
- Cuerpos limitados a 4 MB; `Content-Length` no válido → 413.
- Ficheros estáticos solo de `web/`, con la ruta resuelta y comprobada (sin *path traversal*).
- Cabeceras de la interfaz:
  - `Content-Security-Policy: default-src 'self'; …; frame-ancestors 'self' vscode-webview: vscode-file:; base-uri 'none'`, sin scripts *inline*;
  - `X-Content-Type-Options: nosniff`;
  - `Referrer-Policy: no-referrer`;
  - `Cache-Control: no-store`.
- Los errores internos no devuelven trazas, solo el tipo de error.

### 5.2 Plugin de VS Code (`vscode/`)
- Sin dependencias de npm en tiempo de ejecución.
- Los ajustes que deciden **qué se ejecuta** (`monitorPases.python`) o **dónde escucha** el motor (`monitorPases.puerto`):
  - tienen `"scope": "machine"`;
  - solo se leen de los **Ajustes de usuario**, nunca de los de un repositorio abierto. Un `.vscode/settings.json` malicioso no puede hacer que se ejecute otro programa (hay una prueba).
- Python se busca con `cwd` en la carpeta del plugin y se arranca en **modo aislado** (`-I -B -X utf8`): ignora `PYTHONPATH`, `PYTHONSTARTUP` y el *site* del usuario.
- Webviews:
  - CSP con `default-src 'none'`, scripts solo con *nonce*;
  - `frame-src` solo el origen del motor;
  - el iframe solo tiene permiso para **escribir** en el portapapeles.
- Mensajes del panel:
  - solo se abren enlaces `http(s)` (`openExternal`);
  - la barra lateral solo reenvía una **lista cerrada** de comandos `monitorPases.*`;
  - los mensajes a la app llevan su origen exacto.
- Declara `untrustedWorkspaces: supported`: no lee el contenido del espacio de trabajo.

### 5.3 Procesos externos
- **Nunca se usa `shell=True` ni `cmd /c`.** Todos los procesos se lanzan con lista de argumentos (Python `subprocess` y Node `execFile`/`spawn`).
- El directorio de trabajo del motor es su carpeta de datos (`os.chdir`). Así nunca se ejecuta un `git.exe` o `curl.exe` dejado en la carpeta desde la que se abrió la app.
- `curl` es el de `System32` antes que cualquier otro del PATH.
- `git` usa las credenciales de **Git Credential Manager**, con `GIT_TERMINAL_PROMPT=0`.

### 5.4 Red y credenciales
- TLS siempre verificado (`ssl.create_default_context`). Se puede indicar el certificado raíz corporativo; **no hay forma de desactivar la verificación**.
- Credenciales **solo por HTTPS**: un cliente con token o sesión contra una dirección `http://` (salvo `127.0.0.1`, para la demo y las pruebas) se rechaza.
- El token de GitHub **solo se envía al origen de la API de GitHub BBVA**, aunque los datos traigan otra URL.
- Redirecciones (`RedireccionSegura`): si cambian de servidor o de esquema, se quitan `Authorization` y `Cookie`. urllib los reenviaría tal cual. Los logs de Actions se piden sin token.
- Transporte alternativo `curl` (para proxies con NTLM/Kerberos):
  - las cabeceras con el token van en un **fichero temporal privado**, no en la línea de comandos (que ven otros procesos y los EDR);
  - `--proto =https --proto-redir =https`;
  - revocación de certificados en modo *best effort* (`--ssl-revoke-best-effort`, curl ≥ 7.70). Con un curl más antiguo no la comprueba.
- Proxy: se detecta probando el de Git, las variables de entorno, el de Windows y los que nombra el PAC. **El PAC no se ejecuta**: solo se leen sus `PROXY host:puerto`. A los candidatos no se les envían credenciales.

### 5.5 Secretos en disco
- Los tokens que la persona pegue a mano en Ajustes se guardan **cifrados con DPAPI** (`CryptProtectData`, `mp/secreto.py`): solo esa persona, en ese equipo, puede descifrarlos. Un `config.json` antiguo con el token en claro se vuelve a guardar cifrado al arrancar.
- Lo normal es no guardar ninguno: se piden a Git Credential Manager.
- La interfaz nunca recibe tokens: `/api/config` solo dice si hay uno y sus 4 últimos caracteres.
- Los registros (`monitor.log`, `sincro.log`) no llevan tokens, contenido de ficheros ni nombres.

### 5.6 Copilot CLI (opcional)
- Se ejecuta **directamente** (su `.exe` o `node <entrada>`), nunca a través de `cmd`: el texto de una pregunta no puede interpretarse como comando.
- **Permisos cerrados, sin opción para abrirlos:**
  - en *consulta*, solo `git log/show/diff/status/grep/blame/ls-files`;
  - en *modificación*, además escribir ficheros en una **copia local** de la rama;
  - prohibidos expresamente `git push/commit/reset/checkout/switch/rebase/merge/remote`, `rm`, `del` y `rmdir`;
  - se han eliminado las opciones «permitir comandos» y «opciones extra».
- Variables de entorno configurables: **solo** `HTTP(S)_PROXY`, `NO_PROXY`, `NODE_EXTRA_CA_CERTS` y las de proxy de npm. Cualquier otra, como `NODE_OPTIONS` o `PATH`, se ignora.
- Las copias locales y el `push` de un cambio aprobado solo pueden ir a `https://<servidor de GitHub BBVA>/<org>/<repo>.git`, con el nombre validado.
- Nada se sube solo: la persona ve el diff y confirma el commit y el push.
- El chat de ayuda solo lee el manual y un resumen del estado (sin tokens ni código), sin escribir ni ejecutar.
- La app **no instala** Copilot: se instala con el procedimiento de software de la empresa.

### 5.7 Inicio de sesión en Jira con el navegador
- Abre Chrome (o Edge) con un **perfil propio de la app**, dentro de `%USERPROFILE%`, para que la persona entre con el SSO de BBVA. Recoge las cookies de Jira por el protocolo DevTools y **cierra el navegador** al terminar.
- DevTools escucha en `127.0.0.1` con **puerto aleatorio** (`--remote-debugging-port=0`) y solo mientras dura el inicio de sesión. Chrome rechaza las conexiones con `Origin` de una web.
- Riesgo residual en §6.

### 5.8 Contenido no confiable
- **XML del package descriptor:** se analiza con expat **sin DTD ni declaraciones de entidades** (`mp/descriptor.py`, `_xml`), con un máximo de bytes. No hay *billion laughs* ni entidades externas (XXE), aunque el Python de la VDI traiga un expat antiguo.
- **Interfaz:**
  - no usa `innerHTML`, `eval` ni HTML crudo; todo el texto se escapa;
  - el Markdown, de PRs y de Copilot, se convierte a elementos y solo admite enlaces `http(s)`;
  - la CSP sin `unsafe-inline` para scripts bloquea cualquier `javascript:`.
- **Ficheros descargados:** nombre saneado (`[A-Za-z0-9._-]`), siempre dentro de la carpeta Descargas y sin sobrescribir otro.
- **Importación en la web** (Pases Calendados): solo acepta el formato `rdr-coding/web-1`, de 2 MB como mucho, y solo coge los campos que usa.

### 5.9 Cadena de suministro
- **En tiempo de ejecución, ninguna dependencia externa:**
  - Python, solo librería estándar;
  - el plugin, sin `node_modules`;
  - la interfaz trae Preact + htm y las fuentes dentro, con su **huella SHA-256** en `web/vendor/LICENCIAS.txt`, que la prueba `test_terceros_sin_cambios` comprueba. `.gitattributes` impide que git cambie sus saltos de línea en Windows, así que el fichero empaquetado es byte a byte el revisado.
- La CI (`.github/workflows/monitor-pases.yml`):
  - fija las acciones de terceros **por commit**, no por etiqueta;
  - usa versiones fijas de `pyinstaller==6.11.1` y `@vscode/vsce@3.2.1`;
  - pasa las pruebas en Windows con Python 3.8, el mínimo, antes de publicar.
- El `.vsix` es un zip: se puede inspeccionar entero y coincide con este repositorio (`vscode/motor/` es la copia que hace `empaquetar.js`).

## 6. Riesgos residuales

| Riesgo | Mitigación | Recomendación |
|---|---|---|
| Mientras se inicia sesión en Jira con el navegador, el puerto de DevTools (aleatorio, en `127.0.0.1`) es accesible para otro proceso de la **misma máquina**, que podría leer cookies de ese perfil | Perfil propio de la app (no el del usuario), puerto aleatorio, solo durante el inicio de sesión y el navegador se cierra al terminar | En una VDI multiusuario, usar un **token personal de Jira** en vez del navegador (Ajustes → Jira) |
| Copilot envía código y contexto al servicio de GitHub Copilot | Solo cuando la persona lo usa; permisos cerrados; nada se sube a GitHub sin revisión | Usar solo con la licencia corporativa de Copilot y según su política |
| Un proceso con la identidad de la persona puede leer su carpeta de datos (`sesion.json`, cachés) | Es el mismo límite que cualquier aplicación de usuario de Windows; los tokens van cifrados con DPAPI | — |
| `MonitorPases.exe` y el `.vsix` no están firmados | El código fuente y la compilación son públicos para la revisión | Firmar con el certificado de la empresa si la homologación lo pide |
| Python de la VDI | Se exige 3.8+; modo aislado | Mantener el Python de la VDI actualizado |

## 7. Permisos que necesita

- **GitHub BBVA:** los de la persona, por Git Credential Manager. Para leer basta lectura de contenido, metadatos, PR y Actions. Solo el push de un cambio aprobado de Copilot necesita escritura en esa rama.
- **Jira:** lectura.
- **Sistema:** ninguno especial. No pide privilegios de administrador, no instala servicios, no toca el registro (solo **lee** el proxy de Internet Settings del usuario) y no abre puertos fuera de `127.0.0.1`.

## 8. Cómo comprobarlo

```bash
cd monitor-pases
python -m unittest discover -s pruebas          # 56 pruebas; las de seguridad:
#  test_seguridad_http                  Host, clave, Origin, path traversal, clave que no se sirve, Content-Length
#  test_sesion_guardada_para_otra_ventana   huella del motor (no confundirlo con el de otro usuario)
#  test_token_solo_a_la_api_de_github_bbva  token solo a su API, redirecciones sin credenciales, solo HTTPS
#  test_copilot_con_permisos_cerrados    sin --allow-all-tools ni opciones libres, entorno filtrado, URL de GitHub BBVA
#  test_xml_sin_entidades                billion laughs y XXE
#  test_curl_sin_token_en_la_linea_de_comandos
#  test_secretos_cifrados_en_disco       DPAPI (en Windows)
#  test_terceros_sin_cambios             huellas de Preact/htm y fuentes; sin innerHTML/eval ni recursos remotos
#  test_descargar_dps_para_la_web        el fichero para la web solo lleva lo permitido; nada a GitHub NFQ
#  test_tokens_no_llegan_a_la_pagina
cd vscode && node empaquetar.js && node prueba-motor.js && node prueba-extension.js
#  prueba-motor: la clave no se sirve; el ping identifica al motor por su huella
#  prueba-extension: un .vscode/settings.json malicioso no cambia el Python; solo comandos de la lista; iframe y CSP
```

## 9. Inventario

| Fichero | Función | Notas de seguridad |
|---|---|---|
| `monitor.py` | Arranque | `chdir` a la carpeta de datos; clave por stdout o fragmento |
| `mp/servidor.py` | Servidor local y API | §5.1 |
| `mp/ghe.py`, `mp/curl.py` | Cliente de GitHub BBVA | §5.4 |
| `mp/jira.py`, `mp/navegador.py` | Jira y su inicio de sesión | §5.4, §5.7 |
| `mp/sesion.py` | Credenciales por Git Credential Manager | |
| `mp/secreto.py` | Cifrado DPAPI | §5.5 |
| `mp/asistente.py` | Copilot CLI | §5.6 |
| `mp/descriptor.py` | Lectura del package descriptor (XML) | §5.8 |
| `mp/exportar.py` | Ficheros para la web | §4, §5.8 |
| `mp/red.py` | Detección del proxy | §5.4 |
| `vscode/extension.js`, `vscode/motor.js` | Plugin | §5.2 |
| `web/` | Interfaz | §5.1, §5.8, §5.9 |
