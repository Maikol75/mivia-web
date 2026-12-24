// ══════════════════════════════════════════════════════════════════
//  MiVía — Exportar a CSV los reportes filtrados
// ══════════════════════════════════════════════════════════════════

import { fechaCompleta, horasDeResolucion } from "../comun/utilidades.js";
import { ETIQUETA_GRAVEDAD, ETIQUETA_ESTADO } from "./constantes.js";
import { reportesFiltrados } from "./tabla.js";
import { mostrarAviso } from "./avisos.js";

const COLUMNAS = [
    "ID", "Tipo de daño", "Dirección", "Severidad", "Estado",
    "Descripción", "Reportado por", "Latitud", "Longitud",
    "Fecha del reporte", "Fecha de resolución", "Tiempo de resolución (h)",
    "Cantidad de fotos", "URLs de fotos", "Apoyos (Yo también lo vi)", "Fotos de después", "Municipio"
];

/** Valor entre comillas dobles, con las comillas internas duplicadas (RFC 4180). */
function campo(valor) {
    if (valor == null) return '""';
    return `"${String(valor).replace(/"/g, '""')}"`;
}

function filaCsv(r) {
    const horas = horasDeResolucion(r);
    return [
        r.id || "",
        r.type || "",
        r.address || "",
        ETIQUETA_GRAVEDAD[r.severity] || r.severity || "",
        ETIQUETA_ESTADO[r.status] || r.status || "",
        r.desc || "",
        r.reporter || "Ciudadano anónimo",
        r.lat != null ? Number(r.lat).toFixed(5) : "",
        r.lng != null ? Number(r.lng).toFixed(5) : "",
        fechaCompleta(r.timestamp),
        r.resolvedAt ? fechaCompleta(r.resolvedAt) : "",
        horas != null ? horas.toFixed(1) : "",
        r.photos ? r.photos.length : 0,
        r.photos ? r.photos.join(" | ") : "",
        r.apoyos || 0,
        r.afterPhotos ? r.afterPhotos.join(" | ") : "",
        r.municipio || ""
    ];
}

/**
 * Descarga un .csv con los reportes que cumplen los filtros y la búsqueda
 * activos (los mismos de la tabla). Usa ";" para que Excel en es-CO lo abra
 * en columnas, y BOM UTF-8 para que se vean bien las tildes y la "ñ".
 */
export function exportarCsv() {
    const reportes = reportesFiltrados();
    if (!reportes.length) {
        mostrarAviso("⚠️", "No hay reportes para exportar con estos filtros");
        return;
    }

    const lineas = [COLUMNAS, ...reportes.map(filaCsv)].map(fila => fila.map(campo).join(";"));
    const contenido = "\uFEFF" + lineas.join("\r\n");

    const url = URL.createObjectURL(new Blob([contenido], { type: "text/csv;charset=utf-8;" }));
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `mivia-reportes-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);

    mostrarAviso("⬇️", `${reportes.length} reporte(s) exportado(s) a CSV`);
}
