// ══════════════════════════════════════════════════════════════════
//  MiVía — Estado compartido del panel del operador
// ══════════════════════════════════════════════════════════════════

export const estado = {
    /** Reportes que puede ver y gestionar quien entró (el moderador, solo los de su municipio) */
    reportes: [],
    /** Solo el rol "admin" ve todos los municipios y las estadísticas */
    esAdmin: false,
    /** Municipio que atiende el moderador */
    miCiudadId: null,
    /** Reporte abierto en el detalle */
    abiertoId: null,
};

export const buscarReporte = id => estado.reportes.find(r => String(r.id) === String(id));

/** ¿Quien entró puede gestionar este reporte? (admin, o moderador de su municipio) */
export const puedeGestionar = r => estado.esAdmin || (r.ciudadId != null && r.ciudadId === estado.miCiudadId);
