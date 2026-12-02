"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PALETTE } from "@/lib/palette";
import { useLinks } from "@/lib/links";
import { GLASS, FIELD, TEXT } from "./ui";
import { IconUsers, IconAlert, IconPlus, IconX, IconExternal, IconList } from "./icons";
import { rgba } from "@/lib/ui";
import { useAccentMap } from "@/lib/theme";
import { EQUIPOS, EQUIPO, equiposDe, equipoTRDe, esActivo } from "@/lib/equipos";
import { useAuth } from "../chrome/AuthGate";
import ResultadoSincronizacion from "../vacaciones/ResultadoSincronizacion";

/* Gestión del equipo · Coordinación.
   equipo.json lleva dos listas SEPARADAS:
     · Equipo (team): lista compacta agrupada por equipo principal; al
       desplegar una persona se edita TODA su configuración (incluidos los
       campos que se añadan en el futuro: se detectan dinámicamente).
     · Consulta (consulta): solo nombre y correo de NFQ, para Formación. Se
       añaden de una en una o en bloque (pegando una lista). Entran solo a
       Formación y no cuentan para nada del equipo.
   Al guardar, el backend (Codigo_Equipo.gs) COMMITEA el fichero a GitHub y
   Pages redespliega: los cambios (login incluido) tardan ~1-2 min. */

const CLAVE_KEY = "rdr_equipo_clave";
// Orden preferente de campos; cualquier otro campo del JSON se añade detrás.
const CAMPOS_BASE = ["id", "nombre", "email", "emailBBVA", "equipos", "equipoTR", "track", "coordinador", "sinCorreos", "activo"];
const PLANTILLA_MIEMBRO = { id: "", nombre: "", email: "", emailBBVA: "", equipos: ["rdr"], equipoTR: "rdr", track: "funcional", coordinador: false, sinCorreos: false, activo: true };
const DOMINIOS_NFQ = ["nfq.es", "nter.es", "nfq.mx"];

const esBool = (campo, team) => campo !== "equipos" && (team.some((m) => typeof m[campo] === "boolean") || ["coordinador", "sinCorreos", "activo"].includes(campo));

// Gestión (Coordinación) va en morado, como su sección del hub.
const COLOR_GESTION = PALETTE.purple;

// Clave interna estable de cada fila (no se guarda en equipo.json).
let secuencia = 0;
const conClave = (m) => ({ ...m, _k: ++secuencia });
const sinClave = (lista) => lista.map(({ _k, ...m }) => m);
const porNombre = (a, b) => String(a.nombre || "").localeCompare(String(b.nombre || ""), "es");
const norm = (e) => String(e || "").trim().toLowerCase();
const foto = (team, consulta) => JSON.stringify({ team: sinClave(team), consulta: sinClave(consulta) });

/* "juan.perez-gil@nfq.es" → "Juan Perez Gil" (si en la línea no viene el nombre). */
const nombreDeCorreo = (email) =>
  email.split("@")[0].split(/[._-]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

/* id para los certificados de formación: la parte local del correo, sin repetir. */
function idPara(email, usados) {
  const base = email.split("@")[0].replace(/_{2,}/g, "_");
  let id = base, n = 2;
  while (usados.has(id)) id = `${base}-${n++}`;
  usados.add(id);
  return id;
}

/* Texto pegado → personas. Una por línea, con el nombre y el correo en
   cualquier orden y separados por coma, punto y coma, tabulador (Excel) o
   «Nombre <correo>». Sin nombre, se saca del correo. */
export function leerBloque(texto, emailsEquipo, emailsConsulta) {
  const validas = [], errores = [], vistos = new Set();
  String(texto || "").split(/\r?\n/).forEach((linea, i) => {
    const t = linea.trim();
    if (!t) return;
    const m = t.match(/[^\s<>,;"'()]+@[^\s<>,;"'()]+/);
    // La cabecera de una tabla pegada («Nombre  Correo») no es un error.
    if (!m && /^(nombre|name|correo|email|e-mail|mail)\b/i.test(t)) return;
    if (!m) return errores.push({ n: i + 1, texto: t, motivo: "sin correo" });
    const email = norm(m[0]).replace(/\.$/, "");
    const nombre = t.replace(m[0], " ").replace(/[<>,;"'()\t]+/g, " ").replace(/\s+/g, " ").trim() || nombreDeCorreo(email);
    const dominio = email.split("@")[1] || "";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return errores.push({ n: i + 1, texto: t, motivo: "correo no válido" });
    if (!DOMINIOS_NFQ.includes(dominio)) return errores.push({ n: i + 1, texto: t, motivo: "no es de NFQ (@nfq.es, @nter.es o @nfq.mx)" });
    if (emailsEquipo.has(email)) return errores.push({ n: i + 1, texto: t, motivo: "ya está en el equipo" });
    if (emailsConsulta.has(email)) return errores.push({ n: i + 1, texto: t, motivo: "ya está en consulta" });
    if (vistos.has(email)) return errores.push({ n: i + 1, texto: t, motivo: "repetido en la lista" });
    vistos.add(email);
    validas.push({ nombre, email });
  });
  return { validas, errores };
}

/* Equipos de la persona (RDR, Market Abuse, Comms Surveillance): uno o varios.
   Sin el campo en equipo.json cuenta como RDR. Decide qué columna de
   proyectos ve en el hub. */
function SelectorEquiposMiembro({ valor, onChange }) {
  const mapAccent = useAccentMap();
  return (
    <div className="flex flex-wrap gap-1.5">
      {EQUIPOS.map((e) => {
        const on = valor.includes(e.id);
        return (
          <button
            key={e.id} type="button" aria-pressed={on}
            onClick={() => {
              const n = on ? valor.filter((x) => x !== e.id) : [...valor, e.id];
              if (n.length) onChange(EQUIPOS.map((x) => x.id).filter((id) => n.includes(id)));
            }}
            title={on && valor.length === 1 ? "Tiene que estar al menos en un equipo" : undefined}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene ${on ? "" : "border-white/15 text-sand/50"}`}
            style={on ? { borderColor: rgba(COLOR_GESTION, 0.7), background: rgba(COLOR_GESTION, 0.18), color: mapAccent(COLOR_GESTION) } : undefined}
          >
            {on ? "✓ " : ""}{e.nombre}
          </button>
        );
      })}
    </div>
  );
}

const Etiqueta = ({ children, className = "" }) => (
  <span className={`rounded px-1.5 py-0.5 align-middle font-sans text-[9px] font-bold uppercase tracking-wide ${className}`}>{children}</span>
);

const Chevron = ({ abierto }) => (
  <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
    className={`shrink-0 text-sand/45 transition-transform ${abierto ? "rotate-90" : ""}`}>
    <path d="m9 6 6 6-6 6" />
  </svg>
);

export default function EquipoGestionRoute() {
  const { getUrl } = useLinks();
  const backendUrl = getUrl("equipoBackend");
  const vacacionesUrl = getUrl("vacacionesV2Backend");
  const { email } = useAuth();
  const mapAccent = useAccentMap();
  // Tras guardar: altas en el Excel de vacaciones (backend de vacaciones).
  const [vac, setVac] = useState(null); // null | { fase: "enviando" } | { fase: "ok", r } | { fase: "error", error }

  const [team, setTeam] = useState(null);
  const [consulta, setConsulta] = useState([]);
  const original = useRef("");
  const consultaGuardada = useRef([]);
  const [clave, setClave] = useState("");
  const [estado, setEstado] = useState({ fase: "form" }); // form | enviando | ok | error
  const [confirmarBaja, setConfirmarBaja] = useState(null); // _k pendiente de confirmar
  const [cargaErr, setCargaErr] = useState(false);
  const [vista, setVista] = useState("equipo"); // equipo | consulta
  const [filtro, setFiltro] = useState(""); // "" = todos los equipos
  const [busca, setBusca] = useState("");
  const [abierto, setAbierto] = useState(null); // _k de la persona desplegada
  const [bloque, setBloque] = useState(null); // null = cerrado; texto pegado
  const [nuevas, setNuevas] = useState(() => new Set()); // _k añadidos sin guardar

  useEffect(() => {
    try { setClave(localStorage.getItem(CLAVE_KEY) || ""); } catch {}
    fetch("/team-hub/equipo/equipo.json", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const t = (d.team || []).map(conClave).sort(porNombre);
        const c = (d.consulta || []).map(conClave).sort(porNombre);
        original.current = foto(t, c);
        consultaGuardada.current = sinClave(c);
        setTeam(t);
        setConsulta(c);
      })
      .catch(() => setCargaErr(true));
  }, []);

  /* TODOS los campos: los base + cualquier otro que exista en el JSON. */
  const campos = useMemo(() => {
    const extra = new Set();
    (team || []).forEach((m) => Object.keys(m).forEach((k) => { if (k !== "_k" && !CAMPOS_BASE.includes(k)) extra.add(k); }));
    return [...CAMPOS_BASE, ...extra];
  }, [team]);

  const hayCambios = team && foto(team, consulta) !== original.current;
  const coordinadores = (team || []).filter((m) => m.coordinador && esActivo(m)).length;
  const inactivos = (team || []).filter((m) => !esActivo(m)).length;

  // Un correo no puede estar en las dos listas (ni repetido en una).
  const conflictos = useMemo(() => {
    if (!team) return [];
    const vistos = new Map(), out = [];
    [...team.map((m) => ["equipo", m]), ...consulta.map((c) => ["consulta", c])].forEach(([lista, p]) => {
      const e = norm(p.email);
      if (!e) return;
      if (vistos.has(e)) out.push(`${e} (${vistos.get(e)} y ${lista})`);
      else vistos.set(e, lista);
    });
    return out;
  }, [team, consulta]);
  const consultaIncompleta = consulta.some((c) => !String(c.nombre || "").trim() || !String(c.email || "").trim());

  const coincide = (p) => {
    const q = norm(busca);
    return !q || [p.nombre, p.email, p.emailBBVA, p.id].some((v) => norm(v).includes(q));
  };

  // Los textos se guardan sin espacios sobrantes: un " correo@nfq.es" con un
  // espacio delante impedía entrar en la web a esa persona.
  const upd = (k, campo, valor) =>
    setTeam((t) => t.map((m) => (m._k === k ? { ...m, [campo]: typeof valor === "string" ? valor.trim() : valor } : m)));
  const updConsulta = (k, campo, valor) =>
    setConsulta((l) => l.map((c) => (c._k === k ? { ...c, [campo]: campo === "email" ? norm(valor) : valor } : c)));

  const marcarNueva = (k) => setNuevas((s) => new Set(s).add(k));
  const irA = (k) => setTimeout(() => document.getElementById(`p-${k}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 60);

  const alta = () => {
    const extras = Object.fromEntries(campos.filter((c) => !CAMPOS_BASE.includes(c)).map((c) => [c, esBool(c, team) ? false : ""]));
    const eq = filtro || "rdr";
    const m = conClave({ ...PLANTILLA_MIEMBRO, equipos: [eq], equipoTR: eq, ...extras });
    setTeam((t) => [...t, m]);
    marcarNueva(m._k);
    setBusca("");
    setAbierto(m._k);
    irA(m._k);
  };
  const baja = (k) => { setTeam((t) => t.filter((m) => m._k !== k)); setConfirmarBaja(null); };
  const bajaConsulta = (k) => { setConsulta((l) => l.filter((c) => c._k !== k)); setConfirmarBaja(null); };

  const lectura = useMemo(
    () => bloque === null || !team ? null : leerBloque(bloque, new Set(team.map((m) => norm(m.email))), new Set(consulta.map((c) => norm(c.email)))),
    [bloque, team, consulta]
  );
  const anadirBloque = () => {
    if (!lectura || !lectura.validas.length) return;
    const usados = new Set([...team.map((m) => String(m.id || "")), ...consulta.map((c) => String(c.id || ""))]);
    const altas = lectura.validas.map((p) => conClave({ id: idPara(p.email, usados), nombre: p.nombre, email: p.email }));
    setConsulta((l) => [...l, ...altas]);
    setNuevas((s) => { const n = new Set(s); altas.forEach((a) => n.add(a._k)); return n; });
    // Se quedan en el cuadro solo las líneas que no se han podido añadir.
    setBloque(lectura.errores.length ? lectura.errores.map((e) => e.texto).join("\n") : null);
  };

  const guardar = async () => {
    if (!backendUrl || !hayCambios || estado.fase === "enviando" || conflictos.length || consultaIncompleta) return;
    setEstado({ fase: "enviando" });
    const equipoLimpio = sinClave(team);
    const usados = new Set(equipoLimpio.map((m) => String(m.id || "")));
    const consultaLimpia = sinClave(consulta).map((c) => ({ id: c.id || idPara(norm(c.email), usados), nombre: String(c.nombre || "").trim(), email: norm(c.email) }));
    const cambiaConsulta = JSON.stringify(consultaLimpia) !== JSON.stringify(consultaGuardada.current);
    try {
      try { localStorage.setItem(CLAVE_KEY, clave); } catch {}
      const res = await fetch(backendUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // simple request, sin preflight
        body: JSON.stringify({ action: "guardarEquipo", clave, team: equipoLimpio, consulta: consultaLimpia }),
      }).then((r) => r.json());
      if (!res || !res.ok) throw new Error((res && res.error) || "error del backend");
      // Un backend anterior a la lista de consulta guarda el equipo y la ignora.
      const consultaIgnorada = cambiaConsulta && (!res.data || res.data.consulta === undefined);
      if (!consultaIgnorada) consultaGuardada.current = consultaLimpia;
      original.current = JSON.stringify({ team: equipoLimpio, consulta: consultaGuardada.current });
      setNuevas(new Set());
      setEstado(consultaIgnorada
        ? { fase: "error", error: "el equipo se ha guardado, pero la lista de consulta no: el Apps Script de equipo es una versión anterior. Pega apps-script/equipo/Codigo_Equipo.gs, haz «Nueva versión» y vuelve a guardar." }
        : { fase: "ok", ...res.data });
      sincronizarVacaciones(equipoLimpio);
    } catch (e) {
      setEstado({ fase: "error", error: String(e.message || e) });
    }
  };

  /* Quien esté en el equipo y no en Vacas_<año> se añade allí (y en el año
     siguiente si existe). Se mandan los miembros: equipo.json tarda unos
     minutos en verse actualizado desde el Apps Script. Solo el equipo: la
     lista de consulta no tiene vacaciones. */
  const sincronizarVacaciones = async (miembros) => {
    if (!vacacionesUrl) return;
    setVac({ fase: "enviando" });
    try {
      const res = await fetch(vacacionesUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "sincronizarEquipo", email, miembros: miembros.map((m) => ({ nombre: m.nombre, email: m.email, emailBBVA: m.emailBBVA, activo: m.activo, baja: m.baja })) }),
      }).then((r) => r.json());
      if (!res || !res.ok) throw new Error((res && res.error) || "error del backend");
      setVac({ fase: "ok", r: res.data });
    } catch (e) {
      setVac({ fase: "error", error: String(e.message || e) });
    }
  };

  const etiqueta = (c) =>
    ({ id: "ID", nombre: "Nombre", email: "Email NFQ/NTER", emailBBVA: "Email BBVA", equipos: "Equipos", equipoTR: "Equipo principal (TR)", track: "Track", coordinador: "Coordinador", soloConsulta: "Solo consulta (antiguo)", sinCorreos: "Sin correos", activo: "Activo" }[c] || c);

  /* Configuración completa de una persona (al desplegarla). */
  const editor = (m) => (
    <div className="grid gap-x-3 gap-y-2.5 border-t border-white/10 px-4 pb-4 pt-3 sm:grid-cols-2 lg:grid-cols-4">
      {campos.map((c) => c === "equipos" ? (
        // div, no label: un label haría que pinchar el título activara el primer botón.
        <div key={c} className="sm:col-span-2" role="group" aria-label={`Equipos de ${m.nombre || "este miembro"}`}>
          <span className="text-[9.5px] font-bold uppercase tracking-wide text-sand/45">{etiqueta(c)}</span>
          <SelectorEquiposMiembro valor={equiposDe(m)} onChange={(v) => {
            upd(m._k, "equipos", v);
            // El principal tiene que ser uno de sus equipos.
            if (!v.includes(equipoTRDe(m))) upd(m._k, "equipoTR", v[0]);
          }} />
        </div>
      ) : c === "equipoTR" ? (
        <label key={c} className="block">
          <span className="text-[9.5px] font-bold uppercase tracking-wide text-sand/45">{etiqueta(c)}</span>
          <select value={equipoTRDe(m)} onChange={(e) => upd(m._k, c, e.target.value)} disabled={equiposDe(m).length < 2}
            title="Dónde sube su evidencia del Time Report y qué avisos del TR recibe"
            className={`${FIELD} block w-full !py-1.5 text-xs disabled:opacity-70`}>
            {equiposDe(m).map((id) => <option key={id} value={id}>{EQUIPO[id].nombre}</option>)}
          </select>
        </label>
      ) : (
        <label key={c} className={c === "email" || c === "emailBBVA" || c === "nombre" ? "block sm:col-span-2" : "block"}>
          <span className="text-[9.5px] font-bold uppercase tracking-wide text-sand/45">{etiqueta(c)}</span>
          {esBool(c, team) ? (
            <button
              type="button"
              role="switch"
              aria-checked={c === "activo" ? m[c] !== false : !!m[c]}
              title={{ sinCorreos: "No le llega ningún correo del hub (el resto de la web, igual)" }[c]}
              onClick={() => upd(m._k, c, c === "activo" ? m[c] === false : !m[c])}
              className={`block w-full rounded-lg border px-2 py-1.5 text-left text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene ${
                (c === "activo" ? m[c] !== false : m[c]) ? "border-transparent bg-[#9694FF] text-[#001391]" : "border-white/15 bg-white/[0.04] text-sand/55 hover:border-white/30"
              }`}
            >
              {c === "activo" ? (m[c] === false ? "No · sin correos ni listas" : "Sí") : c === "sinCorreos" ? (m[c] ? "Sí · no recibe correos" : "No") : m[c] ? "Sí" : "No"}
            </button>
          ) : c === "track" ? (
            <select value={m[c] ?? ""} onChange={(e) => upd(m._k, c, e.target.value)} className={`${FIELD} block w-full !py-1.5 text-xs`}>
              {["funcional", "tecnico"].includes(m[c]) || !m[c] ? null : <option value={m[c]}>{m[c]}</option>}
              <option value="funcional">funcional</option>
              <option value="tecnico">tecnico</option>
            </select>
          ) : (
            <input type="text" value={m[c] ?? ""} onChange={(e) => upd(m._k, c, e.target.value)} className={`${FIELD} block w-full !py-1.5 text-xs`} />
          )}
        </label>
      ))}
      <div className="flex items-end justify-end sm:col-span-2 lg:col-span-4">
        {confirmarBaja === m._k ? (
          <span className="flex items-center gap-1.5 text-[11px]">
            <span className="font-bold text-mandarin">¿Quitar a {m.nombre || "este miembro"} del equipo?</span>
            <button type="button" onClick={() => baja(m._k)} className="rounded-md bg-mandarin px-2 py-1 font-bold text-[#001391]">Sí</button>
            <button type="button" onClick={() => setConfirmarBaja(null)} className="rounded-md border border-white/20 px-2 py-1 text-sand/70">No</button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirmarBaja(m._k)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-sand/50 transition hover:bg-white/10 hover:text-mandarin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene">
            <IconX size={12} /> Quitar del equipo
          </button>
        )}
      </div>
    </div>
  );

  /* Fila compacta: nombre, correo, equipo principal (y los demás) y track. */
  const fila = (m) => {
    const abiertoM = abierto === m._k;
    const principal = equipoTRDe(m);
    const otros = equiposDe(m).filter((id) => id !== principal);
    return (
      <li key={m._k} id={`p-${m._k}`} className={`${abiertoM ? "bg-white/[0.05]" : ""} ${esActivo(m) ? "" : "opacity-60"}`}>
        <button type="button" aria-expanded={abiertoM} onClick={() => { setAbierto(abiertoM ? null : m._k); setConfirmarBaja(null); }}
          className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2.5 text-left transition hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-serene sm:grid-cols-[auto_minmax(0,1.1fr)_minmax(0,1fr)_11rem] lg:grid-cols-[auto_minmax(0,1.1fr)_minmax(0,1fr)_15rem]">
          <Chevron abierto={abiertoM} />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-sm font-bold text-sand">{m.nombre || <span className="text-sand/40">Nuevo compañero</span>}</span>
              {m.coordinador && <Etiqueta className="bg-[#9694FF] text-[#001391]">coord</Etiqueta>}
              {m.sinCorreos && <Etiqueta className="border border-white/25 text-sand/70">sin correos</Etiqueta>}
              {!esActivo(m) && <Etiqueta className="border border-white/25 text-sand/70">inactivo</Etiqueta>}
              {nuevas.has(m._k) && <Etiqueta className="bg-[#FFE761] text-[#001391]">nuevo</Etiqueta>}
            </span>
            <span className="block truncate text-[11.5px] text-sand/50 sm:hidden">{m.email}</span>
          </span>
          <span className="hidden truncate text-[12px] text-sand/55 sm:block">{m.email || "—"}</span>
          <span className="flex items-center justify-end gap-1.5">
            <span title={`Equipo principal: ${EQUIPO[principal].largo}`}
              className="rounded-full border px-2 py-0.5 text-[10.5px] font-bold"
              style={{ borderColor: rgba(PALETTE.lime, 0.55), background: rgba(PALETTE.lime, 0.1), color: mapAccent(PALETTE.lime) }}>
              <span className="sm:hidden">{EQUIPO[principal].corto}</span><span className="hidden sm:inline">{EQUIPO[principal].nombre}</span>
            </span>
            {otros.length > 0 && (
              <span title={`También en ${otros.map((id) => EQUIPO[id].nombre).join(" y ")}`} className="text-[10.5px] font-bold text-sand/45">
                +{otros.map((id) => EQUIPO[id].corto).join(" ")}
              </span>
            )}
            <span className="hidden w-16 text-right text-[11px] text-sand/45 lg:inline">{m.track === "tecnico" ? "técnico" : m.track || ""}</span>
          </span>
        </button>
        {abiertoM && editor(m)}
      </li>
    );
  };

  const visiblesEquipo = (team || []).filter((m) => (!filtro || equiposDe(m).includes(filtro)) && (coincide(m) || nuevas.has(m._k)));
  const grupos = EQUIPOS.map((e) => ({ e, miembros: visiblesEquipo.filter((m) => equipoTRDe(m) === e.id) })).filter((g) => g.miembros.length);
  const visiblesConsulta = consulta.filter((c) => coincide(c) || nuevas.has(c._k));

  const pestana = (id, nombre, n) => (
    <button type="button" role="tab" aria-selected={vista === id} onClick={() => { setVista(id); setConfirmarBaja(null); }}
      className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene ${vista === id ? "bg-[#9694FF] text-[#001391]" : "text-sand/65 hover:text-sand"}`}>
      {nombre} <span className={vista === id ? "opacity-70" : "text-sand/40"}>{n}</span>
    </button>
  );

  const bloqueo = conflictos.length ? `correo repetido: ${conflictos.join(", ")}` : consultaIncompleta ? "en consulta falta un nombre o un correo" : "";

  return (
    <main className="relative min-h-dvh w-full">
      <div aria-hidden className="pointer-events-none fixed inset-[-3%] -z-10 overflow-hidden">
        <span className="rdr-blob left-[-6%] top-[8%] h-80 w-80" style={{ background: PALETTE.purple }} />
        <span className="rdr-blob bottom-[-10%] right-[-2%] h-96 w-96" style={{ background: PALETTE.royal }} />
      </div>

      <div className="mx-auto w-full max-w-6xl px-5 pb-24 pt-cabecera sm:px-6">
        <header className="mb-5">
          <h1 className="mt-2 flex items-center gap-3 font-display text-4xl font-bold leading-none tracking-tight text-sand sm:text-5xl">
            <IconUsers size={34} className="text-purple" /> Gestión del equipo
          </h1>
          <p className="mt-3 max-w-2xl text-pretty text-sm text-sand/65">
            El equipo y, aparte, quien solo hace formaciones. Al guardar se sube a equipo.json y la web lo recoge en un par de minutos.
          </p>
          {!backendUrl && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-lg border border-canary/40 bg-canary/10 px-3 py-1.5 text-xs font-bold text-canary">
              <IconAlert size={13} /> Falta configurar &quot;equipoBackend&quot; en links.json (desplegar Codigo_Equipo.gs).
            </p>
          )}
        </header>

        {cargaErr && <p className={`${GLASS} p-5 text-sm ${TEXT.mandarin}`}>No se pudo cargar equipo.json.</p>}
        {!team && !cargaErr && <p className={`${GLASS} p-5 text-sm text-sand/60`}>Cargando equipo…</p>}

        {team && (
          <>
            {/* Barra de acciones */}
            <div className="z-10 mb-4 flex sm:sticky sm:top-cabecera flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-midnight/90 p-2.5 backdrop-blur">
              <div className="flex gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1" role="tablist" aria-label="Lista">
                {pestana("equipo", "Equipo", team.length)}
                {pestana("consulta", "Consulta", consulta.length)}
              </div>
              <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar nombre o correo"
                aria-label="Buscar persona" className={`${FIELD} w-full !py-1.5 text-xs sm:w-52`} />
              {vista === "equipo" ? (
                <button type="button" onClick={alta}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold text-sand/85 transition hover:border-white/30 hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene">
                  <IconPlus size={13} /> Añadir compañero
                </button>
              ) : (
                <button type="button" onClick={() => setBloque((b) => (b === null ? "" : null))} aria-expanded={bloque !== null}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold text-sand/85 transition hover:border-white/30 hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene">
                  <IconList size={13} /> Añadir en bloque
                </button>
              )}
              <label className="ml-auto flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-sand/55">
                Clave
                <input type="password" value={clave} onChange={(e) => setClave(e.target.value)}
                  placeholder="clave de coordinación" aria-label="Clave de coordinación"
                  className={`${FIELD} w-36 !py-1.5 text-xs`} />
              </label>
              <button
                type="button"
                disabled={!hayCambios || !backendUrl || !clave.trim() || estado.fase === "enviando" || !!bloqueo}
                onClick={guardar}
                className="inline-flex items-center gap-2 rounded-lg bg-[#88E783] px-4 py-2 text-xs font-bold text-[#001391] transition hover:brightness-95 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene"
              >
                {estado.fase === "enviando" ? (
                  <><span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#001391]/30 border-t-[#001391]" /> Guardando…</>
                ) : (
                  "Guardar cambios"
                )}
              </button>
            </div>

            {/* Avisos de estado */}
            {hayCambios && estado.fase !== "enviando" && (
              <p className="mb-3 text-[11.5px] font-bold text-canary">
                Cambios sin guardar{coordinadores === 0 ? " · ⚠ no puede quedar el equipo sin ningún coordinador activo" : ""}
                {bloqueo ? ` · ⚠ ${bloqueo}` : ""}
                {!clave.trim() ? " · introduce la clave de coordinación para poder guardar" : ""}
              </p>
            )}
            {estado.fase === "ok" && !hayCambios && (
              <p className="mb-3 rounded-lg border border-lime/40 bg-lime/[0.08] px-3 py-2 text-[12px]">
                <span className={`font-bold ${TEXT.lime}`}>Guardado y subido al repositorio.</span>{" "}
                <span className="text-sand/70">La web recoge el cambio en ~1-2 min (cuando termine el despliegue).</span>{" "}
                {estado.commitUrl && (
                  <a className="inline-flex items-center gap-1 underline decoration-dotted underline-offset-2 text-sand/85 hover:text-serene" href={estado.commitUrl} target="_blank" rel="noreferrer">
                    <IconExternal size={11} /> Ver commit
                  </a>
                )}
              </p>
            )}
            {vac && (
              <div className="mb-3 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">
                {vac.fase === "enviando" && <p className="text-[12px] text-sand/60">Vacaciones: comprobando que todo el equipo esté en el Excel…</p>}
                {vac.fase === "ok" && <ResultadoSincronizacion r={vac.r} />}
                {vac.fase === "error" && (
                  <p className="text-[12px] font-bold text-mandarin">
                    Vacaciones: no se pudo comprobar el Excel ({vac.error}). Puedes repetirlo en Vacaciones → Personas → «Sincronizar con Gestión de equipo».
                  </p>
                )}
              </div>
            )}
            {estado.fase === "error" && (
              <p className="mb-3 rounded-lg border border-mandarin/50 bg-mandarin/10 px-3 py-2 text-xs font-bold text-mandarin">
                No se pudo guardar: {estado.error}
                {/(401|Bad credentials)/i.test(estado.error) && (
                  <span className="mt-1.5 block font-normal text-sand/80">
                    La clave de GitHub del backend (propiedad <b>GITHUB_TOKEN</b> del Apps Script de equipo) ha caducado o se ha revocado.
                    Genera una nueva en GitHub (Settings → Developer settings → Fine-grained tokens, propietario <b>rd-s-nfq</b>, solo el repositorio
                    team-hub, permiso <b>Contents: Read and write</b>), pégala en Propiedades del script y vuelve a pulsar «Guardar cambios»:
                    tus cambios siguen aquí mientras no cierres la página.
                  </span>
                )}
              </p>
            )}

            {vista === "equipo" ? (
              <>
                <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Filtrar por equipo">
                  {[{ id: "", nombre: "Todos" }, ...EQUIPOS].map((e) => (
                    <button key={e.id || "todos"} type="button" aria-pressed={filtro === e.id} onClick={() => setFiltro(e.id)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene ${filtro === e.id ? "border-purple/70 bg-purple/15 text-purple" : "border-white/15 text-sand/60 hover:text-sand"}`}>
                      {e.nombre}{" "}
                      <span className="text-sand/45">{e.id ? team.filter((m) => equiposDe(m).includes(e.id)).length : team.length}</span>
                    </button>
                  ))}
                </div>
                {grupos.length === 0 ? (
                  <p className={`${GLASS} p-5 text-sm text-sand/60`}>Nadie coincide con «{busca}».</p>
                ) : (
                  <div className="grid gap-4">
                    {grupos.map(({ e, miembros }) => (
                      <section key={e.id} className={`${GLASS} overflow-hidden`} aria-label={`Equipo principal ${e.nombre}`}>
                        <h2 className="flex items-baseline gap-2 border-b border-white/10 px-4 py-2.5">
                          <span className="font-display text-base font-bold text-sand">{e.nombre}</span>
                          <span className="text-[11px] font-bold text-sand/45">{miembros.length} · equipo principal</span>
                        </h2>
                        <ul className="divide-y divide-white/[0.07]">{miembros.map(fila)}</ul>
                      </section>
                    ))}
                  </div>
                )}
                <p className="mt-4 text-[11px] text-sand/45">
                  {team.length} miembros{inactivos ? ` (${inactivos} inactivo${inactivos === 1 ? "" : "s"}: sin correos, avisos ni listas)` : ""} · {coordinadores} con rol de coordinador · agrupados por equipo principal (el del Time Report); «+MA», «+CS»… son sus otros equipos.
                </p>
              </>
            ) : (
              <>
                <p className="mb-3 max-w-3xl text-[12.5px] text-sand/60">
                  Personas que solo hacen formaciones: entran únicamente a Formación, con su nombre y su correo de NFQ. No forman parte del equipo:
                  no reciben correos ni aparecen en Time Report, vacaciones, guardias ni comidas.
                </p>

                {bloque !== null && (
                  <section className={`${GLASS} mb-4 p-4`} aria-label="Añadir en bloque">
                    <label className="block">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-sand/55">Pega la lista · una persona por línea</span>
                      <textarea value={bloque} onChange={(e) => setBloque(e.target.value)} rows={6} autoFocus spellCheck={false}
                        placeholder={"Ana García, ana.garcia@nfq.es\nLuis Pérez <luis.perez@nfq.es>\nmarta.ruiz@nfq.es"}
                        className={`${FIELD} mt-1.5 block w-full resize-y font-mono !text-[12px] leading-relaxed`} />
                    </label>
                    <p className="mt-1.5 text-[11px] text-sand/45">Vale copiar dos columnas de Excel (nombre y correo). Si solo pones el correo, el nombre se saca de él.</p>
                    {lectura && (lectura.validas.length > 0 || lectura.errores.length > 0) && (
                      <div className="mt-3 grid gap-2">
                        {lectura.validas.length > 0 && (
                          <p className="text-[12px] text-sand/75">
                            <span className={`font-bold ${TEXT.lime}`}>{lectura.validas.length} para añadir:</span>{" "}
                            {lectura.validas.map((p) => p.nombre).join(", ")}
                          </p>
                        )}
                        {lectura.errores.length > 0 && (
                          <ul className="grid gap-0.5 text-[11.5px]">
                            {lectura.errores.map((er) => (
                              <li key={er.n} className="text-sand/60">
                                <span className="font-bold text-mandarin">Línea {er.n}: {er.motivo}</span> · <span className="font-mono">{er.texto}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button type="button" onClick={anadirBloque} disabled={!lectura || !lectura.validas.length}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#9694FF] px-3 py-1.5 text-xs font-bold text-[#001391] transition hover:brightness-95 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene">
                        <IconPlus size={13} /> Añadir {lectura && lectura.validas.length ? lectura.validas.length : ""} a consulta
                      </button>
                      <button type="button" onClick={() => setBloque(null)} className="rounded-lg px-3 py-1.5 text-xs font-bold text-sand/55 hover:text-sand">Cerrar</button>
                      {lectura && lectura.errores.length > 0 && lectura.validas.length > 0 && (
                        <span className="text-[11px] text-sand/45">Las líneas con problemas se quedan en el cuadro para corregirlas.</span>
                      )}
                    </div>
                  </section>
                )}

                {consulta.length === 0 ? (
                  <div className={`${GLASS} p-5 text-sm text-sand/60`}>
                    Aún no hay nadie en consulta.{" "}
                    {bloque === null && (
                      <button type="button" onClick={() => setBloque("")} className="font-bold text-serene underline decoration-dotted underline-offset-2">Añadir en bloque</button>
                    )}
                  </div>
                ) : visiblesConsulta.length === 0 ? (
                  <p className={`${GLASS} p-5 text-sm text-sand/60`}>Nadie coincide con «{busca}».</p>
                ) : (
                  <section className={`${GLASS} overflow-hidden`} aria-label="Consulta">
                    <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] gap-3 border-b border-white/10 px-4 py-2 text-[9.5px] font-bold uppercase tracking-wide text-sand/45 sm:grid">
                      <span>Nombre</span><span>Correo de NFQ</span><span className="w-7" />
                    </div>
                    <ul className="divide-y divide-white/[0.07]">
                      {visiblesConsulta.map((c) => (
                        <li key={c._k} id={`p-${c._k}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <input type="text" value={c.nombre || ""} onChange={(e) => updConsulta(c._k, "nombre", e.target.value)} aria-label="Nombre"
                              className="min-w-0 flex-1 rounded bg-transparent px-1 py-1 text-sm font-bold text-sand hover:bg-white/[0.05] focus-visible:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-serene" />
                            {nuevas.has(c._k) && <Etiqueta className="bg-[#FFE761] text-[#001391]">nuevo</Etiqueta>}
                          </span>
                          <input type="email" value={c.email || ""} onChange={(e) => updConsulta(c._k, "email", e.target.value)} aria-label={`Correo de ${c.nombre || "esta persona"}`}
                            className="order-3 col-span-2 min-w-0 rounded bg-transparent px-1 py-1 text-[12.5px] text-sand/70 hover:bg-white/[0.05] focus-visible:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-serene sm:order-none sm:col-span-1" />
                          {confirmarBaja === c._k ? (
                            <span className="flex items-center gap-1 text-[11px]">
                              <button type="button" onClick={() => bajaConsulta(c._k)} className="rounded-md bg-mandarin px-2 py-1 font-bold text-[#001391]">Quitar</button>
                              <button type="button" onClick={() => setConfirmarBaja(null)} className="rounded-md border border-white/20 px-2 py-1 text-sand/70">No</button>
                            </span>
                          ) : (
                            <button type="button" onClick={() => setConfirmarBaja(c._k)} aria-label={`Quitar a ${c.nombre || "esta persona"}`}
                              className="grid h-7 w-7 place-items-center rounded-md text-sand/40 transition hover:bg-white/10 hover:text-mandarin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-serene">
                              <IconX size={14} />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                <p className="mt-4 text-[11px] text-sand/45">
                  {consulta.length} en consulta · el id de cada uno (el de sus certificados de formación) se saca de su correo.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
