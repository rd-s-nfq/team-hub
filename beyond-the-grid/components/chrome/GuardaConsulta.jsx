"use client";

import { usePathname } from "next/navigation";
import { Link } from "next-view-transitions";
import { useAuth } from "./AuthGate";
import { bloqueada, seccionDe } from "@/lib/seccion";
import IconoBBVA from "@/components/iconosBBVA";

/* Rol «Solo consulta» (Gestión de equipo): solo entra en Formación. Quien llega
   por URL a una página de Equipo o de Proyectos ve este aviso en su lugar (en
   la portada esas secciones se ven, pero bloqueadas). */
export default function GuardaConsulta({ children }) {
  const { soloConsulta } = useAuth();
  const pathname = usePathname();
  const actual = seccionDe(pathname);
  if (!actual || !bloqueada(actual.seccion.id, soloConsulta)) return children;
  return (
    <main className="relative w-full">
      <div className="mx-auto grid min-h-[70dvh] w-full max-w-xl place-items-center px-5 pt-[var(--cabecera)]">
        <div className="rounded-2xl border border-white/15 bg-white/[0.055] p-8 text-center">
          <IconoBBVA nombre="block" size={30} className="mx-auto text-serene" />
          <h1 className="mt-3 font-display text-2xl font-bold text-sand">{actual.pagina.label}: sin acceso</h1>
          <p className="mt-2 text-sm text-sand/75">
            Tu perfil es de solo consulta: puedes entrar en Formación. Si necesitas {actual.seccion.nombre}, pide a coordinación que te cambie el rol en Gestión de equipo.
          </p>
          <Link
            href="/formaciones"
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.055] px-5 py-2 text-xs font-bold uppercase tracking-wider text-sand/85 transition hover:border-white/30 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene"
          >
            Ir a Formación
          </Link>
        </div>
      </div>
    </main>
  );
}
