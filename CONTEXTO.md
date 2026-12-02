# CONTEXTO.md — Traspaso entre conversaciones de Claude

Este fichero es la **memoria de trabajo** del repositorio: lo que una conversación nueva necesita para seguir exactamente donde lo dejó la anterior, sin que se note el cambio. Complementa a `CLAUDE.md` (reglas del repositorio), `PRODUCT.md` y `DESIGN.md` (producto y sistema visual), `TRASPASO.md` (traspaso de la *gestión del hub* a otra persona, que es otra cosa) y a los README de cada parte.

**Al empezar una conversación:** lee este fichero entero antes de responder. **Al terminar un encargo con decisiones nuevas:** actualiza las secciones afectadas (sobre todo «Decisiones», «Pendientes» y «Historial») en el mismo commit.

Última actualización: 2 de diciembre de 2026.

---

## 1. Con quién trabajas y cómo

Trabajas con **Pablo** (NFQ), que gestiona el equipo **RDR-NFQ** en BBVA CIB (Reference Data Repositories, Market Abuse y Comms Surveillance) y mantiene este repositorio: la web del equipo (*hub*), los backends de Apps Script y **RDR Coding**, la app de la VDI.

**Cómo escribe:** mensajes cortos y directos, a menudo con erratas y con capturas. Da por hecho que entiendes la intención: «No funciona bien X», «Quiero añadir Y». Encadena peticiones y a veces añade una nueva a mitad de un encargo: trátala como parte del mismo trabajo.

**Cómo espera que trabajes:**
- **Todo en español**, la interfaz y las respuestas. Respuestas concisas y con frases completas: qué ha cambiado, cómo lo has comprobado y qué le toca hacer a él. Sin jerga interna ni nombres de funciones si no hace falta.
- **Terminar el trabajo:** implementar, probar, subir a `main`, comprobar que la CI y el despliegue pasan y avisar. No dejar nada «a medias» ni pedir permiso para cada paso obvio.
- **Diagnosticar antes de arreglar.** Cuando algo «no funciona», busca la causa real con datos (logs, el Drive, la API, capturas) y explícala en una frase. Ejemplos de esta forma de trabajar:
  - el renombrado de evidencias, que no estaba roto: solo se ejecutaba al consultar;
  - la comparación de DPs con `master`, que estaba abandonada.
- **Preguntar solo si de verdad es ambiguo**, con `AskUserQuestion` y opciones cortas (por ejemplo «¿qué renombramiento?»). Si hay una opción razonable, elígela, dilo y sigue.
- **Cuidar lo visual:** revisa siempre con capturas reales antes de darlo por bueno (ver §9). Le importa mucho que se vea bien en pequeño, que no haya desbordes y que nada «quede raro».
- **Le molesta:** el texto de más, lo vertical y largo, lo duplicado, los enlaces que tienen demasiado peso para lo poco que importan, los procesos lentos o con comprobaciones innecesarias y lo que se queda esperando sin decir nada.
- Cuando él tenga que hacer algo (pegar Apps Script, crear un token, configurar Google), díselo al final con pasos concretos.
- Un turno largo sin decir nada le preocupa: da una línea de estado de vez en cuando («Estoy con X; me falta Y»).

**Seguridad (palabras suyas, innegociable):**
- **En el repositorio (público) no va código ni configuración de BBVA** (properties, Control-M, código de sus repos). Sí pueden ir los logos, los seguimientos, los correos y lo que es público o interno del equipo (palabras suyas).
- «Muy importante que no salga información hacia fuera de la VPN de BBVA».
- **RDR Coding no se conecta a ningún GitHub de NFQ** («NO QUIERO QUE se conecte desde BBVA a un github de NFQ»). Lo que usa la web se **descarga** en la VDI y se importa en la web; «SOLO INFO QUE SE USE EN LA WEB se debe descargar»: DP, repo corto, release, feature y nombre, tipo, subida y DP de cada componente.
- Nunca código, diffs ni datos reales de BBVA en los repositorios (salvo `monitor-pases/config-equipo.json`); la demo usa datos inventados.
- Los diagnósticos que salen de la VDI no llevan contenido: solo nombres de etiquetas y cifras.
- Si ves datos reales (por ejemplo en un fichero descargado de RDR Coding o en el antiguo `rd-s-nfq/pases-datos`, que ya no se usa), no los copies en el chat ni en commits.

---

## 2. Git, entrega y CI

- **Siempre a `main`** (decisión del equipo, CLAUDE.md §9) y también a la rama de la sesión: `git fetch origin main && git merge --no-edit origin/main`, luego `git push origin HEAD:main` y `git push origin HEAD:<rama>`. Nunca `--force`. Los commits «Equipo: actualización desde la web» los hace `/equipo-gestion`: se integran con merge.
- **Mensajes de commit** en español: título «Área: qué cambia» y un cuerpo que explique el porqué. Terminan con las líneas de atribución que indique la sesión.
- **Tras cada push:** programa con `send_later` (7–8 min) una comprobación de la CI con `gh api repos/<owner>/team-hub/actions/runs?head_sha=<HEAD>`. Si falla, lee los logs (`gh api .../actions/jobs/<id>/logs`) y arréglalo. Si pasa, avisa en una línea. No uses `sleep` para esperar.
- Workflows:
  - `deploy.yml`: la web en GitHub Pages en cada push.
  - `apps-script.yml`: ejecuta `node apps-script/comprobar.mjs`.
  - `monitor-pases.yml`: empaqueta y publica RDR Coding si se toca `monitor-pases/`.
- **GitHub solo por `gh api` (REST).** El MCP de GitHub ya no existe, y `gh pr` y `gh issue` no funcionan.

### Cambio de organización (hecho el 2 de diciembre)
El repositorio y `pases-datos` pasaron de **`rdr-nfq`** a **`rd-s-nfq`** (`rd-s-nfq/team-hub` y `rd-s-nfq/pases-datos`). La web queda en **`https://rd-s-nfq.github.io/team-hub/`**. Se actualizaron todas las referencias en el commit `b2d32e5`: web, Apps Script, RDR Coding (también el workflow y los enlaces del `.vsix`/`.exe`), CLAUDE.md, TRASPASO.md, los README y `old/index.html`. Desde **RDR Coding 2.7.2**, un `config.json` personal que aún apunte a `rdr-nfq/...` se pasa solo a `rd-s-nfq/...` al arrancar (`Config.__init__` en `mp/config.py`, con su prueba). La CI de ese commit pasó entera (web, Apps Script, `.vsix` y `.exe`).

Lo que queda del cambio:
- **Google: hecho (2 dic).** El cliente OAuth de la web (client id en `AuthGate.jsx`) ya tiene el origen `https://rd-s-nfq.github.io` y el inicio de sesión funciona. GitHub Pages no redirige la URL antigua.
- **Apps Script:** pegar todos los `.gs` que cambió la migración y hacer **Nueva versión** (ver §6). Mientras un fichero no esté pegado, sigue leyendo de la URL antigua, que ya no responde (por eso Gestión de equipo falló con «Dirección no disponible: https://api.github.com/repos/rdr-nfq/team-hub/...» hasta que se pegó `equipo/Codigo_Equipo.gs` el 2 dic).
- **Tokens:** `GITHUB_TOKEN` sigue valiendo tras el cambio (Gestión de equipo volvió a guardar el 2 dic, commit `4a86a6c`).
- Una sesión cuyo repositorio sea `rdr-nfq/team-hub` no puede añadir `rd-s-nfq/team-hub`, porque los dos se llaman `team-hub`. Trabaja siempre en una sesión abierta con **`rd-s-nfq/team-hub`**.
- Las únicas menciones a `rdr-nfq` que quedan son a propósito: la migración de `mp/config.py`, su prueba y este fichero (más la copia generada `monitor-pases/vscode/motor/`, en `.gitignore`).

---

## 3. Mapa del repositorio

| Carpeta | Qué es | Más detalle |
|---|---|---|
| `beyond-the-grid/` | La web del hub: Next.js estático, `basePath: /team-hub`, GitHub Pages. | `beyond-the-grid/README.md`, `PRODUCT.md`, `DESIGN.md` |
| `apps-script/` | **Un solo proyecto** de Apps Script con una carpeta por app; `_comun/Hub.gs` reparte por `?app=`. | `apps-script/README.md`, CLAUDE.md §8 |
| `monitor-pases/` | **RDR Coding** (antes «Monitor de pases»): app de la VDI que se reparte como plugin de VS Code. | `monitor-pases/README.md`, `web/manual.md`, CLAUDE.md §10 |
| `.claude-knowledge/` | Marca BBVA × NFQ para presentaciones (tokens, logos, 171 iconos, manual). | CLAUDE.md §1–7 |
| `.claude/` | Skills (Impeccable, etc.), agentes y ajustes del proyecto. | — |
| `.impeccable/` | Críticas de Impeccable guardadas, `design.json` y `surfaces/`. | §5 |
| `docs/logo-rdr-coding/` | Páginas con la exploración del logo de RDR Coding (ver §7.6). | — |
| `inbox/`, `outbox/`, `old/` | Material antiguo. No se desarrolla ahí. | — |

---

## 4. La web (`beyond-the-grid/`)

- **Stack:** Next.js (export estático a `out/`), React y Tailwind. Las fuentes son Source Serif 4 (titulares) y Lato. Los colores BBVA son variables CSS por tema: `text-sand`, `text-serene`, `bg-midnight`… cambian entre oscuro y claro; Electric `#001391` es fijo. `lib/palette.js` tiene los hex y `lib/theme.js` tiene `useAccentMap()` para usar un acento como texto legible en tema claro.
- **Compilar:** `cd beyond-the-grid && npx next build` (dos o tres minutos). No hay ESLint configurado; la compilación hace de comprobación.
- **Acceso:** `components/chrome/AuthGate.jsx`. Google Sign-In y la lista de `public/equipo/equipo.json` con **dos listas separadas**: `team` (id, nombre, email, emailBBVA, track, coordinador, equipos, equipoTR, activo, **sinCorreos**) y **`consulta`** (id, nombre, email: solo Formación). Ese JSON lo edita `/equipo-gestion` a través del Apps Script `equipo` con `GITHUB_TOKEN`.
- **Gestión de equipo** (`components/coordinacion/EquipoGestionRoute.jsx`, rehecha el 2 dic): pestañas **Equipo** y **Consulta** con buscador. Equipo es una lista compacta agrupada por equipo principal (correo, «+MA/+CS» con sus otros equipos, track); al desplegar a alguien se edita toda su configuración. Consulta tiene solo nombre y correo de NFQ y **«Añadir en bloque»** (pegar una lista: «Nombre, correo», «Nombre <correo>», dos columnas de Excel o solo el correo; valida dominio NFQ, repetidos y que no esté ya en el equipo). El `id` de consulta (el de los certificados) sale de la parte local del correo. Si el Apps Script es anterior, avisa de que la lista de consulta no se guardó.
- **Secciones:** `lib/seccion.js` define Equipo (Time Report, Vacaciones, Guardias, Comidas, Retro), Proyectos (Pases Calendados, Recursos), Formación (HUB Formativo, Welcome Packs) y Gestión (solo coordinación). La portada es `components/hub/BentoHub.jsx` y las baldosas, `components/hub/Baldosa.jsx`.
- **Roles:**
  - `coordinador`: ve Gestión. Esas páginas están envueltas en `components/coordinacion/SoloCoordinacion.jsx`.
  - **Lista `consulta`** (antes el campo `soloConsulta` del equipo, que nadie usaba y se quitó de la edición): solo entra en Formación (`AuthGate` la carga detrás del equipo con `soloConsulta`; `consultaDe()`/`personasFormacion()` en `lib/equipos.js`). Sale en el progreso de Formación y en los certificados de `public/formacion/*.html`, y en ningún backend (ni correos, ni TR, ni vacaciones). Equipo y Proyectos se le ven atenuados con «Bloqueado · solo consulta» en la portada, sus pestañas no salen en la cabecera y por URL salen bloqueadas (`components/chrome/GuardaConsulta.jsx`, `bloqueada()` en `lib/seccion.js`). No es compatible con coordinador. **Los backends no lo comprueban:** el bloqueo es solo de la web.
  - `sinCorreos`: no recibe ningún correo del hub (ver §6). El resto de la web le funciona igual.
- **Enlaces:** `public/links/links.json` es la fuente única. `hubBackend` es la URL `/exec` del proyecto de Apps Script; las claves `*Backend` llevan `app`. También están las carpetas de evidencias por equipo, `pasesSheet`, etc.
- **Soporte:** «¿Ves algo incorrecto? rd.surveillance-support@nfq.es» va en el pie de todas las páginas y en la pantalla de acceso (`lib/soporte.js`; el asunto lleva la página). Las formaciones en HTML de `public/formacion/*.html` **no** lo llevan todavía.
- **Recursos** (`/recursos`: Process Explorer, Mapa de flujos y Properties GSProcess): **los datos son de BBVA (Control-M y properties) y NO están en el repositorio** (que es público). El 2 dic se borraron del historial con `git filter-repo`: se reescribieron `main` y la rama de la sesión (force push con permiso de Pablo), así que **cambiaron los SHA de todos los commits** anteriores. Cada persona carga los `.json` desde la carpeta privada del equipo y quedan solo en su navegador (IndexedDB; `lib/datosLocales.js`, `components/recursos/CargarDatos.jsx`). `.gitignore` impide volver a subirlos (`beyond-the-grid/data/`, `public/recursos/*.json`); `scripts/build-clasificacion.py` funciona en local con ellos.
- **Pases Calendados** (`components/pases/`): hoja de preparación (`HojaPase.jsx`) con paquetes (DPs), orden de ejecución, checks y fases. El backend es `apps-script/pases/`. Tiene el botón **«Importar DPs»** (ver §8).
- **Time Report** (`components/timereport/`):
  - los tres equipos tienen datos y carpetas de evidencias separados;
  - las evidencias van en `<raíz>/<Año>/<MM. Mes>/<n>_Quincena_<Mes><Año>` y se renombran a «TR 16 - 30 Noviembre 2026. Nombre.pdf»;
  - **el aviso de evidencias sale el primer día laborable (Madrid) de la quincena siguiente: el 1 y el 16, o el siguiente laborable** (9 h a todos; 11/13/15/17 h a quien falte). Hasta el 2 de diciembre salía desde el 2; Pablo lo corrigió. La web (`hoyTR` en `model.js`) sigue mostrando la quincena cerrada hasta ese día incluido;
  - el renombrado lo hace el backend al consultar el estado: cuando coordinación abre las evidencias de un equipo, con los avisos de las 11/13/15/17 h y, desde el 1 de diciembre, cuando la persona carga o vuelve a Mi Time Report (`miEvidencia`);
  - las carpetas raíz están en una **unidad compartida**, así que los ficheros no tienen propietario personal: un fichero sin el nombre de la persona sale «sin identificar».
- **Welcome pack de RDR:** `components/queesrdr/`, ruta `/que-es-rdr`, en formato deck de diapositivas.
  - SCIs (`SeccionDetalle.jsx`, `detalle-10` y `detalle-11`): rehechas en horizontal y sin duplicar.
  - «Caída de una operación» (`SeccionEcosistema.jsx`, `ecosistema-2`): diagrama SVG con Murex (Front), ESB, RDR y Calypso (Back), pasos 1–5 y tres relaciones que se pueden resaltar: Front → RDR, Front → Back y Back → RDR.

---

## 5. Diseño y el flujo con Impeccable

- **Fuentes de verdad:**
  - `PRODUCT.md`: qué es el hub y para quién.
  - `DESIGN.md`: el sistema visual tras el rediseño de octubre (colores, tipografía, componentes, la barra Electric, las secciones por color).
  - `.impeccable/design.json` y `.impeccable/surfaces/`.
- **Reglas BBVA (CLAUDE.md §4):**
  - sin negro puro;
  - fondos Sand, Serene, Electric o Midnight;
  - texto sobre un acento, siempre en Electric `#001391`;
  - texto sobre claro, en Electric o Midnight;
  - solo los 171 iconos oficiales (`components/iconosBBVA.jsx`, que ya trae los más usados);
  - NFQ en el pie («Hecho por»), más pequeño que BBVA.
- **Tema claro:**
  - un acento usado como texto pasa por `useAccentMap()`;
  - los fondos y bordes tintados usan el hex original con `rgba()`;
  - las clases `text-lime`, `text-canary`… ya cambian solas.
  - Cuidado con un número o texto en Electric sobre algo que en claro se vuelve azul: en claro va en Sand (ver `SeccionEcosistema.jsx`).
- **Skill:** `/impeccable`, en `.claude/skills/impeccable`. Pablo la invoca con un subcomando, por ejemplo `/impeccable critique Guardias (/guardias y /guardias-gestion)`. La skill pide ejecutar `impeccable context` al empezar y leer `reference/craft-floor.md` antes de tocar la interfaz.
- **El flujo que se ha seguido para cada rediseño** (portada, Time Report, Vacaciones, Pases, Guardias, Comidas):
  1. **Crítica de la página actual** con Impeccable. Se puntúa sobre 40 y se guarda en `.impeccable/critique/<fecha>__<página>.md`, en un commit «snapshot del critique (N/40)».
  2. **Opciones de diseño** como artefacto de tipo *Design* llamado «<Página> · opciones». Pablo elige una o pide mezclas.
  3. **Prototipo** de la opción elegida como artefacto *web page* («Prototipo <Página>» o «<Página>»).
  4. **Crítica del prototipo** (se guarda igual) y sus correcciones.
  5. **Implementación en el repositorio**, más una revisión de acabado (agente `impeccable-finish-reviewer`) y las correcciones que salgan.
  6. Las capturas de revisión **no** se suben (están excluidas del repositorio).
- Para cambios pequeños (una diapositiva, un ajuste) no hace falta el flujo entero: se implementa y se revisa con capturas.

---

## 6. Apps Script (`apps-script/`)

- **Un solo proyecto** (CLAUDE.md §8). Antes de subir, ejecuta `node apps-script/comprobar.mjs`: sintaxis, globales repetidos, reparto y disparadores. Ningún nombre global puede repetirse entre carpetas.
- **Después de cada cambio, Pablo tiene que** pegar los ficheros tocados en el proyecto único y hacer **Nueva versión** de la implementación existente. La URL `/exec` no cambia. **Díselo siempre, con la lista de ficheros.**
- **Propiedades del script:** ver la tabla en `apps-script/README.md`. Las más recientes son:
  - `PASES_DATOS_TOKEN`: **ya no se usa** (desde el 2 dic los DPs se importan desde fichero); si existe, se puede borrar.
  - `GITHUB_TOKEN` y `CLAVE_EQUIPO`: Gestión de equipo.
- **Correo:**
  - `_comun/Correo.gs` envía todo con `_correoEnviar`, que filtra a quien tiene `sinCorreos: true` en `equipo.json` (`_hubConCorreo`, caché de 10 minutos; si no puede leer el JSON, no filtra).
  - Guardias también filtra.
  - **Remitente: SIEMPRE `rd.surveillance@nfq.es`** (`CORREO_REMITENTE` en `Correo.gs`; la propiedad del script del mismo nombre manda si existe). **Todos** los correos del hub salen por `Correo.gs`: `_correoEnviar` (uno por persona), `_correoEnviarJunto` (uno con todos en el Para: Guardias) y `_correoUno` (Pases, al buzón de BBVA; antes salía de `noreply@nfq.es`). No queda ningún `GmailApp.sendEmail`/`MailApp.sendEmail` fuera de `Correo.gs`. **Pablo no quiere que salgan desde su cuenta:** si el grupo no está verificado en «Enviar como», no se envía y el motivo queda en el registro (Guardias lo enseña en la web; Pases reintenta en la siguiente pasada). Solo con la propiedad `CORREO_REMITENTE = cuenta` saldrían desde la cuenta. Historia: el 2 dic `rdr.surveillance@nfq.es` dejó de funcionar (Gmail rebotaba «Ya no tienes acceso a…» y el destinatario no recibía nada). La verificación del alias nuevo no le llegaba al grupo (probable: el grupo no admite correo externo; ver respuesta del 2 dic: «Quién puede publicar» temporalmente abierto + moderar no miembros, o que el administrador de Workspace lo añada).
  - Los avisos de Pases van a un buzón de grupo de BBVA (`desarrollos.nfq.rdr.group@bbva.com`), y ahí no se puede filtrar por persona.
- **Ficheros que Pablo puede no haber pegado aún.** Desde el 30 de noviembre cambiaron:
  - `pases/RdrCoding_Pases.gs` (nuevo) y `pases/Codigo_Pases.gs`;
  - `_comun/Correo.gs` y `_comun/Hub.gs`;
  - `guardias/Codigo_Guardias.gs`;
  - `timereport/Codigo_TimeReport.gs`.

  La migración a `rd-s-nfq` tocó además:
  - `comidas/Comidas_Recordatorios.gs`;
  - `equipo/Codigo_Equipo.gs` (y otra vez el 2 dic por la lista de consulta);
  - `preferencias/Codigo_Preferencias.gs`;
  - `seguimiento/Codigo_Seguimiento.gs`;
  - `vacaciones/Codigo_Vacaciones.gs`.

  Lo más seguro es pegar **todo** `apps-script/` y hacer una sola **Nueva versión**. Pregúntale si ya está hecho.

---

## 7. RDR Coding (`monitor-pases/`)

Versión: **2.9.0** (2 dic: endurecimiento de seguridad para la **homologación de ciberseguridad de BBVA**; 2.8.0: sin GitHub NFQ, descargas para la web y componentes de los proyectos). La release fija `monitor-pases` tiene tres ficheros:
- `RDR-Coding-<versión>.vsix`, con la versión en el nombre;
- `MonitorPases.vsix`, el mismo, para el enlace fijo;
- `MonitorPases.exe`.

Los identificadores internos (`monitorPases.*`, `monitor-pases/`, `MonitorPases.*`) se mantienen para no romper instalaciones.

### 7.1 Qué es
- Una app que corre **dentro de la VDI de BBVA** como plugin de VS Code.
- El motor es Python, solo librería estándar, 3.8 o superior; usa el Python de la VDI. La interfaz va en un panel con Preact y htm, y **nada se descarga de internet**.
- Lee GitHub BBVA (`bbva.ghe.com`, organización `free`, repositorios con `props.uuaa:KYTL0000`, más de 150) y Jira de BBVA. Sigue ramas, commits, PRs, Actions y **DPs por release**, y genera el `.json` del pase.
- **No se conecta a ningún GitHub de NFQ.** Descarga para la web (Descargas de la VDI, formato `rdr-coding/web-1`, `mp/exportar.py`): cada DP, los componentes de un proyecto y el pase.
- Tiene asistentes con Copilot (`gh copilot`) y un manual interactivo (F1).

### 7.2 Decisiones tomadas (no volver a discutirlas)
- **Producción es siempre `main`** en los repositorios de GitHub BBVA, aunque exista una `master` antigua. Solo manda `basesRepo` si se fija a mano para un repositorio. Comparar con `master` hacía salir componentes de más.
- **DP frente a producción:** comparación de GitHub `main...DP`, comprobación de contenido (lo idéntico a producción no cuenta) y comparación al revés (hotfix que no ha bajado a la release). Mientras el DP no está en producción se recalcula; cuando entra, se congela.
- **Package descriptor** (objetos-gs, `PackageDescription.xml` o `PackageDescriptor.xml` en la raíz):
  - el DP **solo instala lo que nombra la sección `<Tasks>`** (por ejemplo `<deployGSP name="X.gsp" src="…">`);
  - `<Locations>` no cuenta;
  - lo demás sale como «no se instala» y la app dice qué otro DP lo instala.
- **`build.properties`** (solo en objetos-gs) lleva el **número del paquete de GoldenSource**, que **no** es el DP: el DP es común a todos los repositorios. La app avisa si el número no cambia frente a producción.
- **Comparador de `.gsp`:** ignora el orden, los espacios y saltos de línea, y los ids, fechas y versiones generados. Cuenta solo los cambios reales.
- **Jira:**
  - sin comprobaciones de sesión en segundo plano;
  - tres opciones: abrir el último navegador usado (por defecto), **Copiar enlace** y **Navegador nuevo**;
  - Chrome primero y Edge si no;
  - la sesión se recoge del perfil del navegador de la app por DevTools.
- **Proxy (2.7.1):** si Python no llega a GitHub BBVA o a Jira, `mp/red.py` prueba el proxy de Git, las variables de entorno, el del registro de Windows y los proxies que nombra el PAC, y guarda el que contesta. En Jira, `directo` significa sin proxy. Si hay sesión en el navegador pero no hay red desde la app, lo dice en vez de esperar.
- **Sin GitHub NFQ (2.8.0):** quitado entero (sesión, Ajustes, publicación de DPs y pases, `proyectos-nfq.json`, diagnósticos a `pases-datos`). Un `config.json` con la sección `nfq` la pierde al arrancar. Los diagnósticos (Jira y descriptor) se **descargan**. Los proyectos «de NFQ» se marcan igual, pero se guardan solo en la VDI.
- **Descargas para la web:** se guardan en `%USERPROFILE%\Downloads` (con `MONITOR_PASES_DIR`, en `<datos>/descargas`) y se abre el Explorador con el fichero; desde el iframe del panel de VS Code un `<a download>` no es fiable. Solo lleva lo que usa la web: grupos `{tipo, titulo, cod, repo (corto), release, feature, nombre, componentes: [{nom, tipo, subida, cod, resp}]}`.
- **Componentes de un proyecto** (ficha del proyecto): commits de las ramas del proyecto y los que citan la feature o sus historias (sin merges; máximo 400 commits, ficheros por `diffs.commit`, con caché). De cada componente, el **último DP** (el más reciente que instala alguno de sus ficheros); «sin DP» si ninguno. Los ya en producción no salen ni se descargan salvo que se marque.
- **Nombre y marca:**
  - «RDR Coding», con «by NFQ».
  - El logo es el chip **C1**: chip con «RDR» en trazos, sin `</>`.
  - En la cabecera va solo el chip, grande, sin fondo ni borde.
  - Se genera todo con `NODE_PATH=$(npm root -g) node monitor-pases/build/logo.js`.

### 7.2 bis Seguridad (homologación de BBVA, 2.9.0)
Pablo lo manda a homologar oficialmente: **«debe ser lo más seguro posible dentro del entorno de BBVA»**. Todo está en `monitor-pases/SEGURIDAD.md`, que se mantiene al día con cada cambio, y CLAUDE.md §10 lista las reglas que no se rompen. Lo que se cambió en la auditoría del 2 dic:
- **La clave de sesión ya no se sirve en `index.html`.** En una VDI multiusuario, otro usuario la habría leído. Ahora la recibe el plugin por la salida del motor y el navegador en `#clave=…`; queda en `sesion.json`, en la carpeta de datos. `/ping` da su huella para no confundir el motor con el de otro usuario.
- **Plugin:** `monitorPases.python` y `puerto` con `scope: machine`, y solo se leen de los Ajustes de usuario (un `.vscode/settings.json` de un repositorio ya no puede cambiar qué Python se ejecuta). Además:
  - Python en modo aislado (`-I -B -X utf8`);
  - la barra lateral solo reenvía comandos `monitorPases.*` de una lista;
  - `frame-src` solo el motor;
  - sin `clipboard-read`.
- **Copilot:** fuera «permitir comandos» (`--allow-all-tools`), «opciones extra», `urlRepo` y la instalación por npm desde la app. El entorno solo admite variables de proxy y certificados. Clon y push solo a `https://<GitHub BBVA>/<org>/<repo>.git`.
- **Red:** el token solo va al origen de la API; las redirecciones a otro servidor van sin `Authorization` ni `Cookie`; credenciales solo por HTTPS (salvo `127.0.0.1`). Con curl:
  - token en fichero temporal y no en la línea de comandos;
  - `--proto =https`;
  - revocación *best effort*;
  - el curl de System32.
- **Secretos en disco cifrados con DPAPI** (`mp/secreto.py`).
- **XML** del descriptor con expat sin DTD ni entidades.
- **Arranque:** `chdir` a la carpeta de datos, para no ejecutar un git o curl plantado.
- **Cadena de suministro:** acciones de la CI fijadas por commit, y huellas SHA-256 de Preact/htm y fuentes comprobadas por una prueba.
- Riesgo residual documentado: el puerto de DevTools durante el inicio de sesión en Jira con el navegador (alternativa: token de Jira). Los binarios no van firmados.

### 7.3 Pruebas antes de subir
```bash
cd monitor-pases && python3 -m unittest discover -s pruebas      # ~50 pruebas, GitHub simulado
cd vscode && node empaquetar.js && node prueba-motor.js && node prueba-extension.js
```
Sube `VERSION` en `mp/__init__.py`: es también la versión del plugin. Borra los `.vsix` locales viejos de `vscode/` (están en `.gitignore`). Tras el push, comprueba que `monitor-pases.yml` publica el `.vsix` nuevo.

### 7.4 Probar la interfaz en modo demo
`MONITOR_PASES_DIR=<scratch> python3 monitor.py --demo --sin-navegador --puerto 8777`. Para pasar la pantalla de entrada sin Jira, Playwright intercepta `/api/sesion` y pone `jira.estado = "iniciada"`. Las llamadas a la API llevan la cabecera `X-Monitor-Clave`, así que desde la página se usa `import('/comun.js')` y su `api()`.

### 7.5 Integraciones
- Ficheros para la web (`mp/exportar.py`): `POST /api/dp/descargar` (uno o varios DPs), `/api/proyecto/componentes` y `/api/proyecto/descargar`, `/api/pase/descargar`. `rd-s-nfq/pases-datos` ya no se usa (se puede archivar).
- Vista **Pase** de la app: propone componentes por feature. **Añadir DP** (2.7.0) mete los componentes de un DP concreto. «Guardar» lo deja en la VDI; «Descargar para la web», en Descargas.

### 7.6 Exploración del logo
`docs/logo-rdr-coding/` contiene las páginas de opciones que se le enseñaron. Ábrelas en un navegador. Recorrido de sus respuestas:
1. Le gustó «el nodo», pero quería algo más cercano a la D y con nombre propio.
2. La «R» sola, no.
3. Las referencias a repositorios o bases de datos no le convencieron.
4. Jugar con las letras RDR, sí: le gustaron Z, AA y AB.
5. **B8** le encantó, pero sin `</>`.
6. Eligió **C1**, que es la que está aplicada.

---

## 8. Pases Calendados ↔ RDR Coding

Desde el 2 de diciembre (RDR Coding 2.8.0) **no hay ninguna conexión** entre la VDI y un GitHub de NFQ:
- **En RDR Coding** se descarga lo que hace falta (§7.2): un DP, los componentes de un proyecto o el pase.
- **En la web**, botón **«Importar DPs»** en la hoja del pase (`HojaPase.jsx`, `DlgRdr`): se eligen uno o varios `.json` (o se arrastran). Valida el formato `rdr-coding/web-1` y solo coge nom/tipo/subida/cod/resp. Al importar:
  - eliges componentes y proyecto (existente o nuevo; se propone por la feature o el nombre);
  - lo que ya está en el pase sale marcado; un componente que viene en dos ficheros (DP y proyecto) solo se marca la primera vez («También en…»);
  - los DPs nuevos entran en el orden antes del arranque;
  - se valida el tipo, la subida y el *schema* del código.
- Ya no hay backend para esto: se borró `apps-script/pases/RdrCoding_Pases.gs` (y sus acciones) y `PASES_DATOS_TOKEN` sobra.
- Probado con ficheros reales de la demo y un backend simulado (llega `agregarComponentes` con los componentes elegidos).

---

## 9. Cómo comprobar lo visual (recetas)

- **Servir la web compilada:**
  ```bash
  mkdir -p <scratch>/sitio && ln -sfn $PWD/beyond-the-grid/out <scratch>/sitio/team-hub
  (cd <scratch>/sitio && python3 -m http.server 8931 &)
  ```
  Abre `http://127.0.0.1:8931/team-hub/`.
- **Entrar sin Google** (Playwright, `NODE_PATH=$(npm root -g)`): en `addInitScript`, `localStorage.setItem('rdr_auth_email', <email de un miembro de out/equipo/equipo.json>)` y `sessionStorage.setItem('rdr_splash_visto','1')`. El tema claro se pone con `localStorage.setItem('rdr_theme','light')`. Para simular un rol, intercepta `**/equipo/equipo.json` y modifica el miembro (por ejemplo `soloConsulta: true`).
- **Backend simulado:** intercepta `/script\.google\.com/` y responde `{status:"ok", data:…}` según `body.action`.
- **Deck del welcome pack:** cada diapositiva es un `id` (`detalle-10`, `ecosistema-2`…): `locator('#id').scrollIntoViewIfNeeded()` y una captura del elemento a 1440×900. Debe caber sin meterse bajo la barra de navegación de abajo.
- **Tamaños a revisar:** 1440×900 en oscuro y en claro, y móvil a 390×844. Mira las capturas antes de dar nada por terminado.
- **Drive** (evidencias, carpetas): con el conector de Google Drive se pueden ver metadatos y nombres para diagnosticar. Hazlo solo para eso.

---

## 10. Pendientes y preguntas abiertas

**Le toca a Pablo:**
00. **Terminar la limpieza del historial** (la sesión no puede tocar otras ramas ni etiquetas). En GitHub:
  - borrar las ramas `claude/determined-hopper-2stp5m`, `claude/project-thread-66nc5h` y `claude/web-repo-analysis-3efg9r`;
  - (hecho el 2 dic: la release `monitor-pases` se volvió a crear sobre el historial limpio; el workflow la publica como *Latest*, si no GitHub solo enseña la etiqueta en la portada);
  - pedir a GitHub Support que purgue la PR #1 y las vistas en caché de los commits antiguos;
  - volver a clonar el repositorio en su equipo (los clones antiguos tienen el historial viejo).
0. **Urgente:** hasta que `rd.surveillance@nfq.es` esté verificado en «Enviar como» de su Gmail **no sale ningún correo del hub** (ver §6). Luego: quitar `rdr.surveillance@nfq.es`, borrar o cambiar la propiedad `CORREO_REMITENTE` si existe, pegar `_comun/Correo.gs`, `guardias/Codigo_Guardias.gs`, `pases/Avisos_Pases.gs`, `pases/Codigo_Pases.gs`, `comidas/Comidas_Recordatorios.gs` y `vacaciones/Codigo_Vacaciones.gs` + **Nueva versión**, y ejecutar `probarRemitente` (solo le llega a él).
1. Pegar en el Apps Script los ficheros de §6 (mejor todo `apps-script/`) y hacer **Nueva versión**. **Imprescindible `equipo/Codigo_Equipo.gs` (2 dic, lista de consulta)**: sin él la lista de consulta no se guarda (la web avisa). El 2 dic pegó al menos `equipo/Codigo_Equipo.gs` (Gestión de equipo ya guarda); falta confirmar el resto y `timereport/Codigo_TimeReport.gs` con el aviso del día 1.
2. Pegar también `pases/Codigo_Pases.gs` y `_comun/Hub.gs` (2 dic, sin «Traer de RDR Coding») y **borrar `pases/RdrCoding_Pases.gs` del proyecto**. Si existe la propiedad `PASES_DATOS_TOKEN`, borrarla. El repositorio `rd-s-nfq/pases-datos` ya no se usa: archivarlo o borrarlo cuando quiera.
3. Instalar RDR Coding 2.9.0 en la VDI (y que lo instale el equipo).
4. Homologación: entregar `monitor-pases/SEGURIDAD.md` junto con el `.vsix`. Si piden firma de código, hace falta el certificado de la empresa.

**Te toca a ti:** nada abierto. (Comprobado el 2 dic: el despliegue de la web de `b2d32e5` y la release de RDR Coding 2.7.2 pasaron en `rd-s-nfq/team-hub`. `deploy.yml` solo corre si se toca `beyond-the-grid/`.)

**Preguntas abiertas a Pablo (no bloquean):**
- La clave exacta del número de paquete en `build.properties`. La app la detecta, pero no está confirmada.
- Si `DP-KYTL-4628` sale ya con sus 2 componentes. Si no, que descargue el diagnóstico sin contenido desde la app y lo mande.
- Si una compañera con problemas de red (GitHub BBVA «No se encuentra el servidor», Jira no se recoge) queda resuelta con la 2.7.1. Si no, pedir la salida de `git config --get http.proxy` o el proxy de Windows y ponerlo en Ajustes → Conexión.
- Si quiere el correo de soporte también en las formaciones HTML (`public/formacion/*.html`), en su última diapositiva.
- Si la lista de consulta debe bloquearse también en los backends de la sección Equipo (hoy el bloqueo es solo de la web).

---

## 11. Historial reciente (lo último primero)

- **2 dic** · Repositorio limpio de datos de BBVA (Control-M, properties): fuera de la web y del historial; Recursos los carga en el navegador · RDR Coding 2.9.0: auditoría y endurecimiento de seguridad para la homologación (SEGURIDAD.md) · RDR Coding 2.8.0: sin GitHub NFQ, descargas para la web (DP, componentes del proyecto y pase) y «Importar DPs» en Pases Calendados; componentes de cada proyecto por los commits de sus historias (último DP) · Correo: todo sale de `rd.surveillance@nfq.es` · Gestión de equipo rehecha: lista compacta por equipo principal y lista de consulta (solo Formación) con alta en bloque · Time Report: el aviso de evidencias pasa del día 2 al 1 (primer día de la quincena siguiente) · Migración a `rd-s-nfq` y RDR Coding 2.7.2 (CI y release comprobadas) · Traspaso en CONTEXTO.md · Correo de soporte en el pie y en el acceso · Welcome pack: SCIs y caída de operación · RDR Coding 2.7.1 (proxy automático; Jira no se queda esperando).
- **1 dic** · Time Report: las evidencias se renombran al volver a Mi Time Report. En Market Abuse y Comms se quedaban sin renombrar porque nadie consultaba su estado.
- **30 nov** · Pases Calendados ← RDR Coding · «Solo consulta» · «Sin correos» · RDR Coding 2.6.2 y 2.6.3 (producción = `main`; versión en el nombre del `.vsix`) · 2.7.0 (Añadir DP).
- **29 nov** · RDR Coding 2.4–2.6.1: `build.properties` y paquete de GoldenSource, qué DP instala cada fichero, logo C1, panel que se abre al momento, repaso visual, GitHub NFQ en segundo plano y arreglo de Windows al desconectar Jira.
- **28 nov** · Monitor de pases 2.0–2.3: plugin `.vsix` sin ejecutables, package descriptor y comparador de `.gsp`, arreglo de las pestañas infinitas de Jira, icono de la barra lateral, renombrado a RDR Coding.
- **24–25 nov** · Monitor de pases 1.x: app de la VDI, DPs, navegación tipo GitHub, filtros por facetas, Jira con SSO, Copilot y manual.
- **Octubre–noviembre** · Rediseños de la web con Impeccable (portada, Time Report, Vacaciones, Pases, Guardias, Comidas) y mejoras en Pases, Time Report, Vacaciones y Seguimiento.

Para más detalle: `git log --pretty='%ad %s' --date=short`. Los mensajes de commit explican el porqué.

---

## 12. Artefactos en claude.ai (cuenta de Pablo)

Siguen disponibles en cualquier conversación: se listan con la herramienta Artifact (`action: "list"`) y se leen o actualizan por su URL.

| Artefacto | Tipo | URL |
|---|---|---|
| Migración RDR · Propuesta actual vs. propuesta planteada | Slides | https://claude.ai/artifact/TQXRsQv7xEyivpxMDh49wu |
| Migración RDR · Propuesta de planificación | Slides | https://claude.ai/artifact/W87kvtuaCZkb8RCXNnLdtt |
| Monitor de pases (demo) | Web | https://claude.ai/artifact/Fq7Jo8ptddPdSvJ9MpfHG4 |
| Roadmap Modelo de Datos | Web | https://claude.ai/artifact/TQ9mdEZMs1JDDakFNcJtXZ |
| Propuesta de Mejora EFON — Comms Surveillance | Slides | https://claude.ai/artifact/UCLoaw7p2xQFvUXae9KDhi |
| Comidas · opciones / Comidas (prototipo) | Design / Web | https://claude.ai/artifact/8U3bdvWBBGyruYYYw3J9jC · https://claude.ai/artifact/EQ5eyNwLghsLwXHPicbeRq |
| Mis guardias · opciones / Mis guardias | Design / Web | https://claude.ai/artifact/TiNewzy7zr3n5G2oHFpotL · https://claude.ai/artifact/DW9dpoWZzfTR63dHXVun2T |
| Guardias del equipo · opciones / Guardias del equipo | Design / Web | https://claude.ai/artifact/MuNrYToCWfzNscnTLLZZdo · https://claude.ai/artifact/Ph28x1wxjwTLXqNtvuu3F1 |
| Pases Calendados · opciones / Prototipo | Design / Web | https://claude.ai/artifact/Fi1Z1zEtQy7D8WAt2D14aQ · https://claude.ai/artifact/5cELfa2UR6ZmEeHHXNTDWH |
| Vacaciones del equipo · opciones / Prototipo | Design / Web | https://claude.ai/artifact/1Hxmjmk9UyJYdukvE3SFMQ · https://claude.ai/artifact/Jbm18nxE56V6BwCkyAGG5k |

Hay más artefactos antiguos: la lista completa sale con `action: "list"` y su paginación.
