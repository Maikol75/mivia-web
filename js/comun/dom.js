// ══════════════════════════════════════════════════════════════════
//  MiVía — Ayudas para el DOM (página pública y panel del operador)
// ══════════════════════════════════════════════════════════════════

/** Atajo de document.getElementById */
export const $ = id => document.getElementById(id);

/** Escapa texto (por ejemplo, lo que escribió un ciudadano) antes de meterlo en HTML. */
export function escHtml(texto) {
    if (texto == null) return "";
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/** Icono del sprite SVG de la página (<symbol id="i-...">). */
export const ico = nombre => `<svg class="ico" aria-hidden="true"><use href="#i-${nombre}"/></svg>`;

/** Cambia el contenido de un botón por icono + texto. */
export function textoBoton(boton, icono, texto) {
    boton.innerHTML = `${ico(icono)}<span>${escHtml(texto)}</span>`;
}

/**
 * Un solo escuchador de clics para toda la página.
 * Cada elemento con data-accion="nombre" ejecuta acciones[nombre](elemento, evento).
 * Sirve también para el HTML que se genera después (listas, popups del mapa),
 * así que ningún botón necesita onclick="..." ni funciones en window.
 * @param {Record<string, (el: HTMLElement, e: MouseEvent) => void>} acciones
 */
export function conectarAcciones(acciones, raiz = document) {
    raiz.addEventListener("click", e => {
        const el = e.target.closest("[data-accion]");
        if (!el) return;
        const accion = acciones[el.dataset.accion];
        if (accion) accion(el, e);
    });
}

/** Hace "saltar" un número cuando cambia (clase .bump del CSS). */
export function resaltarCambio(el) {
    el.classList.add("bump");
    setTimeout(() => el.classList.remove("bump"), 350);
}
