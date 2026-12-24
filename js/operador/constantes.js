// ══════════════════════════════════════════════════════════════════
//  MiVía — Constantes del panel del operador
// ══════════════════════════════════════════════════════════════════

export const CUCUTA = [7.8939, -72.5078];

export const ETIQUETA_GRAVEDAD = { critico: "🔴 Crítico", moderado: "🟠 Moderado", leve: "🟢 Leve" };
// Mismos 5 estados y nombres que la app móvil
export const ETIQUETA_ESTADO = { pending: "Pendiente", review: "En revisión", progress: "En reparación", done: "Reparado", rejected: "Rechazado" };
export const ESTADOS = Object.keys(ETIQUETA_ESTADO);

// Colores de gravedad: los de --coral / --gold / --green de theme.css
export const COLOR_GRAVEDAD = { critico: "#F0384F", moderado: "#FFA726", leve: "#2FD480" };
// Peso de cada gravedad en el mapa de calor
export const PESO_GRAVEDAD  = { critico: 1.0, moderado: 0.6, leve: 0.3 };

export const REPORTES_POR_PAGINA = 10;

export const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
