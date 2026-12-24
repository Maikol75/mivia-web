// ══════════════════════════════════════════════════════════════════
//  MiVía — Panel lateral / hoja inferior (#hoja)
//
//  El panel tiene dos vistas: "reportes" (lista y cifras) y "reportar"
//  (formulario). En computador flota a la izquierda y se puede minimizar;
//  en celular es una hoja inferior que se pliega para dejar ver el mapa.
// ══════════════════════════════════════════════════════════════════

import { $, ico } from "../comun/dom.js";
import { ASOMO_HOJA } from "./constantes.js";
import { mapa } from "./mapa.js";
import { modoPinActivo, desactivarModoPin } from "./pin.js";

const mqMovil = window.matchMedia("(max-width: 899px)");
export const esMovil = () => mqMovil.matches;

export const vistaActual = () => $("hoja").dataset.vista;
const hojaPlegada = () => $("hoja").classList.contains("hoja--plegada");

/* ──────────── Plegar (celular) ──────────── */
export function plegarHoja(plegar) {
    const agarre = $("hoja-agarre");
    if (!esMovil()) plegar = false;
    $("hoja").classList.toggle("hoja--plegada", plegar);
    agarre.setAttribute("aria-expanded", String(!plegar));
    agarre.setAttribute("aria-label", plegar ? "Mostrar el panel" : "Ocultar el panel");
    actualizarAlturaHoja();
}

/** Alto de la parte del panel que tapa el mapa (solo en celular). */
export function alturaHojaVisible() {
    if (!esMovil()) return 0;
    return hojaPlegada() ? ASOMO_HOJA : $("hoja").offsetHeight;
}

/** Los controles de Leaflet (atribución) suben con la hoja en celular. */
function actualizarAlturaHoja() {
    document.documentElement.style.setProperty("--hoja-visible", alturaHojaVisible() + "px");
}

/* ──────────── Minimizar (computador) ──────────── */
const CLAVE_MINIMIZADO = "mivia-panel-minimizado";

export function minimizarPanel(min) {
    const boton = $("btn-minimizar");
    $("hoja").classList.toggle("hoja--minimizada", min);
    boton.setAttribute("aria-expanded", String(!min));
    boton.setAttribute("aria-label", min ? "Expandir el panel" : "Minimizar el panel");
    boton.innerHTML = ico(min ? "expandir" : "minimizar");
    try { localStorage.setItem(CLAVE_MINIMIZADO, min ? "1" : "0"); } catch { /* modo privado */ }
}

export function alternarMinimizado() {
    minimizarPanel(!$("hoja").classList.contains("hoja--minimizada"));
}

export function configurarHoja() {
    const agarre = $("hoja-agarre");

    // Tocar el agarre pliega/despliega; deslizarlo hacia abajo/arriba también.
    let y0 = null;
    agarre.addEventListener("pointerdown", e => { y0 = e.clientY; agarre.setPointerCapture(e.pointerId); });
    agarre.addEventListener("pointerup", e => {
        if (y0 == null) return;
        const dy = e.clientY - y0;
        y0 = null;
        if (dy > 24)       plegarHoja(true);
        else if (dy < -24) plegarHoja(false);
        else               plegarHoja(!hojaPlegada());
    });
    agarre.addEventListener("pointercancel", () => { y0 = null; });
    // Teclado (Enter / Espacio): el clic llega sin eventos de puntero
    agarre.addEventListener("click", e => { if (e.detail === 0) plegarHoja(!hojaPlegada()); });

    new ResizeObserver(actualizarAlturaHoja).observe($("hoja"));
    mqMovil.addEventListener("change", () => plegarHoja(false));
    actualizarAlturaHoja();

    let minimizado = false;
    try { minimizado = localStorage.getItem(CLAVE_MINIMIZADO) === "1"; } catch { /* modo privado */ }
    if (minimizado) minimizarPanel(true);
}

/* ──────────── Cambiar de vista ──────────── */
export function abrirFormulario({ expandir = true } = {}) {
    const hoja = $("hoja");
    if (hoja.classList.contains("hoja--minimizada")) minimizarPanel(false);
    hoja.dataset.vista = "reportar";
    hoja.scrollTop = 0;
    if (expandir) {
        plegarHoja(false);
        $("damage-type").focus({ preventScroll: true });
    }
}

export function cerrarFormulario() {
    if (modoPinActivo()) desactivarModoPin();
    const hoja = $("hoja");
    hoja.dataset.vista = "reportes";
    hoja.scrollTop = 0;
}

/* ──────────── Mover el mapa sin que lo tape el panel ──────────── */
/**
 * Centra el mapa en un punto, teniendo en cuenta lo que tapa el panel:
 * en computador el panel ocupa la izquierda; en celular, la parte de abajo.
 */
export function centrarEn(lat, lng, zoom = 16) {
    if (!lat || !lng) return;
    let ox = 0, oy = 0;
    if (esMovil()) {
        const barraAbajo = $("barra").getBoundingClientRect().bottom;
        oy = (barraAbajo - alturaHojaVisible()) / 2;
    } else {
        const hoja = $("hoja");
        ox = (hoja.offsetLeft + hoja.offsetWidth) / 2;
    }
    const punto = mapa.project([lat, lng], zoom).subtract([ox, oy]);
    mapa.flyTo(mapa.unproject(punto, zoom), zoom, { duration: .8 });
}

/** Lleva el mapa a un punto; en celular pliega la hoja para que se vea. */
export function irA(lat, lng, zoom = 16) {
    if (!lat || !lng) return;
    plegarHoja(true);
    centrarEn(lat, lng, zoom);
}

/** Opciones de popup para que el auto-desplazamiento no lo deje bajo el panel o la barra. */
export function opcionesPopup(extra = {}) {
    const movil = esMovil();
    const hoja = $("hoja");
    return {
        maxWidth: 300,
        autoPanPaddingTopLeft:     movil ? [12, 76] : [hoja.offsetLeft + hoja.offsetWidth + 16, 24],
        autoPanPaddingBottomRight: movil ? [12, ASOMO_HOJA + 12] : [16, 16],
        ...extra
    };
}
