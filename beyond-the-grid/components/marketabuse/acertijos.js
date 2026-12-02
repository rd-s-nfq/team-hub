/* Market Abuse · Acertijos con solución (spec: specs/market-abuse/acertijos).
   Clásicos de lógica con una única respuesta correcta.
   { titulo, enunciado, solucion, explicacion } */
export const ACERTIJOS = [
  {
    titulo: "El bate y la pelota",
    enunciado: "Un bate y una pelota cuestan 1,10 € en total. El bate cuesta 1 € más que la pelota. ¿Cuánto cuesta la pelota?",
    solucion: "5 céntimos.",
    explicacion: "Si la pelota cuesta 0,05 €, el bate cuesta 1,05 € y suman 1,10 €. La respuesta rápida, 10 céntimos, daría 1,20 €.",
  },
  {
    titulo: "Los nenúfares",
    enunciado: "En un lago, la mancha de nenúfares dobla su tamaño cada día. Tarda 48 días en cubrir el lago entero. ¿Cuántos días tarda en cubrir la mitad?",
    solucion: "47 días.",
    explicacion: "Como se dobla cada día, el día antes de cubrirlo entero cubría justo la mitad.",
  },
  {
    titulo: "Las máquinas",
    enunciado: "Si 5 máquinas tardan 5 minutos en hacer 5 piezas, ¿cuánto tardan 100 máquinas en hacer 100 piezas?",
    solucion: "5 minutos.",
    explicacion: "Cada máquina hace una pieza en 5 minutos; 100 máquinas trabajando a la vez hacen 100 piezas en esos mismos 5 minutos.",
  },
  {
    titulo: "La carrera",
    enunciado: "En una carrera adelantas al que va segundo. ¿En qué posición vas ahora?",
    solucion: "Segundo.",
    explicacion: "Ocupas el puesto de la persona a la que has adelantado; el primero sigue por delante.",
  },
  {
    titulo: "Los meses",
    enunciado: "Algunos meses tienen 31 días y otros 30. ¿Cuántos tienen 28 días?",
    solucion: "Los doce.",
    explicacion: "Todos los meses tienen al menos 28 días.",
  },
  {
    titulo: "Los tres interruptores",
    enunciado: "Fuera de una habitación cerrada hay tres interruptores; solo uno enciende la bombilla de dentro. Puedes tocarlos cuanto quieras, pero solo puedes entrar una vez. ¿Cómo sabes cuál es?",
    solucion: "Enciende el 1 unos minutos, apágalo, enciende el 2 y entra.",
    explicacion: "Si la bombilla está encendida, es el 2. Si está apagada pero caliente, es el 1. Si está apagada y fría, es el 3.",
  },
  {
    titulo: "Las dos garrafas",
    enunciado: "Tienes una garrafa de 5 litros y otra de 3, sin marcas, y agua de sobra. ¿Cómo consigues exactamente 4 litros?",
    solucion: "Llena la de 5, pásala a la de 3, vacía la de 3, echa en ella los 2 que quedan, vuelve a llenar la de 5 y completa la de 3.",
    explicacion: "Al completar la de 3 (que tenía 2) solo cabe 1 litro más, así que en la de 5 quedan 4.",
  },
  {
    titulo: "Las dos cuerdas",
    enunciado: "Tienes dos cuerdas que tardan una hora cada una en quemarse, pero de forma irregular (la mitad de la cuerda no tarda media hora). ¿Cómo mides 45 minutos?",
    solucion: "Enciende la primera por los dos extremos y la segunda por uno. Cuando la primera se acabe, enciende el otro extremo de la segunda.",
    explicacion: "La primera, ardiendo por los dos lados, dura 30 minutos. A la segunda le quedan entonces 30 minutos, que ardiendo por los dos lados son 15. Total: 45.",
  },
  {
    titulo: "La moneda falsa",
    enunciado: "Tienes 8 monedas iguales salvo una, que pesa un poco más. Con una balanza de dos platos, ¿cuántas pesadas necesitas como mínimo para encontrarla con seguridad?",
    solucion: "Dos.",
    explicacion: "Pon 3 contra 3. Si equilibran, la falsa está en las 2 restantes: pésalas una contra otra. Si no, toma las 3 del plato que baja y pesa 1 contra 1: si equilibran, es la tercera.",
  },
  {
    titulo: "Las cajas mal etiquetadas",
    enunciado: "Hay tres cajas: «Manzanas», «Naranjas» y «Mezcla». Todas las etiquetas están mal. Sacando una sola fruta de una sola caja, ¿cómo las etiquetas bien?",
    solucion: "Saca una fruta de la caja «Mezcla».",
    explicacion: "Esa caja no puede ser la mezcla, así que es de la fruta que salga (por ejemplo, manzanas). La caja «Naranjas» no es de naranjas ni de manzanas: es la mezcla. La que queda es la de naranjas.",
  },
];
