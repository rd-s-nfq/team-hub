# Spec · Frases para la entrega (Market Abuse) — prueba

Estado: retirada el 2 dic 2026 a petición de Carlos (la página se eliminó de la web; la spec se conserva como ejemplo de la metodología)

## Objetivo
Una página de Market Abuse con frases célebres motivacionales, cada una con su cita (autor y fuente), para acompañar la entrega de proyecto. Es una **prueba**: sirve para comprobar que el flujo spec → plan → tareas → implementación → verificación funciona en el hub sin tocar lo de los demás equipos.

## Alcance
- Dentro: una página estática nueva en la web del hub, solo con contenido local (sin backend, sin hojas, sin correos).
- Fuera: enlace en la portada o en Welcome Packs, Apps Script, publicación. Se decide después de la prueba.

## Criterios de aceptación
| Id | Criterio | Cómo se comprueba |
|---|---|---|
| CA1 | La página vive en `/market-abuse/frases`, detrás del mismo inicio de sesión de Google y con la misma cabecera y pie que el resto del hub. | Abrirla sin sesión pide login; con sesión se ve con cabecera y pie. |
| CA2 | Hay entre 8 y 12 frases. Cada una tiene texto en español, autor y fuente (obra o contexto y año). Todas son citas reales y bien atribuidas, sin atribuciones dudosas. | Revisión de `frases.js`: cada frase con `texto`, `autor`, `fuente`; fuentes comprobables. |
| CA3 | Arriba hay una frase destacada y un botón «Otra frase» que muestra otra distinta (nunca la misma dos veces seguidas). | Pulsar el botón varias veces en el navegador. |
| CA4 | Debajo se ven todas las frases, cada una con su autor y fuente. | Contar las tarjetas en la página = nº de frases. |
| CA5 | Identidad BBVA × NFQ: solo colores del hub (sin negro puro), Source Serif 4 en la frase y Lato en el resto, acento de Market Abuse (Lime) y texto sobre acento en Electric. Funciona en tema oscuro y claro. | Capturas en los dos temas. |
| CA6 | Se ve bien en portátil (1440 px) y móvil (390 px), sin desbordes ni scroll horizontal. | Capturas y medida `scrollWidth <= innerWidth`. |
| CA7 | Aislamiento: todo lo nuevo está en carpetas de Market Abuse (`specs/market-abuse/`, `app/market-abuse/`, `components/marketabuse/`). Ningún fichero compartido cambia. | `git status` solo muestra esas carpetas. |
| CA8 | Accesible: la frase es un `blockquote` con su `figcaption`/`cite`, el botón tiene foco visible, el cambio se anuncia a lectores de pantalla y respeta «reducir movimiento». | Revisión del HTML generado. |
| CA9 | No se publica nada: sin push a ninguna rama. La web compila (`next build`) con la página nueva. | Build en local correcto; `git log origin/main..` vacío de push. |
