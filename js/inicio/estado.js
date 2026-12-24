// ══════════════════════════════════════════════════════════════════
//  MiVía — Estado compartido de la página pública
//  Lo que varios módulos necesitan leer. El estado que solo usa un
//  módulo (el pin, las fotos del formulario, la galería…) vive en ese módulo.
// ══════════════════════════════════════════════════════════════════

import { PAGINA_LISTA, RADIO_INICIAL } from "./constantes.js";

export const estado = {
    /** Reportes visibles para el público (sin los rechazados) */
    reportes: [],
    /** true si hay Supabase; false en modo demo */
    enVivo: false,
    /** { lat, lng } del último reporte enviado, para mostrarlo al cerrar el aviso */
    ultimoReporte: null,

    /** { lat, lng } de quien visita, si dio permiso */
    ubicacion: null,
    /** pendiente | buscando | ok | denegado | error */
    geo: "pendiente",
    /** 1 | 2 | 5 | "ciudad" */
    radioKm: RADIO_INICIAL,
    /** Cuántos reportes muestra la lista ("Ver más" lo aumenta) */
    limiteLista: PAGINA_LISTA,
};

export const buscarReporte = id => estado.reportes.find(r => String(r.id) === String(id));
