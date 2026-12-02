import AcertijosRoute from "@/components/marketabuse/AcertijosRoute";

export const metadata = {
  title: "Acertijos · Market Abuse",
  description: "Acertijos de lógica con su solución para el equipo de Market Abuse.",
};

// Market Abuse · spec: specs/market-abuse/acertijos/.
// El chrome (login, cabecera, pie NFQ) lo pone AppFrame (layout).
export default function AcertijosPage() {
  return <AcertijosRoute />;
}
