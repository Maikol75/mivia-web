// ══════════════════════════════════════════════════════════════════
//  MiVía — Mapa público: capa base, marcadores de reportes y grupos
// ══════════════════════════════════════════════════════════════════

import { escHtml, ico } from "../comun/dom.js";
import { addThemedBaseLayer, OPCIONES_LIMITES } from "../../backend/map-config.js";
import {
    CUCUTA, ETIQUETA_ESTADO, CLASE_ESTADO, ETIQUETA_GRAVEDAD, ORDEN_GRAVEDAD,
    claseGravedad, estaAbierto
} from "./constantes.js";
import { estado, buscarReporte } from "./estado.js";
import { esMovil, plegarHoja, abrirFormulario, opcionesPopup, vistaActual, irA } from "./panel.js";
import { ponerPin, direccionDesdePunto, volverAlFormularioLuego } from "./pin.js";

/** Mapa de Leaflet (se crea en iniciarMapa) */
export let mapa = null;
let capaReportes = null;
const marcadorPorId = new Map();   // id del reporte → marcador (para abrir su popup desde la lista)

// Las etiquetas al pasar el cursor solo tienen sentido con mouse (en táctil chocan con el popup)
const puedeHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export function iniciarMapa() {
    // maxZoom explícito: la capa vectorial no lo define y los grupos lo necesitan
    mapa = L.map("map", { center: CUCUTA, zoom: 13, maxZoom: 19, zoomControl: false, ...OPCIONES_LIMITES });
    L.control.zoom({ position: "bottomright" }).addTo(mapa);
    // Capa base según el proveedor de backend/map-config.js (cambia sola con el tema)
    addThemedBaseLayer(mapa);

    // Los reportes se agrupan para que el mapa siga legible con cientos de puntos
    capaReportes = L.markerClusterGroup({
        maxClusterRadius: 48,
        showCoverageOnHover: false,
        spiderfyDistanceMultiplier: 1.4,
        chunkedLoading: true,
        iconCreateFunction: iconoGrupo
    }).addTo(mapa);
    capaReportes.on("clustermouseover", e => {
        if (!puedeHover) return;
        const grupo = e.layer;
        if (!grupo.getTooltip()) grupo.bindTooltip("", { direction: "top", offset: [0, -18], className: "tip", opacity: 1 });
        grupo.setTooltipContent(textoGrupo(grupo)).openTooltip();
    });

    pintarMarcadores();
    activarToqueLargo();

    // En celular, al abrir el popup de un reporte se pliega la hoja para que no lo tape
    mapa.on("popupopen", e => {
        if (e.popup.options.className === "pin-popup") return;
        if (vistaActual() === "reportes") plegarHoja(true);
    });
}

/* ──────────── Toque largo: marcar un daño ──────────── */
const TOQUE_LARGO_MS = 550;
const TOQUE_LARGO_TOLERANCIA_PX = 8;

/**
 * Mantener presionado (clic sostenido o toque largo) sobre el mapa coloca el
 * marcador del daño en ese punto y abre el formulario.
 */
function activarToqueLargo() {
    const caja = mapa.getContainer();
    let temporizador = null, x0 = 0, y0 = 0, anillo = null;

    const cancelar = () => {
        clearTimeout(temporizador); temporizador = null;
        if (anillo) { anillo.remove(); anillo = null; }
    };

    caja.addEventListener("pointerdown", e => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        // Ignorar marcadores, popups y controles (zoom, atribución)
        if (e.target.closest(".leaflet-marker-icon, .leaflet-popup, .leaflet-control")) return;
        cancelar();
        x0 = e.clientX; y0 = e.clientY;

        const rect = caja.getBoundingClientRect();
        anillo = document.createElement("div");
        anillo.className = "press-ring";
        anillo.style.left = (e.clientX - rect.left) + "px";
        anillo.style.top  = (e.clientY - rect.top)  + "px";
        anillo.style.animationDuration = TOQUE_LARGO_MS + "ms";
        caja.appendChild(anillo);

        temporizador = setTimeout(() => {
            const punto = mapa.mouseEventToLatLng(e);
            cancelar();
            abrirFormulario({ expandir: !esMovil() });
            ponerPin(punto.lat, punto.lng);
            direccionDesdePunto(punto.lat, punto.lng);
            volverAlFormularioLuego();
            // Evita que el clic al soltar vuelva a abrir/cerrar algo
            caja.addEventListener("click", ev => ev.stopPropagation(), { capture: true, once: true });
        }, TOQUE_LARGO_MS);
    });

    caja.addEventListener("pointermove", e => {
        if (temporizador && Math.hypot(e.clientX - x0, e.clientY - y0) > TOQUE_LARGO_TOLERANCIA_PX) cancelar();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(t => caja.addEventListener(t, cancelar));
    mapa.on("zoomstart movestart", cancelar);
    // El menú contextual del toque largo en móvil no debe abrirse sobre el mapa
    caja.addEventListener("contextmenu", e => e.preventDefault());
}

/* ──────────── Marcadores ──────────── */
function iconoReporte(gravedad) {
    return L.divIcon({
        className: "",
        html: `<span class="marcador marcador--${claseGravedad(gravedad)}"></span>`,
        iconSize: [18, 18], iconAnchor: [9, 9]
    });
}

/** Miniaturas que abren la galería (data-accion="ver-foto"). */
function miniaturas(r, grupo, fotos, alt) {
    return fotos.map((url, i) =>
        `<img class="popup-photo" src="${escHtml(url)}" alt="${alt} ${i + 1}"
              data-accion="ver-foto" data-id="${escHtml(String(r.id))}" data-grupo="${grupo}" data-indice="${i}" />`
    ).join("");
}

function popupReporte(r) {
    let fotos = r.photos?.length
        ? `<div class="popup-photos">${miniaturas(r, "antes", r.photos, "Foto del daño")}</div>`
        : `<p class="popup-no-photo">Sin fotos adjuntas</p>`;
    // Foto de "después" (la agrega un administrador cuando se repara)
    if (r.afterPhotos?.length) {
        fotos += `<div class="popup-sub">Después de la reparación</div>
                  <div class="popup-photos">${miniaturas(r, "despues", r.afterPhotos, "Foto después de la reparación")}</div>`;
    }
    const apoyos = r.apoyos
        ? `<div class="popup-meta">${ico("ojo")}<span>${r.apoyos} ${r.apoyos === 1 ? "persona también lo vio" : "personas también lo vieron"}</span></div>`
        : "";

    return `
        <div class="popup-cab">
            <span class="chip-sev"><i class="punto punto--${claseGravedad(r.severity)}"></i>${ETIQUETA_GRAVEDAD[r.severity] || "Sin gravedad"}</span>
            <span class="report-badge ${CLASE_ESTADO[r.status] || "badge-pending"}">${ETIQUETA_ESTADO[r.status] || "Pendiente"}</span>
        </div>
        <div class="popup-title">${escHtml(r.type)}</div>
        <div class="popup-meta">${ico("pin")}<span>${escHtml(r.address)}</span></div>
        ${r.municipio ? `<div class="popup-meta">${ico("edificio")}<span>${escHtml(r.municipio)}${r.sinEntidad ? " · aún sin entidad en MiVía" : ""}</span></div>` : ""}
        ${r.desc ? `<div class="popup-desc">${escHtml(r.desc)}</div>` : ""}
        <div class="popup-meta" style="margin-top:8px">${ico("reloj")}<span>${escHtml(r.date)} · ${escHtml(r.reporter || "Anónimo")}</span></div>
        ${apoyos}
        ${fotos}
    `;
}

/** Icono de un grupo: tamaño según la cantidad y anillo del color del daño más grave. */
function iconoGrupo(grupo) {
    const hijos = grupo.getAllChildMarkers();
    const peor = ORDEN_GRAVEDAD.find(g => hijos.some(m => m.options.sev === g)) || "sin";
    const n = grupo.getChildCount();
    const lado = n < 10 ? 36 : n < 50 ? 42 : 48;
    return L.divIcon({ className: "", html: `<span class="cluster cluster--${peor}">${n}</span>`, iconSize: [lado, lado] });
}

function textoGrupo(grupo) {
    const hijos = grupo.getAllChildMarkers();
    const criticos = hijos.filter(m => m.options.sev === "critico").length;
    return `<strong>${hijos.length} reportes</strong>` +
        `<span>${criticos ? `${criticos} ${criticos === 1 ? "crítico" : "críticos"} · ` : ""}Toca para acercar</span>`;
}

export function pintarMarcadores() {
    if (!capaReportes) return;
    capaReportes.clearLayers();
    marcadorPorId.clear();
    const marcadores = [];
    estado.reportes.filter(estaAbierto).forEach(r => {
        if (!r.lat || !r.lng) return;
        const m = L.marker([r.lat, r.lng], { icon: iconoReporte(r.severity), sev: claseGravedad(r.severity), alt: r.type, keyboard: true });
        m.bindPopup(popupReporte(r), opcionesPopup());
        if (puedeHover) {
            m.bindTooltip(
                `<strong>${escHtml(r.type)}</strong><span>${ETIQUETA_GRAVEDAD[r.severity] || "Sin gravedad"} · ${ETIQUETA_ESTADO[r.status] || "Pendiente"}</span>`,
                { direction: "top", offset: [0, -12], className: "tip", opacity: 1 }
            );
            m.on("popupopen", () => m.closeTooltip());   // con el popup abierto, la etiqueta sobra
        }
        marcadores.push(m);
        marcadorPorId.set(String(r.id), m);
    });
    capaReportes.addLayers(marcadores);   // en bloque: mucho más rápido que uno por uno
}

/** Lleva el mapa a un reporte y abre su ficha (abre el grupo si hace falta). */
export function verReporteEnMapa(id) {
    const r = buscarReporte(id);
    if (!r) return;
    irA(r.lat, r.lng, 17);
    const m = marcadorPorId.get(String(id));
    if (m) mapa.once("moveend", () => capaReportes.zoomToShowLayer(m, () => m.openPopup()));
}
