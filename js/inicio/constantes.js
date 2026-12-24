// ══════════════════════════════════════════════════════════════════
//  MiVía — Constantes de la página pública
// ══════════════════════════════════════════════════════════════════

export const CUCUTA = [7.8939, -72.5078];

// Mismos estados y nombres que la app móvil (los rechazados no se muestran al público)
export const ETIQUETA_ESTADO = { pending: "Pendiente", review: "En revisión", progress: "En reparación", done: "Reparado" };
export const CLASE_ESTADO    = { pending: "badge-pending", review: "badge-review", progress: "badge-progress", done: "badge-done" };

// Los colores de gravedad viven en css/index.css (--sev-critico, --sev-moderado, --sev-leve)
export const ETIQUETA_GRAVEDAD = { critico: "Crítico", moderado: "Moderado", leve: "Leve" };
export const ORDEN_GRAVEDAD    = ["critico", "moderado", "leve"];
export const claseGravedad     = g => (g in ETIQUETA_GRAVEDAD ? g : "sin");

/** En el mapa y en la lista solo van los reportes abiertos; los reparados
 *  quedan en el historial de quien los hizo (app) y en las estadísticas. */
export const estaAbierto = r => ["pending", "review", "progress"].includes(r.status);

// Parte visible de la hoja plegada en celular. Debe coincidir con --asomo de css/index.css
export const ASOMO_HOJA = 120;

// Lista de reportes y radio de búsqueda
export const PAGINA_LISTA   = 15;                      // reportes por "página"
export const RADIO_INICIAL  = 2;                       // km
export const ZOOM_POR_RADIO = { 1: 15, 2: 14, 5: 13 };

// Fotos: se validan aquí y se reducen en backend/reportes-service.js antes de subirlas
export const FOTOS = {
    maxCantidad: 5,
    maxMb: 5,
    maxBytes: 5 * 1024 * 1024,
    tipos: ["image/jpeg", "image/png", "image/webp"]
};

// Un reporte cada 5 minutos por navegador (el servidor tiene su propio límite)
export const ESPERA_ENTRE_REPORTES_MS = 5 * 60 * 1000;

// Distancia a la que un reporte abierto se considera el mismo daño
export const RADIO_DUPLICADO_M = 50;

const DIA = 24 * 3600 * 1000;
// Reportes de ejemplo para el modo demo (sin Supabase configurado).
// RPT-004 y RPT-006 traen timestamp/resolvedAt para que la cifra de "Resolución" funcione.
export const REPORTES_DEMO = [
    { id: "RPT-001", type: "Hueco / Bache",        address: "Av. 5 con Calle 10, Caobos",       severity: "critico",  status: "pending",  lat: 7.8990, lng: -72.5050, desc: "Hueco de ~50 cm. Riesgo para motos.",           date: "Hace 2 días" },
    { id: "RPT-002", type: "Grieta en pavimento",  address: "Calle 13 #8-40, La Playa",         severity: "moderado", status: "progress", lat: 7.8920, lng: -72.5120, desc: "Grieta longitudinal de 3 m en carril derecho.", date: "Hace 3 días" },
    { id: "RPT-003", type: "Hundimiento",          address: "Av. Libertadores Km 2",            severity: "critico",  status: "pending",  lat: 7.8870, lng: -72.4990, desc: "Hundimiento severo con acumulación de agua.",   date: "Hace 1 día" },
    { id: "RPT-004", type: "Bordillo deteriorado", address: "Calle 7 con Av. 4, Centro",        severity: "leve",     status: "done",     lat: 7.9010, lng: -72.5080, desc: "Bordillo roto afecta andén peatonal.",          date: "Hace 1 semana",
        timestamp: new Date(Date.now() - 9 * DIA), resolvedAt: new Date(Date.now() - 7 * DIA) },
    { id: "RPT-005", type: "Hueco / Bache",        address: "Barrio Atalaya, Cra 12",           severity: "moderado", status: "progress", lat: 7.8960, lng: -72.5200, desc: "Múltiples huecos en 30 m de vía.",              date: "Hace 4 días" },
    { id: "RPT-006", type: "Falta señalización",   address: "Intersección Av. 0 con Calle 9",   severity: "leve",     status: "done",     lat: 7.9040, lng: -72.5010, desc: "Señal de 'Ceda el paso' desaparecida.",         date: "Hace 2 semanas",
        timestamp: new Date(Date.now() - 20 * DIA), resolvedAt: new Date(Date.now() - 14 * DIA) },
    { id: "RPT-007", type: "Grieta en pavimento",  address: "Diagonal Santander, Sector Norte", severity: "moderado", status: "pending",  lat: 7.9070, lng: -72.5160, desc: "Grieta transversal de 2 m, riesgo vehicular.",  date: "Hace 5 horas" },
];
