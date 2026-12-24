// ══════════════════════════════════════════════════════════════════
//  MiVía — Buscador de lugares
//
//  1) Catálogo propio de MiVía (tabla `lugares`): instantáneo, entiende
//     "HUEM", "UFPS", "terminal".
//  2) Nominatim (OpenStreetMap) como respaldo: direcciones de calle y lo
//     que no esté en el catálogo.
//  Se usa en el buscador de la barra y en "Dirección aproximada".
// ══════════════════════════════════════════════════════════════════

import { $, escHtml, ico } from "../comun/dom.js";
import { distanciaMetros } from "../comun/utilidades.js";
import { geocodeAddress } from "../../backend/geocoding-service.js";
import { cargarLugares, buscarEnCatalogo, lugaresDestacados, normalizar, TIPO_LUGAR } from "../../backend/lugares-service.js";
import { estado } from "./estado.js";
import { mapa } from "./mapa.js";
import { abrirFormulario, centrarEn, irA, opcionesPopup } from "./panel.js";
import { ponerPin } from "./pin.js";
import { actualizarPasos } from "./formulario.js";
import { mostrarAviso } from "./avisos.js";

const ESPERA_NOMINATIM_MS = 400;
// "Calle 10 # 5-20", "Av 0 con 11", "Kr 7"… → esto lo resuelve Nominatim, no el catálogo
const PARECE_DIRECCION = /\d|^(calle|cl|carrera|cra|kr|cr|avenida|av|diagonal|dg|transversal|tv|autopista|anillo)\b/i;

/* ──────────── Las dos cajas de búsqueda ──────────── */
export function conectarBuscadores() {
    // Barra superior: lleva el mapa al lugar
    const barra = $("buscar-lugar");
    crearAutocompletado({
        input: barra,
        caja: $("buscar-sugerencias"),
        contenedor: $("barra"),
        alElegir: s => { barra.value = s.mainName; mostrarLugar(s); }
    });
    barra.addEventListener("input", () => { if (!barra.value) quitarLugar(); });

    // Formulario: marca el punto del daño
    crearAutocompletado({
        input: $("address"),
        caja: $("address-suggestions"),
        contenedor: document.querySelector("#report-form .address-wrap"),
        alElegir: s => {
            $("address").value = textoDireccion(s);
            ponerPin(s.lat, s.lng);
            centrarEn(s.lat, s.lng, 17);
            mostrarAviso("ok", `Ubicación encontrada: ${s.mainName}`);
        }
    });
}

function textoDireccion(s) {
    return s.mainName + (s.subName ? `, ${s.subName.split(",")[0]}` : "");
}

/* ──────────── Lugar elegido en la barra ──────────── */
let marcadorLugar = null;
let lugarActual = null;

function mostrarLugar(s) {
    lugarActual = s;
    const icon = L.divIcon({ className: "", html: '<span class="marcador-lugar"></span>', iconSize: [20, 20], iconAnchor: [10, 10] });
    if (!marcadorLugar) marcadorLugar = L.marker([s.lat, s.lng], { icon, zIndexOffset: 500 }).addTo(mapa);
    else marcadorLugar.setLatLng([s.lat, s.lng]);

    marcadorLugar.bindPopup(`
        <div class="popup-title">${escHtml(s.mainName)}</div>
        ${s.subName ? `<div class="popup-meta"><span>${escHtml(s.subName)}</span></div>` : ""}
        <button type="button" class="boton boton--primario boton--chico" data-accion="reportar-aqui">${ico("mas")}<span>Reportar un daño aquí</span></button>
    `, opcionesPopup());

    irA(s.lat, s.lng, 17);
    mapa.once("moveend", () => marcadorLugar && marcadorLugar.openPopup());
}

function quitarLugar() {
    if (marcadorLugar) { mapa.removeLayer(marcadorLugar); marcadorLugar = null; }
    lugarActual = null;
}

/** Botón del popup del lugar buscado: abre el formulario con ese punto ya marcado. */
export function reportarAqui() {
    const s = lugarActual;
    if (!s) return;
    mapa.closePopup();
    abrirFormulario();
    $("address").value = textoDireccion(s);
    ponerPin(s.lat, s.lng);
    actualizarPasos();
}

/* ──────────── Resultados ──────────── */
/** Lugar del catálogo → mismo formato que las sugerencias de Nominatim. */
function sugerenciaDeLugar(l) {
    return {
        lat: l.lat,
        lng: l.lng,
        mainName: l.nombre,
        subName: [l.municipio, "Norte de Santander"].filter(Boolean).join(", "),
        typeLabel: TIPO_LUGAR[l.tipo] || "",
        fuente: "catalogo"
    };
}

/** ¿El resultado de Nominatim es un lugar que ya está en la lista? */
function yaEsta(lista, r) {
    const n = normalizar(r.mainName);
    return lista.some(l => normalizar(l.mainName) === n && distanciaMetros(l.lat, l.lng, r.lat, r.lng) < 300);
}

/* ──────────── Autocompletado ──────────── */
/**
 * Conecta un campo de texto con el buscador de lugares.
 * @param {{input: HTMLInputElement, caja: HTMLElement, contenedor: HTMLElement, alElegir: (s: object) => void}} op
 */
function crearAutocompletado({ input, caja, contenedor, alElegir }) {
    let temporizador = null, resultados = [], activo = -1;

    const mostrar = () => { caja.classList.add("show"); input.setAttribute("aria-expanded", "true"); };
    const ocultar = () => { caja.classList.remove("show"); input.setAttribute("aria-expanded", "false"); activo = -1; };

    const pie = `<div class="suggestions-footer">Datos de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>`;

    function cargando() {
        caja.innerHTML = `
            <div class="suggestion-loading">
                <div class="spinner"></div>
                <span>Buscando en Cúcuta…</span>
            </div>`;
        mostrar();
    }

    /**
     * @param {object[]} lista
     * @param {{titulo?: string, buscandoMas?: boolean}} [op]  buscandoMas: falta la respuesta de Nominatim
     */
    function pintar(lista, { titulo = "Sugerencias", buscandoMas = false } = {}) {
        resultados = lista;
        activo = -1;
        if (!lista.length) {
            if (buscandoMas) { cargando(); return; }
            caja.innerHTML = `
                <div class="suggestion-empty">
                    <span>No encontramos ese lugar en Cúcuta</span>
                    <span class="hint">Prueba con otro nombre o marca el punto en el mapa</span>
                </div>${pie}`;
            mostrar();
            return;
        }
        caja.innerHTML = `
            <div class="suggestions-header">
                <span class="label">${escHtml(titulo)}</span>
                ${buscandoMas ? "" : `<span class="count">${lista.length} ${lista.length === 1 ? "resultado" : "resultados"}</span>`}
            </div>
            <div class="suggestions-list">${lista.map((r, i) => `
                <div class="suggestion-item" role="option" data-idx="${i}">
                    <div class="suggestion-icon">${ico("pin")}</div>
                    <div class="suggestion-text">
                        <span class="suggestion-main">${escHtml(r.mainName)}</span>
                        <span class="suggestion-sub">${escHtml(r.subName)}</span>
                    </div>
                    ${r.typeLabel ? `<span class="suggestion-badge">${escHtml(r.typeLabel)}</span>` : ""}
                </div>`).join("")}
            </div>
            ${buscandoMas ? `<div class="suggestion-loading suggestion-loading--mas"><div class="spinner"></div><span>Buscando direcciones…</span></div>` : ""}
            ${pie}`;
        mostrar();
    }

    function elegir(i) {
        const s = resultados[i];
        if (!s) return;
        ocultar();
        alElegir(s);
    }

    function resaltar() {
        const items = caja.querySelectorAll(".suggestion-item");
        items.forEach((el, i) => el.classList.toggle("active", i === activo));
        if (activo >= 0 && items[activo]) items[activo].scrollIntoView({ block: "nearest" });
    }

    /** Caja vacía: lugares más buscados (terminal, aeropuerto, hospitales…). */
    async function sugerirFrecuentes() {
        await cargarLugares();
        if (input.value.trim() || document.activeElement !== input) return;
        const lista = lugaresDestacados(5).map(sugerenciaDeLugar);
        if (lista.length) pintar(lista, { titulo: "Lugares frecuentes" });
        else ocultar();
    }

    async function buscar() {
        const q = input.value.trim();
        clearTimeout(temporizador);
        if (!q) { sugerirFrecuentes(); return; }
        if (q.length < 2) { ocultar(); return; }

        await cargarLugares();                       // instantáneo después de la primera vez
        if (input.value.trim() !== q) return;        // ya escribió otra cosa

        const cerca = estado.ubicacion || (mapa ? mapa.getCenter() : null);
        const encontrados = buscarEnCatalogo(q, { limite: 6, cerca });
        const locales = encontrados.map(sugerenciaDeLugar);
        const esDireccion = PARECE_DIRECCION.test(q);
        // Nominatim solo si hace falta: direcciones, o si el catálogo no tiene nada claro
        // (su servicio gratuito pide no pasar de 1 consulta por segundo)
        const claro = encontrados.length && encontrados[0].coincidencia >= 80;
        const preguntarOSM = q.length >= 3 && (esDireccion || !claro);
        pintar(locales, { buscandoMas: preguntarOSM });
        if (!preguntarOSM) return;

        temporizador = setTimeout(async () => {
            const externos = (await geocodeAddress(q, 5)).filter(r => !yaEsta(locales, r));
            if (input.value.trim() !== q) return;
            // Si escribió una dirección, primero las calles; si no, primero el catálogo
            const lista = esDireccion ? [...externos, ...locales] : [...locales, ...externos];
            pintar(lista.slice(0, 8));
        }, ESPERA_NOMINATIM_MS);
    }

    caja.addEventListener("click", e => {
        const item = e.target.closest(".suggestion-item");
        if (item) elegir(parseInt(item.dataset.idx));
    });

    input.addEventListener("input", buscar);
    input.addEventListener("focus", () => { if (!input.value.trim()) sugerirFrecuentes(); });

    input.addEventListener("keydown", e => {
        if (e.key === "Escape") { ocultar(); return; }
        if (!caja.classList.contains("show") || !resultados.length) return;
        if (e.key === "ArrowDown") {
            e.preventDefault();
            activo = (activo + 1) % resultados.length;
            resaltar();
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            activo = activo <= 0 ? resultados.length - 1 : activo - 1;
            resaltar();
        } else if (e.key === "Enter" && activo >= 0) {
            e.preventDefault();
            elegir(activo);
        }
    });

    document.addEventListener("click", e => { if (!contenedor.contains(e.target)) ocultar(); });
}
