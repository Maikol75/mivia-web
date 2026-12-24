// ══════════════════════════════════════════════════════════════════
//  MiVía — Cifras del panel: reportes, pendientes, reparados y resolución
// ══════════════════════════════════════════════════════════════════

import { $, resaltarCambio } from "../comun/dom.js";
import { promedioHorasResolucion } from "../comun/utilidades.js";
import { estado } from "./estado.js";

export function actualizarCifras() {
    const r = estado.reportes;
    ponerNumero("stat-total",   r.length);
    ponerNumero("stat-pending", r.filter(x => x.status === "pending").length);
    ponerNumero("stat-done",    r.filter(x => x.status === "done").length);
    ponerResolucion();
}

function ponerNumero(id, valor) {
    const el = $(id);
    if (!el) return;
    const antes = parseInt(el.textContent) || 0;
    el.textContent = valor;
    if (antes !== valor) resaltarCambio(el);
}

/**
 * Tiempo promedio entre la creación de un reporte y su reparación.
 * Solo cuenta los que tienen ambas fechas: mejor "—" que un número inventado.
 */
function ponerResolucion() {
    const el = $("stat-avg");
    if (!el) return;
    const horas = promedioHorasResolucion(estado.reportes);
    const html = horas == null
        ? "—"
        : horas < 48
            ? `${Math.round(horas)}<span>h</span>`
            : `${Math.round(horas / 24)}<span>d</span>`;
    if (el.innerHTML !== html) {
        el.innerHTML = html;
        resaltarCambio(el);
    }
}
