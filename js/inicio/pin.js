// ══════════════════════════════════════════════════════════════════
//  MiVía — Pin del daño: el punto que marca quien reporta
//
//  Se pone con "En el mapa" (modo pin), con un toque largo, con "Mi
//  ubicación" o al elegir una dirección. Se puede arrastrar, y al
//  moverlo se busca la dirección del nuevo punto.
// ══════════════════════════════════════════════════════════════════

import { $, escHtml, textoBoton } from "../comun/dom.js";
import { reverseGeocode } from "../../backend/geocoding-service.js";
import { mapa } from "./mapa.js";
import { esMovil, plegarHoja, opcionesPopup, vistaActual } from "./panel.js";
import { actualizarPasos, mostrarUbicacionLista } from "./formulario.js";
import { mostrarAviso } from "./avisos.js";

let pin = null;           // marcador de Leaflet
let punto = null;         // { lat, lng } redondeados a 5 decimales (~1 m)
let modoPin = false;
let alTocarMapa = null;

/** Punto marcado para el reporte, o null. */
export const puntoElegido = () => punto;
export const modoPinActivo = () => modoPin;

const redondear = v => Number(Number(v).toFixed(5));

function iconoPin() {
    return L.divIcon({
        className: "",
        html: `<div class="user-pin-icon">
                 <div class="user-pin-head"></div>
                 <div class="user-pin-tail"></div>
               </div>`,
        iconSize:   [28, 36],
        iconAnchor: [14, 36],
        popupAnchor:[0, -36]
    });
}

export function ponerPin(lat, lng) {
    if (pin) {
        pin.setLatLng([lat, lng]);
    } else {
        pin = L.marker([lat, lng], { icon: iconoPin(), draggable: true, zIndexOffset: 1000 }).addTo(mapa);
        pin.on("dragstart", () => pin.closePopup());
        pin.on("dragend", e => {
            const pos = e.target.getLatLng();
            punto = { lat: redondear(pos.lat), lng: redondear(pos.lng) };
            mostrarUbicacionLista();
            direccionDesdePunto(pos.lat, pos.lng);
        });
    }
    punto = { lat: redondear(lat), lng: redondear(lng) };
    mostrarUbicacionLista();
    desactivarModoPin();
}

export function quitarPin() {
    if (pin) { mapa.removeLayer(pin); pin = null; }
    punto = null;
    desactivarModoPin();
}

/* ──────────── Modo "toca el mapa donde está el daño" ──────────── */
export function alternarModoPin() {
    if (modoPin) desactivarModoPin({ restaurar: true });
    else activarModoPin();
}

function activarModoPin() {
    modoPin = true;
    const boton = $("pin-btn");
    boton.classList.add("active");
    textoBoton(boton, "cerrar", "Cancelar");
    $("pin-hint").classList.add("show");
    mapa.getContainer().style.cursor = "crosshair";
    plegarHoja(true);   // en celular, deja el mapa a la vista
    alTocarMapa = e => {
        ponerPin(e.latlng.lat, e.latlng.lng);
        direccionDesdePunto(e.latlng.lat, e.latlng.lng);
        volverAlFormularioLuego();
    };
    mapa.on("click", alTocarMapa);
}

/** @param {{restaurar?: boolean}} op  restaurar: vuelve a desplegar la hoja (al cancelar) */
export function desactivarModoPin({ restaurar = false } = {}) {
    const estabaActivo = modoPin;
    modoPin = false;
    const boton = $("pin-btn");
    boton.classList.remove("active");
    textoBoton(boton, "pin", "En el mapa");
    $("pin-hint").classList.remove("show");
    mapa.getContainer().style.cursor = "";
    if (alTocarMapa) { mapa.off("click", alTocarMapa); alTocarMapa = null; }
    if (estabaActivo && restaurar) plegarHoja(false);
}

/** En celular, tras marcar el punto, se deja ver el pin un momento y se vuelve al formulario. */
export function volverAlFormularioLuego() {
    if (!esMovil()) return;
    setTimeout(() => { if (vistaActual() === "reportar") plegarHoja(false); }, 900);
}

/* ──────────── Dirección del punto ──────────── */
/**
 * Geocodificación inversa: al poner o arrastrar el pin, llena "Dirección
 * aproximada" con el lugar más cercano y lo muestra en un globo sobre el pin.
 */
export async function direccionDesdePunto(lat, lng) {
    const campo = $("address");
    const anterior = campo.value;

    globoPin("Buscando dirección…", true);
    campo.value = "Buscando dirección...";
    const direccion = await reverseGeocode(lat, lng);

    // Si el pin se movió mientras se buscaba, esta respuesta ya no aplica
    if (!pin || pin.getLatLng().distanceTo([lat, lng]) > 1) return;

    if (direccion) {
        campo.value = direccion;
        globoPin(direccion, false);
    } else {
        campo.value = anterior;
        globoPin("No se pudo obtener la dirección de este punto", false);
        mostrarAviso("aviso", "No se pudo obtener la dirección para ese punto");
    }
    actualizarPasos();
}

function globoPin(texto, cargando) {
    if (!pin) return;
    const html = `<div class="pin-popup-body${cargando ? " loading" : ""}">
                    <span class="pin-popup-label">Dirección del punto</span>
                    <strong>${escHtml(texto)}</strong>
                  </div>`;
    if (!pin.getPopup()) {
        pin.bindPopup(html, opcionesPopup({
            closeButton: false, autoClose: false, closeOnClick: false,
            offset: [0, -2], className: "pin-popup", maxWidth: 260
        }));
    } else {
        pin.setPopupContent(html);
    }
    if (!pin.isPopupOpen()) pin.openPopup();
}
