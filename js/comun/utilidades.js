// ══════════════════════════════════════════════════════════════════
//  MiVía — Fechas, distancias y tiempos de reparación
//  (los usan la página pública y el panel del operador)
// ══════════════════════════════════════════════════════════════════

/** Convierte lo que venga (Date, texto ISO, número, Timestamp) en Date, o null. */
export function aFecha(valor) {
    if (!valor) return null;
    if (typeof valor.toDate === "function") return valor.toDate();
    if (valor.seconds) return new Date(valor.seconds * 1000);
    const d = valor instanceof Date ? valor : new Date(valor);
    return isNaN(d.getTime()) ? null : d;
}

/**
 * "Hace 5 min", "Hace 2 días"…
 * @param {*} valor  fecha del reporte
 * @param {string} [vacio]  texto si no hay fecha
 */
export function haceCuanto(valor, vacio = "—") {
    const fecha = aFecha(valor);
    if (!fecha) return vacio;
    const s = Math.floor((Date.now() - fecha.getTime()) / 1000);
    if (s < 60)    return "Hace un momento";
    if (s < 3600)  return `Hace ${Math.floor(s / 60)} min`;
    if (s < 86400) return `Hace ${Math.floor(s / 3600)} h`;
    const d = Math.floor(s / 86400);
    return `Hace ${d} ${d === 1 ? "día" : "días"}`;
}

/** Fecha completa en formato colombiano (para el CSV). */
export function fechaCompleta(valor) {
    const fecha = aFecha(valor);
    return fecha ? fecha.toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" }) : "";
}

/** Distancia en metros entre dos puntos (fórmula del haversine). */
export function distanciaMetros(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const rad = x => x * Math.PI / 180;
    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2
        + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.asin(Math.sqrt(a));
}

/**
 * Horas entre la creación de un reporte (timestamp) y su reparación (resolvedAt).
 * null si falta alguno de los dos: nunca se inventa un número.
 */
export function horasDeResolucion(reporte) {
    const inicio = aFecha(reporte.timestamp);
    const fin    = aFecha(reporte.resolvedAt);
    if (!inicio || !fin) return null;
    const ms = fin.getTime() - inicio.getTime();
    return ms > 0 ? ms / 3600000 : null;
}

/** Promedio de horasDeResolucion() de una lista, o null si ninguno tiene los datos. */
export function promedioHorasResolucion(reportes) {
    const horas = reportes.map(horasDeResolucion).filter(h => h != null);
    if (!horas.length) return null;
    return horas.reduce((suma, h) => suma + h, 0) / horas.length;
}
