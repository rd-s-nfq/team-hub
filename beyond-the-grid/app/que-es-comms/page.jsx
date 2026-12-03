import QueEsCommsRoute from "@/components/queescomms/QueEsCommsRoute";

export const metadata = {
  title: "¿Qué es Comms Surveillance? · RD&S Hub",
  description:
    "El motor logístico de ingesta, empaquetado y entrega de comunicaciones corporativas de BBVA CIB hacia la plataforma de vigilancia.",
};

// Página introductoria "¿Qué es Comms Surveillance?" (welcome pack del
// equipo, en el mismo formato que /que-es-rdr). El chrome (auth, cabecera,
// co-branding NFQ) vive en AppFrame (layout).
export default function QueEsCommsPage() {
  return <QueEsCommsRoute />;
}
