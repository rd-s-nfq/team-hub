import FrasesRoute from "@/components/marketabuse/FrasesRoute";

export const metadata = {
  title: "Frases para la entrega · Market Abuse",
  description: "Frases célebres, con su autor y su fuente, para acompañar la entrega de proyecto de Market Abuse.",
};

// Market Abuse · prueba spec-driven (specs/market-abuse/frases-entrega/).
// El chrome (login, cabecera, pie NFQ) lo pone AppFrame (layout).
export default function FrasesPage() {
  return <FrasesRoute />;
}
