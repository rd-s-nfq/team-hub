// Iconos locales de la página "¿Qué es Comms Surveillance?" (mismo estilo
// Lucide, trazo 1.8, currentColor, que components/queesrdr/icons.jsx — pero
// SIN tocar aquel fichero: cada welcome pack lleva su propio subconjunto).

const S = ({ children, size = 22, fill = "none", ...p }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...p}
  >
    {children}
  </svg>
);

export const IconScale = (p) => (<S {...p}><path d="M12 3v18" /><path d="M8 21h8" /><path d="M4 7h16" /><path d="m6 7-3 6a3 3 0 0 0 6 0L6 7Z" /><path d="m18 7-3 6a3 3 0 0 0 6 0l-3-6Z" /></S>);
export const IconMail = (p) => (<S {...p}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m2 7 10 6L22 7" /></S>);
export const IconPhone = (p) => (<S {...p}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z" /></S>);
export const IconShield = (p) => (<S {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /></S>);
export const IconFlow = (p) => (<S {...p}><rect x="2" y="9" width="5" height="6" rx="1" /><rect x="17" y="9" width="5" height="6" rx="1" /><path d="M7 12h10" /><path d="m13.5 8.5 3.5 3.5-3.5 3.5" /></S>);
export const IconLayers = (p) => (<S {...p}><path d="m12 2 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5" /><path d="m3 17 9 5 9-5" /></S>);
export const IconDatabase = (p) => (<S {...p}><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></S>);
export const IconGauge = (p) => (<S {...p}><path d="M12 14 15 11" /><circle cx="12" cy="14" r="8" /><path d="M9 4.5 9.5 2M15 4.5 14.5 2M4.5 9 2 9.5M4.5 15 2 14.5" /></S>);
export const IconArrowRight = (p) => (<S {...p}><path d="M5 12h14M13 6l6 6-6 6" /></S>);
export const IconBook = (p) => (<S {...p}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></S>);
