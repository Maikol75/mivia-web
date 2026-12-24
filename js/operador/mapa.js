// ══════════════════════════════════════════════════════════════════
//  MiVía — Mapa del panel: marcadores, mapa de calor y pantalla completa
// ══════════════════════════════════════════════════════════════════

import { $, escHtml } from "../comun/dom.js";
import { haceCuanto } from "../comun/utilidades.js";
import { addThemedBaseLayer, OPCIONES_LIMITES } from "../../backend/map-config.js";
import { CUCUTA, ETIQUETA_GRAVEDAD, ETIQUETA_ESTADO, COLOR_GRAVEDAD, PESO_GRAVEDAD } from "./constantes.js";
import { estado } from "./estado.js";

/** Mapa de Leaflet (se crea al entrar al panel) */
export let mapa = null;
let capaMarcadores = null;
let capaCalor = null;
let modoCalor = false;
let pantallaCompleta = false;

export function iniciarMapa() {
    mapa = L.map("admin-map", { center: CUCUTA, zoom: 13, ...OPCIONES_LIMITES });
    // Capa base según el proveedor de backend/map-config.js (cambia sola con el tema)
    addThemedBaseLayer(mapa);
    capaMarcadores = L.layerGroup().addTo(mapa);

    // Mapa de calor (se muestra con alternarCalor). Progresión "seguro → peligro":
    // verde (leve) → ámbar (moderado) → coral (marca) → carmesí (crítico) → rojo intenso
    capaCalor = L.heatLayer([], {
        radius: 28,
        blur: 22,
        // leaflet.heat debilita los puntos a la mitad por cada nivel de zoom por debajo
        // de maxZoom; con 12, a la vista de ciudad (13) ya se ven con toda su fuerza.
        maxZoom: 12,
        minOpacity: 0.35,
        gradient: { 0.2: "#2FD480", 0.4: "#FFA726", 0.6: "#FF8A3D", 0.8: "#F0384F", 1.0: "#ff2b2b" }
    });
}

function iconoMarcador(color) {
    return L.divIcon({
        className: "",
        html: `<div style="
            width:16px;height:16px;background:${color};border-radius:50%;
            border:3px solid rgba(255,255,255,.9);
            box-shadow:0 2px 10px rgba(0,0,0,.6), 0 0 0 3px ${color}44;
        "></div>`,
        iconSize: [16, 16], iconAnchor: [8, 8]
    });
}

export function pintarMarcadores() {
    if (!capaMarcadores) return;
    capaMarcadores.clearLayers();
    let cuantos = 0;
    estado.reportes.forEach(r => {
        if (!r.lat || !r.lng) return;
        cuantos++;
        const m = L.marker([r.lat, r.lng], { icon: iconoMarcador(COLOR_GRAVEDAD[r.severity] || "#9C94A8") });
        m.bindPopup(`
            <div class="popup-name">${escHtml(r.type) || "—"}</div>
            <div class="popup-meta">📍 ${escHtml(r.address) || "—"}</div>
            <div class="popup-meta">${ETIQUETA_GRAVEDAD[r.severity] || "—"} &nbsp;·&nbsp; ${ETIQUETA_ESTADO[r.status] || "—"}</div>
            <div class="popup-meta">🕐 ${haceCuanto(r.timestamp)}</div>
            <a class="popup-link" href="#" data-accion="abrir-detalle" data-id="${escHtml(String(r.id))}">Ver detalle →</a>
        `, { maxWidth: 240 });
        m.addTo(capaMarcadores);
    });
    $("map-count-tag").textContent = cuantos
        ? `${cuantos} marcador${cuantos !== 1 ? "es" : ""} activo${cuantos !== 1 ? "s" : ""}`
        : "Sin coordenadas";
}

/** Intensidad de cada punto según la gravedad del daño. */
export function pintarCalor() {
    if (!capaCalor) return;
    capaCalor.setLatLngs(estado.reportes
        .filter(r => r.lat && r.lng)
        .map(r => [r.lat, r.lng, PESO_GRAVEDAD[r.severity] || 0.5]));
}

/** Alterna entre los marcadores y el mapa de calor. */
export function alternarCalor() {
    if (!mapa || !capaCalor) return;
    modoCalor = !modoCalor;
    const boton = $("heatmap-btn");
    if (modoCalor) {
        mapa.removeLayer(capaMarcadores);
        capaCalor.addTo(mapa);
        boton.textContent = "📍 Ver marcadores";
    } else {
        mapa.removeLayer(capaCalor);
        capaMarcadores.addTo(mapa);
        boton.textContent = "🔥 Mapa de calor";
    }
    boton.classList.toggle("active", modoCalor);
}

export const enPantallaCompleta = () => pantallaCompleta;

export function alternarPantallaCompleta() {
    pantallaCompleta = !pantallaCompleta;
    $("map-section").classList.toggle("map-fullscreen", pantallaCompleta);
    $("fullscreen-btn").textContent = pantallaCompleta ? "✕ Salir de pantalla completa" : "⛶ Pantalla completa";
    document.body.style.overflow = pantallaCompleta ? "hidden" : "";
    setTimeout(() => mapa && mapa.invalidateSize(), 310);
}

export function irAlReporte(lat, lng) {
    if (!mapa || !lat || !lng) return;
    mapa.flyTo([lat, lng], 16, { duration: 1.2 });
    $("admin-map").scrollIntoView({ behavior: "smooth", block: "center" });
}
