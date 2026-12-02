# Verificación · Acertijos con solución

Fecha: 2 dic 2026 · Build local servido en `localhost:3000/team-hub/market-abuse/acertijos/` y revisado con Playwright (1440 px, 390 px, tema claro).

| Id | Resultado | Evidencia |
|---|---|---|
| CA1 | ✅ | Misma cabecera y pie del hub; detrás del login (AppFrame). |
| CA2 | ✅ | 10 acertijos clásicos con solución única y explicación (`components/marketabuse/acertijos.js`). |
| CA3 | ✅ | Al cargar, 0 soluciones visibles; «Ver solución» abre 1 y «Ocultar solución» la cierra. |
| CA4 | ✅ | «Mostrar todas» abre 10; «Ocultar todas» deja 0. |
| CA5 | ✅ | Lime + Electric, Source Serif 4 / Lato; revisado en oscuro y claro. |
| CA6 | ✅ | Scroll horizontal 0 px a 1440 y 390 px. |
| CA7 | ✅ | Solo `specs/market-abuse/`, `app/market-abuse/` y `components/marketabuse/`. |
| CA8 | ✅ | Botones con `aria-expanded` (true al abrir) y `aria-controls`. |
| CA9 | ✅ | `next build` correcto; despliegue en GitHub Pages tras el push. |
