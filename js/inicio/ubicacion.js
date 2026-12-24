// ══════════════════════════════════════════════════════════════════
//  MiVía — Ubicación de quien visita y radio de "cerca de ti"
// ══════════════════════════════════════════════════════════════════

import { distanciaMetros } from "../comun/utilidades.js";
import { CUCUTA, PAGINA_LISTA, ZOOM_POR_RADIO, estaAbierto } from "./constantes.js";
import { estado } from "./estado.js";
import { mapa } from "./mapa.js";
import { centrarEn } from "./panel.js";
import { pintarLista } from "./lista.js";

const ZOOM_MI_PUNTO = 16;   // nivel de barrio: se ven las calles alrededor

let marcadorYo = null;
let circuloRadio = null;

export function formatoDistancia(m) {
    return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}

/** Distancia de quien visita a un reporte, o null si no se sabe. */
export function distanciaA(r) {
    const u = estado.ubicacion;
    return u && r.lat && r.lng ? distanciaMetros(u.lat, u.lng, r.lat, r.lng) : null;
}

/**
 * Pide la ubicación del navegador. Si ya se negó antes, no vuelve a preguntar
 * solo: se muestra el aviso para activarla.
 * @param {{ auto?: boolean }} op  auto: llamada al cargar la página
 */
export async function pedirUbicacion({ auto = false } = {}) {
    if (!navigator.geolocation) { estado.geo = "error"; pintarLista(); return; }
    if (auto && navigator.permissions) {
        try {
            const permiso = await navigator.permissions.query({ name: "geolocation" });
            if (permiso.state === "denied") { estado.geo = "denegado"; pintarLista(); return; }
        } catch { /* navegador sin Permissions API para geolocalización: se pregunta igual */ }
    }
    estado.geo = "buscando";
    pintarLista();
    navigator.geolocation.getCurrentPosition(pos => {
        estado.ubicacion = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        estado.geo = "ok";
        estado.limiteLista = PAGINA_LISTA;
        dibujarUbicacion();
        pintarLista();
        irAMiPunto();
    }, err => {
        estado.geo = err.code === err.PERMISSION_DENIED ? "denegado" : "error";
        pintarLista();
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 });
}

/** Acerca el mapa a donde está quien visita, haya o no reportes cerca. */
function irAMiPunto() {
    const u = estado.ubicacion;
    if (u) centrarEn(u.lat, u.lng, ZOOM_MI_PUNTO);
}

/** Punto azul de quien visita y círculo del radio elegido. */
function dibujarUbicacion() {
    const u = estado.ubicacion;
    if (!u) return;
    const icon = L.divIcon({ className: "", html: '<span class="marcador-yo"></span>', iconSize: [16, 16], iconAnchor: [8, 8] });
    if (!marcadorYo) {
        marcadorYo = L.marker([u.lat, u.lng], { icon, interactive: false, keyboard: false, zIndexOffset: 400 }).addTo(mapa);
    } else {
        marcadorYo.setLatLng([u.lat, u.lng]);
    }
    const metros = estado.radioKm === "ciudad" ? 0 : estado.radioKm * 1000;
    if (!circuloRadio) {
        circuloRadio = L.circle([u.lat, u.lng], {
            radius: metros, interactive: false,
            color: getComputedStyle(document.documentElement).getPropertyValue("--focus").trim() || "#0A8CC4",
            weight: 1.5, opacity: .6, fillOpacity: .06, dashArray: "4 6"
        }).addTo(mapa);
    } else {
        circuloRadio.setLatLng([u.lat, u.lng]).setRadius(metros);
    }
    circuloRadio.setStyle({ opacity: metros ? .6 : 0, fillOpacity: metros ? .06 : 0 });
}

/** Lleva el mapa al radio elegido; si no hay nada cerca, vuelve a Cúcuta. */
export function encuadrarRadio() {
    const u = estado.ubicacion;
    if (!u || estado.radioKm === "ciudad" || !reportesCercanos().length) {
        centrarEn(CUCUTA[0], CUCUTA[1], 13);
        return;
    }
    centrarEn(u.lat, u.lng, ZOOM_POR_RADIO[estado.radioKm] || 14);
}

export function cambiarRadio(valor) {
    estado.radioKm = valor === "ciudad" ? "ciudad" : Number(valor);
    estado.limiteLista = PAGINA_LISTA;
    dibujarUbicacion();
    pintarLista();
    encuadrarRadio();
}

/** Reportes abiertos dentro del radio, del más cercano al más lejano: [{ r, d }]. */
export function reportesCercanos() {
    if (!estado.ubicacion || estado.radioKm === "ciudad") return [];
    const max = estado.radioKm * 1000;
    return estado.reportes
        .filter(r => estaAbierto(r) && r.lat && r.lng)
        .map(r => ({ r, d: distanciaA(r) }))
        .filter(x => x.d <= max)
        .sort((a, b) => a.d - b.d);
}
