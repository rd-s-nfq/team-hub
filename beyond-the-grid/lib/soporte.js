/* Correo de soporte del hub: a dónde escribir si algo de la web está mal.
   El enlace abre el correo ya dirigido, con la página en el asunto. */
export const SOPORTE = "rd.surveillance-support@nfq.es";

export function mailtoSoporte(pagina) {
  const donde = pagina === "/" ? "la portada" : pagina;
  const asunto = "RDR Hub · algo incorrecto" + (donde ? " en " + donde : "");
  return `mailto:${SOPORTE}?subject=${encodeURIComponent(asunto)}`;
}
