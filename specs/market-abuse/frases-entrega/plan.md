# Plan · Frases para la entrega

## Enfoque
Página estática de Next.js (como el resto del hub). El inicio de sesión, la cabecera y el pie ya los pone `AppFrame` del layout, así que la página solo pinta su contenido: CA1 sale gratis sin tocar nada compartido.

## Estructura (solo carpetas de Market Abuse)
```
specs/market-abuse/frases-entrega/       spec, plan, tareas, verificación
beyond-the-grid/app/market-abuse/frases/page.jsx      ruta + metadatos
beyond-the-grid/components/marketabuse/frases.js      datos: { texto, autor, fuente }
beyond-the-grid/components/marketabuse/FrasesRoute.jsx  la página
```

## Decisiones
- **Datos en un fichero JS** dentro de `components/marketabuse/`: sin backend (CA2) y fácil de ampliar.
- **Diseño:** fondo del hub, frase destacada grande en Source Serif 4, etiqueta y detalles en Lime (color de Market Abuse en `lib/equipos.js`), botón Lime con texto Electric (regla BBVA). Rejilla de tarjetas para el listado.
- **«Otra frase»:** elige al azar entre las demás (nunca repite la actual). La primera se fija para que el HTML estático y el navegador coincidan.
- **Reutilizar sin modificar:** `PALETTE`, `rgba`, `useAccentMap` (tema claro) se importan; no se editan.
- **Sin enlace en el menú** en esta prueba: se entra por URL. Añadirlo tocaría `welcome-packs` o `seccion.js` (compartidos) y se hará cuando Carlos lo pida y con Pablo.

## Riesgos
- Atribuciones falsas muy extendidas en internet → solo frases con fuente primaria conocida.
- Tema claro: un acento como texto se lee mal → pasar por `useAccentMap()`.
