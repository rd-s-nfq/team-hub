# Verificación · Frases para la entrega

Fecha: 2 dic 2026 · Build local (`next build`) servido en `localhost:3000/team-hub/market-abuse/frases/` y revisado con Playwright (1440 px, 390 px, tema claro).

| Id | Resultado | Evidencia |
|---|---|---|
| CA1 | ✅ Cumple | Sin sesión sale la pantalla de login (no se ve la página). Con sesión: cabecera del hub, «Hecho por NFQ» y enlace de soporte en el pie. |
| CA2 | ✅ Cumple | 10 frases en `components/marketabuse/frases.js`, cada una con texto, autor y fuente con obra/contexto y año (Machado, Cervantes, Newton, Voltaire, Eisenhower, Jobs, Torvalds, Knuth, Abelson y Sussman, Beckett). Se descartaron citas de atribución dudosa (p. ej. las típicas de Mandela, Churchill o da Vinci). |
| CA3 | ✅ Cumple | 15 pulsaciones seguidas de «Otra frase» en cada vista: 0 repeticiones consecutivas. |
| CA4 | ✅ Cumple | 10 tarjetas = 10 frases; la que está destacada se marca en Lime. |
| CA5 | ✅ Cumple | Frase en Source Serif 4, resto en Lato. Botón Lime con texto Electric `rgb(0,19,145)` en oscuro; en claro, Electric con texto Sand (estilo `activo()` del hub). Sin negro puro. |
| CA6 | ✅ Cumple | Scroll horizontal = 0 px a 1440 px y a 390 px. |
| CA7 | ✅ Cumple | `git status`: solo `specs/market-abuse/`, `beyond-the-grid/app/market-abuse/` y `beyond-the-grid/components/marketabuse/`. Ningún fichero compartido modificado. |
| CA8 | ✅ Cumple | `figure` > `blockquote` + `figcaption` con `cite`; zona `aria-live="polite"`; botón con anillo de foco; sin movimiento con «reducir movimiento». |
| CA9 | ✅ Cumple | `next build` correcto (ruta estática `/market-abuse/frases`, 3,1 kB). Nada subido: sin commits ni push. |

## Pendiente (fuera de esta prueba)
- Enlace desde la web (p. ej. Welcome Packs o la portada de Market Abuse): toca ficheros compartidos, a coordinar con Pablo.
- Publicar: solo cuando Carlos lo diga.
