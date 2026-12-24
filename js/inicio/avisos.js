// ══════════════════════════════════════════════════════════════════
//  MiVía — Avisos flotantes (toast) de la página pública
// ══════════════════════════════════════════════════════════════════

import { $ } from "../comun/dom.js";

const ICONO = { ok: "check", aviso: "alerta", error: "alerta", info: "info" };
let temporizador = null;

/** @param {"ok"|"aviso"|"error"|"info"} tono */
export function mostrarAviso(tono, mensaje) {
    const toast = $("toast");
    $("toast-icon").setAttribute("href", `#i-${ICONO[tono] || "info"}`);
    $("toast-msg").textContent = mensaje;
    toast.className = `toast toast--${tono} show`;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => toast.classList.remove("show"), 3500);
}
