# RDR Coding · by NFQ


*Antes «Monitor de pases». Los identificadores internos (`monitorPases.*`, `monitor-pases/`, `MonitorPases.vsix`) no cambian, para no romper instalaciones ni enlaces.*
App para **la VDI de BBVA**. Te deja ver los repositorios de GitHub BBVA (`bbva.ghe.com`) como en la web de GitHub:
- **Código:** cualquier rama, etiqueta o commit.
- **Historial** de una rama o de un fichero.
- **Pull requests** con su conversación.
- **Diferencias** entre lo que quieras.

Además sigue los **DPs de cada release** (qué componentes lleva cada uno y qué modificaciones), saca los **componentes modificados de cada proyecto** a partir de los commits de sus historias (con su último DP) y prepara el **.json del pase**. **No se conecta a ningún GitHub de NFQ:** lo que necesita la web (DPs y componentes) se **descarga** y se importa en *Pases Calendados → Importar DPs*. Tiene dos asistentes con **Copilot CLI**: uno de consulta y otro que modifica features.

**Es un plugin de VS Code (`MonitorPases.vsix`)**: la app se ve en un panel de VS Code y el motor (Python, solo librería estándar) va dentro del plugin y usa el **Python de la VDI**. No lleva ningún ejecutable. El código vive aquí, en `monitor-pases/` (el plugin, en `monitor-pases/vscode/`). Cada vez que cambia en `main`, GitHub Actions lo empaqueta, lo prueba en Windows y lo publica. También se sigue publicando `MonitorPases.exe` para quien pueda ejecutarlo.

## Instalar el plugin de VS Code

1. Descarga el `.vsix` de la [release «monitor-pases»](https://github.com/rd-s-nfq/team-hub/releases/tag/monitor-pases): **`RDR-Coding-<versión>.vsix`** (la versión en el nombre) o **[MonitorPases.vsix](https://github.com/rd-s-nfq/team-hub/releases/download/monitor-pases/MonitorPases.vsix)**, el mismo fichero con un enlace que no cambia entre versiones.
2. En VS Code: **Extensiones** (`Ctrl+Shift+X`) → **⋯** (arriba a la derecha) → **Instalar desde VSIX…** → elige el fichero. O en una terminal: `code --install-extension RDR-Coding-<versión>.vsix`.
3. Pulsa **RDR Coding** en la barra de estado (abajo a la izquierda) o su icono en la barra lateral. Se abre la app en un panel.
4. La primera vez, **Conectar todo** (GitHub BBVA y Jira). **Jira se abre en Chrome** (Edge si no hay Chrome) desde el plugin: entras con tu usuario de BBVA y la ventana se cierra sola.

Para actualizar, instala el `.vsix` nuevo encima (VS Code pide recargar la ventana).

**Requisitos:** Python 3.8 o superior. El plugin prueba `py -3`, `python` y `python3`; si no lo encuentra, **RDR Coding: Elegir Python…** o el ajuste `monitorPases.python`. Git con Git Credential Manager, como para `git pull`.

**Comandos** (`Ctrl+Shift+P` → «RDR Coding»): *Abrir el monitor*, *Iniciar sesión en Jira (abre Chrome)*, *Actualizar ahora*, *Abrir en el navegador*, *Probar la demo*, *Reiniciar* y *Detener el motor*, *Ver el registro*, *Abrir la carpeta de datos* y *Elegir Python…*.

**Cómo funciona:** el plugin arranca `python monitor.py --vscode --padre <pid de VS Code>` y enseña la app (la misma web) en un panel; el motor solo escucha en `127.0.0.1` y se cierra solo si VS Code se cierra. Si otra ventana de VS Code ya tiene el motor abierto, se usa ese. Los enlaces a GitHub, Jira o Actions se abren en el navegador, el portapapeles lo pone VS Code y el tema claro u oscuro sigue al de VS Code. Datos y sesiones en `%USERPROFILE%\.monitor-pases`, los mismos que con el `.exe`.

## El .exe (si se puede ejecutar)

1. Descarga **[MonitorPases.exe](https://github.com/rd-s-nfq/team-hub/releases/download/monitor-pases/MonitorPases.exe)** y ábrelo con doble clic. Se abre el navegador en `http://127.0.0.1:8765` y **se cierra sola unos segundos después de cerrar su última pestaña**. Si algo falla al arrancar, sale un aviso de Windows y el detalle queda en `monitor.log`, en la carpeta de datos.
2. Para verlo con datos inventados, sin red: `MonitorPases.exe --demo`. Otras opciones: `--puerto 8800`, `--sin-navegador` y `--version`.

> **Si Windows lo bloquea** (ejecutable sin firma; algunos antivirus corporativos lo frenan): usa el plugin de VS Code.

## Inicio de sesión

Para entrar hacen falta las cuentas de **BBVA**: **GitHub BBVA** y **Jira** (obligatorias). Al abrir, la app comprueba sola las sesiones guardadas; si falta alguna, **Conectar todo** abre una tras otra las ventanas de inicio de sesión que falten. Si dentro se pierde Jira, la cabecera ofrece *Conectar Jira*.

La app no tiene inicio de sesión propio. Se la pide a **Git**, que en Windows la gestiona Git Credential Manager: es la misma sesión con la que haces `git pull`.
- **Si ya tienes sesión guardada**, entra directamente.
- **Si no**, al pulsar *Iniciar sesión* se abre la ventana de GitHub en el navegador.
- **La app no guarda el token:** lo tiene en memoria mientras está abierta.

Si tienes varias cuentas en un mismo GitHub, pon tu usuario en *Ajustes → Sesiones*.

**Proxy.** Si la app no llega a GitHub BBVA o a Jira («No se encuentra el servidor», o has entrado en Jira en el navegador y la app no lo recoge), lo normal es que la red salga por un proxy que el navegador conoce y Python no (los PAC de configuración automática no los lee). La app lo busca sola (`mp/red.py`): prueba el proxy de Git (`git config --get http.proxy`), las variables `HTTPS_PROXY`/`HTTP_PROXY`, el de Windows y los que nombra su PAC, contra el propio servidor, y guarda en *Ajustes → Conexión* el primero que contesta. En Jira, `directo` quiere decir sin proxy aunque GitHub BBVA lo lleve.

Si Git no tiene gestor de credenciales (`git config --get credential.helper` sale vacío), puedes poner un **token personal** en Ajustes. Para GitHub BBVA, de solo lectura con *Contents*, *Metadata*, *Pull requests*, *Actions* y *Checks*.

## Qué repositorios mira

Los de la organización **`free`** que cumplen **`props.uuaa:KYTL0000`**: el mismo filtro que en [la web de GHE](https://bbva.ghe.com/orgs/free/repositories?q=props.uuaa%3AKYTL0000). Va en *Ajustes → Conexión → Filtro de repositorios* y admite lo mismo que el buscador de repositorios de la organización.

La app pide a GitHub las propiedades personalizadas de esos repos (UUAA y las demás que tengan) y las usa también para filtrar. Si el GitHub de BBVA no tuviera esa API, usa la búsqueda de repositorios con la misma consulta.

## Qué se ve

| Pestaña | Para qué |
|---|---|
| **Ramas** | Las **releases** (cada una es una subida) y las ramas de cada proyecto. De cada rama: último commit, cuánto le falta para producción, PR, Action y DP. Al pulsar una rama: sus DPs, componentes, commits, ejecuciones, diferencias, código y Copilot. |
| **Actividad** | Línea de tiempo de commits, Actions y DPs. |
| **Commits** | Todos los commits de todos los repositorios, por días. Cada uno con sus diferencias (unificadas o lado a lado) y el fichero entero antes o después. |
| **DPs** | Los DPs agrupados por release. De cada uno: sus **componentes** (tipo y subida), sus features y sus **modificaciones**, es decir, lo que trae frente a producción, fichero a fichero. Cada uno se **descarga** para la web (botón ⤓). |
| **Repos** | Como la web de GitHub. **Código:** árbol de ficheros, buscador de ficheros (tecla `t`) y README en cualquier rama, etiqueta o commit. **Commits:** historial de la rama o de un fichero. **Pull requests:** conversación, revisiones, comentarios en el código, commits y ficheros. **Comparar:** dos referencias. |
| **Copilot** | Asistente de consulta y de modificación (ver abajo). |
| **Pase** | Propone los componentes de las ramas pendientes de producción con su DP; **Añadir DP** mete los componentes de un DP concreto. Revisas el .json y lo guardas o lo **descargas** para la web, que lo importa en *Pases Calendados → Importar DPs*. |
| **Ajustes** | Sesiones, conexión, patrones de ramas, releases y DPs, nombres de proyectos, reglas de componentes y Copilot. |

### Manual y ayuda (tecla `F1`)

El botón **?** de la cabecera (también en la entrada) abre el manual sin salir de lo que estás viendo:

- **Portada:** lo que falta ahora mismo en tu app, **recorridos guiados** («Mi primer día», «Preparar un pase», «Algo no va bien») y todas las secciones en tarjetas de color agrupadas por tema. Buscador arriba.
- **Cada sección:** cabecera con su color e icono, botón *Ir a la pestaña*, apartados plegables con índice, pasos numerados, avisos destacados y anterior / siguiente. Se abre por la sección de la pestaña en la que estás.
- **Pregúntale:** un chat que responde con **Copilot CLI** leyendo solo el manual y un resumen de la situación de la app (nunca tokens ni código). Copilot no puede escribir ficheros ni ejecutar comandos. Sin Copilot, contesta con el trozo del manual que más se parece.

El texto está en `web/manual.md` (`## Sección {#id}`, `### Apartado`, `> **Consejo:** …` para los avisos); el color, el icono, el grupo y el resumen de cada sección, en `META` de `web/ayuda.js`.

### De qué proyecto es cada rama

1. El código `CIBRDR-…` del nombre de la rama.
2. Si no lo lleva, la clave `CIBRDR-…` más citada en sus commits (por eso se leen también las ramas sin código en el nombre: primero las que tienen PR o Actions recientes, hasta `maxRamasSinCodigo` por repositorio; `soloRamasDeProyecto` lo desactiva).
3. Si esa clave es una historia, su feature en Jira (*Feature Link*). Así Ramas, Proyectos, DPs y Pase agrupan por la feature real.

Las ramas de integración (`patronIntegracion`: `develop`, `qa`, `uat`…) y las que mezclan varios proyectos sin que ninguno domine quedan *sin proyecto*.

### Filtros y navegación (pensado para 150+ repositorios)

- **Filtros en el lateral** (Ramas, Actividad, Commits, DPs y Repos): proyecto, repositorio, persona y las propiedades de los repos (UUAA, lenguaje…). Cada opción dice cuántos resultados da con el resto de filtros; se pueden marcar varias y cada lista tiene su buscador.
- **Arriba**: buscador (tecla `/`), periodo (7, 14 o 30 días), los filtros activos como chips que se quitan con un clic y **Vistas**: «Lo mío», «Esta semana» y las que guardes tú.
- **Ramas** se agrupan por proyecto, repositorio o persona; cada grupo se pliega y enseña 8 ramas con «Ver más». **DPs**, por release, proyecto o repositorio. **Repos** es una tabla ordenable.
- **Ir a…** (`Ctrl K`): escribe un trozo del nombre de un repositorio, rama, release, proyecto, DP o el SHA de un commit y ve directo.
- Los filtros se recuerdan al cerrar la app.

### DPs y releases

Las ramas `release/x.y.z` (configurable) son subidas. La Action de la release genera el DP. Lo que trae cada DP frente a producción se comprueba de cuatro formas (`Monitor._comparar_dp`):
1. **GitHub:** `compare/<producción>...<commit del DP>` (desde el ancestro común).
2. **Contenido:** con el árbol de producción (`git/trees/<sha>?recursive=1`, una llamada por commit de producción), un fichero del DP cuyo blob es idéntico al de producción no cuenta (entró por otro lado: *squash*, *cherry-pick*, una release anterior). No sale en componentes, ni en el pase, ni en lo que se descarga para la web.
3. **Al revés:** `compare/<DP>...<producción>`: lo que producción tiene y el DP no lleva; si toca ficheros del DP, el DP sale como **«pisaría cambios de producción»**.
4. **Package descriptor** (`mp/descriptor.py`): si la raíz del commit del DP tiene un XML con «descriptor» en el nombre (o que empiece por «package»), solo es componente lo que él nombra; si tiene una sección `<Tasks>` (o *Components*…), solo cuentan el nombre, el fichero y el texto de lo que hay dentro (por ruta, final de ruta, nombre con o sin extensión o carpeta). Lo demás se marca `fueraDescriptor` y no sale en componentes, ni en el pase, ni en lo que se descarga para la web. Si no nombra ningún fichero del DP no se aparta nada. El `build.properties` de la raíz (solo objetosgs) da el número del paquete de GoldenSource, que no es el del DP (`Monitor.paquete`): se compara con el de producción y se avisa si no cambia; tampoco es un componente. Sus entradas se guardan en la carpeta de datos (`descriptores/`, por blob) y el diagnóstico (`/api/dp/descriptor`) solo lleva nombres de etiquetas y cifras.

**Comparador de .gsp** (`mp/gsp.py`, `/api/gsp` y `/api/dp/gsp`): compara dos versiones apartando, por pasos, espacios y saltos de línea, ids, fechas y versiones generados y el orden de las líneas; lo que queda son los cambios reales. Extensiones y ruido propio en Ajustes (`gsp`).

**Producción** es siempre `main` (o la rama fijada para el repo en `basesRepo`); solo en un repo sin `main` se usa `baseProduccion` o su rama por defecto. Una `master` que siga existiendo no cuenta: suele estar abandonada y compararse con ella saca cambios que ya están desplegados. Mientras el código del DP no está en producción, se recalcula cada vez que cambia el commit (o la rama) de producción; al entrar, se congela con el último cálculo. Si la app lo ve por primera vez ya en producción, lo compara con la release anterior. Las features del DP salen de sus propios commits (con el mapa historia → feature de Jira). En el **Pase**, cada componente lleva el DP de la release que contiene su feature y ese fichero (si no, el de su rama), y se marca *Ya está igual en producción* cuando no hay nada que desplegar. La ficha del DP tiene la caja **Comprobación** (producción, GitHub con enlace a la misma comparación, y Jira por *Fix Version/s*).

**El DP en sí** se busca en el resumen, las anotaciones y, si no, el log de la Action. También se puede poner a mano en la rama.

**Para la web** (`mp/exportar.py`): nada sale solo de la VDI. Cada DP (pestaña DPs y su ficha), los componentes de un proyecto (su ficha) y el pase (pestaña Pase) tienen **Descargar**: se guarda un `.json` (formato `rdr-coding/web-1`) en la carpeta **Descargas** y se abre la carpeta. Lleva **solo lo que usa la web**: código del DP, nombre corto del repo, release, feature y, de cada componente, nombre, tipo, subida, DP (y responsable en el pase). Sin código, rutas, commits, ramas ni personas. En la web se importa en *Pases Calendados → Importar DPs* (uno o varios ficheros).

**Componentes de un proyecto** (su ficha, *Componentes modificados*): los commits de las ramas del proyecto y los que citan el proyecto o alguna de sus historias (sin los merges), sus ficheros agrupados en componentes con las reglas de Ajustes y, de cada uno, su **último DP** (el más reciente que instala alguno de sus ficheros); sin ninguno, «sin DP».

### Jira

La app une GitHub con vuestro Jira (`jira.globaldevtools.bbva.com`):

- **Historias de cada commit:** las claves de Jira del mensaje (`RDR-1234 …`), con su título y estado, en Commits y en el detalle de cada rama. Las de los DPs (`DP-KYTL-…`) no cuentan.
- **Proyectos**: un proyecto es una **Feature o Task de `CIBRDR`**, con el nombre de Jira. Los que están en *Deployed* o *Discarded* van al **histórico** (selector *En desarrollo | Histórico*). En *En desarrollo (elegir)* se marcan los de NFQ; la selección se guarda solo en la VDI. La pestaña enseña los de NFQ con su estado, **SDATOOL** (enlace *SDA project - Feature*, *labels*, otros enlaces, campos o descripción), enlace a Jira, historias hechas y qué tienen en GitHub.
- **Releases** del proyecto CIBRDR (todas, con buscador): sus historias (campo *tech-version*; en el Jira de BBVA es *Fix Version/s*, que la app encuentra sola por sus valores y consulta como `fixVersion`) frente a las de los commits de las ramas `release/x.y.z`, marcando las que están en Jira sin commits y las que están en la rama sin la release en Jira. Como la rama se crea antes que la release en Jira, mientras tanto se ve con las historias de sus commits. También en la pestaña DPs, botón *Historias* de cada release.
- El SDATOOL se busca solo en la feature: enlaces entre issues, campos, enlaces remotos y descripción.

**Conectar:** *Iniciar sesión en Jira* (en la entrada, en *Proyectos* o en *Ajustes → Jira*) abre Jira en Chrome (Edge si no hay Chrome) con un perfil propio de la app; entras con el SSO de BBVA y la app recoge la sesión por el protocolo de DevTools (solo en `127.0.0.1`) y cierra la ventana (`mp/navegador.py`). El perfil recuerda el SSO, así que al pulsar el botón la ventana suele entrar sola y cerrarse. Al arrancar no se comprueba nada por detrás (se perdía mucho tiempo): el botón está disponible de primeras; si la sesión caduca, se avisa y se vuelve a pulsar. Tres botones: *Iniciar sesión en Jira* (en el último navegador con el que se entró), *Copiar enlace* (para pegarlo en esa ventana si se queda en blanco) y *Navegador nuevo* (cierra la ventana de la app y abre otra). No hay otras formas de entrar en la página (la API `jira/conectar` sigue para la demo y las pruebas).

**Si algo no cuadra** (un campo con otro nombre, releases con otro formato…): *Ajustes → Jira → Generar diagnóstico*. Prueba cómo está montado vuestro Jira y prepara un informe **sin contenido** (nombres de campos, cifras y formas como `9.999.9`; ni títulos, ni descripciones, ni personas). Lo revisas en pantalla y, si quieres, se descarga para mandarlo tú. Los campos también se pueden indicar a mano en Ajustes.

### Asistentes con Copilot CLI

Usan [GitHub Copilot CLI](https://github.com/github/copilot-cli) con tu cuenta de Copilot de BBVA.

**Prepararlo** (la pestaña Copilot lo comprueba):
1. Hace falta Node.js 22 o superior.
2. La app encuentra Copilot CLI esté instalado como esté: `gh copilot` (GitHub CLI), en el PATH (`copilot.exe` o el de npm), con npm en cualquier carpeta, winget o nvm. Cada candidato se prueba con `--version` y se descarta si no es Copilot CLI (p. ej. el `copilot-debug` de VS Code). Si no lo encuentra, escribe `gh copilot` o la ruta de `where copilot` en *Ajustes → Copilot*. Si no lo tienes, se instala con el procedimiento de software de la empresa: **la app no instala nada**.
3. Si Copilot no conecta, suele ser el proxy: define `HTTPS_PROXY` y `HTTP_PROXY` en las variables de entorno de tu usuario o en *Ajustes → Copilot* (solo admite esas, `NO_PROXY` y `NODE_EXTRA_CA_CERTS`).
4. **Iniciar sesión en Copilot** abre una ventana con Copilot CLI: escribe `/login`.

**Los dos modos:**
- **Consultar** sobre una rama, un DP o todo lo que ve el monitor. Copilot lee el código en una copia local, que se descarga con tu Git. No puede escribir ficheros ni ejecutar más que comandos de lectura de git.
- **Modificar una feature.** Copilot cambia el código en una copia local de la rama. Solo puede escribir ficheros y leer con git: **no ejecuta otros comandos** (no hay opción para permitirlo), ni hace commit ni push. Ves el diff en la app y, si lo apruebas, la app hace el commit y el push a la rama con tu Git.

Las copias locales viven en `%USERPROFILE%\.monitor-pases\repos` y `copilot\`.

## Cuánto pide a GitHub

**No se clona nada para mirar los repositorios:** todo va por la API de GitHub. Solo Copilot descarga una copia, y solo de la rama sobre la que le preguntas.

GitHub da a cada persona un número de llamadas por hora (normalmente 5.000).

- **La primera sincronización es la cara.** Por cada repositorio pide sus ramas, PRs, ejecuciones de Actions y los commits de producción. Por cada rama de proyecto y cada release, lo que trae frente a producción. Y de cada ejecución correcta, su resumen, para encontrar el DP.
  - Con 150+ repositorios puede no caber en una hora. La app **para antes de gastarla entera**: deja 300 llamadas para que puedas seguir navegando. **Sigue sola cuando GitHub la recupera**, desde donde se quedó. Lo ya leído no se vuelve a pedir.
  - Los repositorios con cambios más recientes van primero.
  - Una **barra de progreso** enseña cuántos repositorios hay ya. Cada repositorio aparece en cuanto está leído, así que se puede usar la app mientras tanto. Si se acaba la cuota, la barra se para y dice a qué hora sigue: es una pausa normal, no un error.
- **Al abrir la app** se ve al momento lo último guardado (en `%USERPROFILE%\.monitor-pases\estado.json`), y se actualiza en segundo plano: solo una línea fina bajo la cabecera indica que está sincronizando. Si se cerró en pausa por la cuota, espera a que vuelva.
- **Después, cada 10 minutos** (*Ajustes → Refrescar cada*), vuelve a preguntar. Lo que no ha cambiado contesta «sin cambios» (304) y **no gasta cuota**. Solo cuesta lo nuevo: ramas o commits nuevos y ejecuciones nuevas.
- **Para gastar menos:**
  - De cada repositorio solo se siguen las **3 últimas releases**: las anteriores ya están en producción (*Ajustes → Releases que se siguen por repositorio*).
  - Solo se buscan DPs en las **ejecuciones correctas**: las 10 últimas de cada release y las 2 últimas de cada feature.
  - Los logs solo se leen en las releases, y solo si el DP no aparece en el resumen.
- **Solo cuenta la cuota general.** La búsqueda (con la que se encuentran los repos si el token no puede leer las propiedades de la organización) tiene su propia cuota de 30 por minuto. Si se acaba, la app espera unos segundos y sigue.
- **`sincro.log`**, en la carpeta de datos, apunta una línea por sincronización: cómo se encontraron los repos, cuántos quedaron al día, llamadas, cuota que queda y, si paró, en qué tipo de llamada. Sin nombres de repositorios ni código.
- **Commits, diferencias, árboles, ficheros y PRs:** se piden al abrirlos. Lo que identifica un SHA se guarda en disco y no se vuelve a pedir.

## Seguridad

Todo el detalle, para la revisión de ciberseguridad: **[SEGURIDAD.md](SEGURIDAD.md)** (arquitectura, datos, qué sale de la VDI, controles, riesgos residuales y cómo comprobarlo). En resumen:

- **Solo `127.0.0.1`,** con la cabecera `Host` comprobada y una **clave de sesión** de 256 bits que no se sirve por HTTP (ni otra web ni otro usuario de la máquina pueden usar la app).
- **Nada se descarga de internet** y la app **no instala nada**.
- **Los tokens no se guardan:** los gestiona Git. Si pones uno a mano, queda **cifrado con DPAPI**. Solo viajan por HTTPS y solo a su servidor (las redirecciones a otro servidor van sin credenciales).
- **Ningún proceso pasa por `cmd`** y los ajustes que deciden qué se ejecuta solo se leen de los Ajustes de usuario de VS Code (nunca de un repositorio abierto).
- **Copilot con permisos cerrados:** lee con git y, al modificar, escribe en una copia local; nada más.
- **La app no envía nada fuera de la VDI** ni se conecta a ningún GitHub de NFQ. Solo sale lo que **descarga** la persona: DPs y componentes (DP, release, feature, nombre, tipo y subida) y, si los descarga tras revisarlos, los diagnósticos de Jira y del package descriptor (sin contenido).

## Configuración del equipo

Lo común (organización, patrones, nombres de proyectos y reglas) va dentro del ejecutable desde [`config-equipo.json`](config-equipo.json). Para cambiarlo para todos, en *Ajustes → Ajustes del equipo* pulsa *Copiar mis ajustes para el equipo* y guarda lo copiado en ese fichero.

## Desarrollo (en este repositorio)

```bash
python -m unittest discover -s pruebas     # GitHub simulado; Copilot falso con git real (hace falta node y git)
python monitor.py --demo                   # la app con datos inventados (http://127.0.0.1:8775)
python build/compilar.py                   # el .exe (en Windows, con pip install pyinstaller)
cd vscode && node empaquetar.js            # RDR-Coding-<versión>.vsix y MonitorPases.vsix (copia el motor a vscode/motor/ y usa npx @vscode/vsce)
node prueba-motor.js && node prueba-extension.js   # el motor como lo arranca el plugin y la extensión con un VS Code simulado
```

- `vscode/` es el plugin: `extension.js` (panel con la app en un iframe, barra lateral, comandos, barra de estado), `motor.js` (buscar Python, arrancar el motor y su API; sin dependencias de VS Code) y `package.json`. La web sabe que está en el panel (`EMBEBIDA` en `comun.js`) y pide a VS Code abrir enlaces y copiar; el motor permite que lo enseñe el panel (`frame-ancestors`).

- `mp/` es el backend, en Python y solo con su librería estándar:
  - `sesion.py`: Git Credential Manager.
  - `sincro.py`: sincronización, releases y DPs.
  - `descriptor.py`: package descriptor (qué instala cada DP).
  - `gsp.py`: comparador de .gsp sin ruido.
- **Logo** (chip con RDR): `build/logo.js` genera desde un único dibujo `web/logo.svg` (icono completo), `web/favicon.svg` y `vscode/media/chip.png` (solo el chip, para tamaños pequeños), `vscode/media/icono.svg` (barra de VS Code), `vscode/media/icono.png` (plugin) y `build/icono.ico` (`.exe`). Las letras son trazos, no texto: `NODE_PATH=$(npm root -g) node build/logo.js` (necesita Playwright).
  - `exportar.py`: lo que se descarga para la web (DPs, componentes de un proyecto y el pase).
  - `navegar.py`: repositorios como en GitHub.
  - `diffs.py`: commits y diferencias.
  - `asistente.py`: Copilot CLI.
  - `jira.py`: Jira (sesión, historias, features, releases y diagnóstico).
  - `ghe.py`: cliente de la API.
  - `servidor.py`: HTTP local.
  - `demo.py` y `demo_jira.py`: GitHub y Jira simulados.
- `web/` es la interfaz, con Preact + htm vendorizados y sin compilar:
  - `app.js`: pestañas y Ajustes.
  - `entrada.js`: inicio de sesión.
  - `diffs.js`: commits y visor de diferencias.
  - `dps.js`: DPs.
  - `repos.js`: repositorios y PRs.
  - `copilot.js`: asistentes.
  - `filtros.js`: filtros comunes (facetas, chips, vistas guardadas).
  - `paleta.js`: «Ir a…» (`Ctrl K`).
  - `jira.js`: Proyectos, Releases y la conexión con Jira.
- `mp/demo.py` simula unos 170 repositorios (157 con `uuaa=KYTL0000` y otros de otra UUAA que el filtro deja fuera).
- Al cambiar algo, sube `VERSION` en `mp/__init__.py` (también es la versión del plugin). Al subir a `main`, el workflow publica el `.vsix` y el `.exe` nuevos en los mismos enlaces.
