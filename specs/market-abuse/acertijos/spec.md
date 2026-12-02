# Spec · Acertijos con solución (Market Abuse)

Estado: retirada el 2 dic 2026 a petición de Carlos (la página se eliminó de la web; la spec se conserva como ejemplo de la metodología)

## Objetivo
Una página de Market Abuse con acertijos clásicos para el equipo, cada uno con su solución, que solo se ve cuando la persona decide mirarla.

## Alcance
- Dentro: página estática `/market-abuse/acertijos`, contenido local.
- Fuera: enlace en el menú, backend, puntuaciones.

## Criterios de aceptación
| Id | Criterio | Cómo se comprueba |
|---|---|---|
| CA1 | La página vive en `/market-abuse/acertijos`, detrás del login, con cabecera y pie del hub. | Sin sesión pide login; con sesión se ve. |
| CA2 | Hay entre 8 y 12 acertijos, cada uno con enunciado, solución y una breve explicación. Las soluciones son correctas y únicas. | Revisión de `acertijos.js`. |
| CA3 | La solución está oculta al principio y se muestra con «Ver solución» (y se vuelve a ocultar). | Pulsar en el navegador. |
| CA4 | Botón «Mostrar todas / Ocultar todas». | Pulsar en el navegador. |
| CA5 | Identidad BBVA × NFQ como en la página de frases (Lime + Electric, Source Serif 4 / Lato, tema claro y oscuro). | Capturas. |
| CA6 | Sin scroll horizontal a 1440 y 390 px. | Medida `scrollWidth`. |
| CA7 | Solo carpetas de Market Abuse; ningún fichero compartido. | `git status`. |
| CA8 | Accesible: cada «Ver solución» es un botón con `aria-expanded` y `aria-controls`. | Revisión del HTML. |
| CA9 | `next build` correcto y despliegue de GitHub Pages en verde. | Build local y Actions. |
