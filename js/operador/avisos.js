// ══════════════════════════════════════════════════════════════════
//  MiVía — Avisos flotantes (toast) del panel del operador
// ══════════════════════════════════════════════════════════════════

import { $ } from "../comun/dom.js";

let temporizador = null;

export function mostrarAviso(icono, mensaje) {
    $("toast-icon").textContent = icono;
    $("toast-msg").textContent  = mensaje;
    const toast = $("toast");
    toast.classList.add("show");
    clearTimeout(temporizador);
    temporizador = setTimeout(() => toast.classList.remove("show"), 3500);
}
