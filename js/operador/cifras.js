// ══════════════════════════════════════════════════════════════════
//  MiVía — Tarjetas de cifras del panel
// ══════════════════════════════════════════════════════════════════

import { $ } from "../comun/dom.js";
import { promedioHorasResolucion } from "../comun/utilidades.js";
import { estado } from "./estado.js";

export function actualizarCifras() {
    const r = estado.reportes;
    ponerNumero("s-total",    r.length);
    ponerNumero("s-pending",  r.filter(x => x.status === "pending").length);
    ponerNumero("s-progress", r.filter(x => x.status === "review" || x.status === "progress").length);
    ponerNumero("s-done",     r.filter(x => x.status === "done").length);

    // Misma cuenta que la cifra "Resolución" de la página pública
    const horas = promedioHorasResolucion(r);
    $("s-avg-time").textContent = horas == null
        ? "—"
        : horas < 48 ? `${Math.round(horas)}h` : `${Math.round(horas / 24)}d`;
}

function ponerNumero(id, valor) {
    const el = $(id);
    if ((parseInt(el.textContent) || 0) === valor) return;
    el.textContent = valor;
    el.style.transform = "scale(1.15)";
    setTimeout(() => { el.style.transform = ""; el.style.transition = "transform .3s"; }, 200);
}
