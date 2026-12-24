// ══════════════════════════════════════════════════════════════════
//  MiVía — Formulario "Nuevo reporte"
//  Gravedad, ubicación, fotos, pasos, duplicados y envío.
// ══════════════════════════════════════════════════════════════════

import { $, textoBoton } from "../comun/dom.js";
import { distanciaMetros } from "../comun/utilidades.js";
import { createReporte } from "../../backend/reportes-service.js";
import {
    CUCUTA, ETIQUETA_ESTADO, FOTOS, ESPERA_ENTRE_REPORTES_MS, RADIO_DUPLICADO_M, estaAbierto
} from "./constantes.js";
import { estado } from "./estado.js";
import { centrarEn, cerrarFormulario, irA } from "./panel.js";
import { ponerPin, puntoElegido, quitarPin, direccionDesdePunto } from "./pin.js";
import { pintarMarcadores } from "./mapa.js";
import { pintarLista } from "./lista.js";
import { actualizarCifras } from "./cifras.js";
import { mostrarAviso } from "./avisos.js";

let gravedad = "";
let fotosElegidas = [];   // solo las que pasaron la validación de formato y tamaño

export function configurarFormulario() {
    $("damage-type").addEventListener("change", actualizarPasos);
    $("address").addEventListener("input", actualizarPasos);
    $("photo-input").addEventListener("change", e => elegirFotos(e.target));
    $("report-form").addEventListener("submit", enviar);

    // Los avisos se cierran también con clic en el fondo
    $("dup-modal").addEventListener("click", e => { if (e.target === e.currentTarget) cerrarDuplicado(); });
    $("modal").addEventListener("click", e => { if (e.target === e.currentTarget) cerrarConfirmacion(); });
}

/* ──────────── Campos ──────────── */
/** Botón de gravedad (data-valor="leve" | "moderado" | "critico"). */
export function elegirGravedad(boton) {
    gravedad = boton.dataset.valor;
    document.querySelectorAll(".severity-btn").forEach(b => {
        const elegido = b === boton;
        b.classList.toggle("selected", elegido);
        b.setAttribute("aria-pressed", String(elegido));
    });
    actualizarPasos();
}

/** "Mi ubicación": pone el pin donde está el celular o el computador. */
export function usarMiUbicacion() {
    const boton = $("gps-btn");
    textoBoton(boton, "gps", "Buscando…");
    boton.disabled = true;
    const ubicar = (lat, lng) => {
        boton.disabled = false;
        ponerPin(lat, lng);
        centrarEn(lat, lng, 17);
        if (!$("address").value.trim()) direccionDesdePunto(lat, lng);
    };
    const alFallar = () => {
        if (estado.enVivo) {
            // Con datos reales no se inventa una ubicación: se pide marcarla a mano
            textoBoton(boton, "gps", "Mi ubicación");
            boton.disabled = false;
            mostrarAviso("aviso", "No se pudo obtener tu ubicación. Márcala en el mapa.");
            return;
        }
        ubicar(CUCUTA[0] + (Math.random() - .5) * .02, CUCUTA[1] + (Math.random() - .5) * .02);
        mostrarAviso("info", "Usando una ubicación de demostración en Cúcuta");
    };
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => ubicar(p.coords.latitude, p.coords.longitude), alFallar);
    else alFallar();
}

/** El pin quedó puesto: botón en verde y coordenadas a la vista. */
export function mostrarUbicacionLista() {
    const boton = $("gps-btn");
    const p = puntoElegido();
    textoBoton(boton, "check", "Ubicación lista");
    boton.classList.add("listo");
    boton.disabled = false;
    if (p) $("gps-coords").textContent = `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;
    $("gps-result").classList.add("show");
    actualizarPasos();
}

/**
 * Valida y previsualiza las fotos. Solo jpg/png/webp de hasta FOTOS.maxMb;
 * las demás se descartan con un aviso.
 */
function elegirFotos(input) {
    const vista = $("photo-preview");
    const validas = [], rechazadas = [];

    Array.from(input.files).slice(0, FOTOS.maxCantidad).forEach(f => {
        if (!FOTOS.tipos.includes(f.type))  rechazadas.push(`${f.name} (formato no permitido)`);
        else if (f.size > FOTOS.maxBytes)   rechazadas.push(`${f.name} (supera ${FOTOS.maxMb} MB)`);
        else                                validas.push(f);
    });
    fotosElegidas = validas;

    vista.innerHTML = "";
    validas.forEach(f => {
        const img = document.createElement("img");
        img.src = URL.createObjectURL(f);
        img.alt = "Vista previa de la foto";
        img.className = "photo-thumb";
        vista.appendChild(img);
    });

    if (rechazadas.length) mostrarAviso("aviso", `${rechazadas.length} foto(s) rechazada(s): ${rechazadas.join(", ")}`);
    if (validas.length) actualizarPasos();
}

/** Las tres rayitas de arriba: qué, dónde y enviar. */
export function actualizarPasos() {
    const paso1 = $("damage-type").value && gravedad;
    const paso2 = $("address").value && puntoElegido();
    $("step1").className = "step " + (paso1 ? "done" : "active");
    $("step2").className = "step " + (paso2 ? "done" : (paso1 ? "active" : ""));
    $("step3").className = "step " + (paso2 ? "active" : "");
}

/* ──────────── Un reporte cada 5 minutos ──────────── */
const CLAVE_ULTIMO_REPORTE = "vias_last_report";

function puedeEnviar() {
    const ultimo = parseInt(localStorage.getItem(CLAVE_ULTIMO_REPORTE) || "0");
    const pasado = Date.now() - ultimo;
    if (pasado < ESPERA_ENTRE_REPORTES_MS) {
        const faltan = Math.ceil((ESPERA_ENTRE_REPORTES_MS - pasado) / 60000);
        mostrarAviso("aviso", `Espera ${faltan} min antes de enviar otro reporte`);
        return false;
    }
    return true;
}

const marcarEnvio = () => localStorage.setItem(CLAVE_ULTIMO_REPORTE, Date.now().toString());

/* ──────────── Duplicados ──────────── */
function buscarDuplicado(lat, lng) {
    return estado.reportes.find(r =>
        r.lat && r.lng && estaAbierto(r) && distanciaMetros(lat, lng, r.lat, r.lng) <= RADIO_DUPLICADO_M
    ) || null;
}

function mostrarDuplicado(dup, metros) {
    // textContent ya escapa el texto: no se pasa por escHtml (mostraría "&amp;")
    $("dup-type").textContent    = dup.type    || "—";
    $("dup-address").textContent = dup.address || "—";
    $("dup-status").textContent  = ETIQUETA_ESTADO[dup.status] || dup.status;
    $("dup-date").textContent    = (dup.date || "Hace un momento") +
        (dup.apoyos ? ` · ${dup.apoyos} también lo ${dup.apoyos === 1 ? "vio" : "vieron"}` : "");
    $("dup-dist").textContent    = `${Math.round(metros)} m`;
    const modal = $("dup-modal");
    modal.dataset.lat = dup.lat;
    modal.dataset.lng = dup.lng;
    modal.classList.add("show");
}

export function cerrarDuplicado() {
    $("dup-modal").classList.remove("show");
    const boton = $("submit-btn");
    boton.disabled = false;
    textoBoton(boton, "enviar", "Enviar reporte");
}

export function verDuplicadoEnMapa() {
    const modal = $("dup-modal");
    const lat = parseFloat(modal.dataset.lat);
    const lng = parseFloat(modal.dataset.lng);
    cerrarDuplicado();
    if (lat && lng) irA(lat, lng);
}

/* ──────────── Envío ──────────── */
async function enviar(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const tipo = $("damage-type");
    const punto = puntoElegido();

    if (!puedeEnviar()) return;
    if (!tipo.value) { mostrarAviso("aviso", "Selecciona el tipo de daño"); return; }
    if (estado.enVivo && !parseInt(tipo.value)) {
        mostrarAviso("aviso", "Los tipos de daño no cargaron. Recarga la página.");
        return;
    }
    if (!gravedad) { mostrarAviso("aviso", "Selecciona la gravedad"); return; }
    if (!punto)    { mostrarAviso("aviso", "Marca la ubicación del daño primero"); return; }

    const dup = buscarDuplicado(punto.lat, punto.lng);
    if (dup) {
        mostrarDuplicado(dup, distanciaMetros(punto.lat, punto.lng, dup.lat, dup.lng));
        return;
    }

    const boton = $("submit-btn");
    boton.disabled = true;
    textoBoton(boton, "enviar", "Guardando…");

    const fotos = fotosElegidas;
    const reporte = {
        categoriaId: parseInt(tipo.value) || null,
        type:     tipo.options[tipo.selectedIndex].text,
        address:  $("address").value,
        desc:     $("description").value || "Sin descripción adicional.",
        severity: gravedad,
        status:   "pending",
        lat:      punto.lat,
        lng:      punto.lng,
        date:     "Hace un momento",
        reporter: $("reporter-name").value || "Ciudadano anónimo"
    };

    let id;
    if (estado.enVivo) {
        try {
            if (fotos.length) textoBoton(boton, "enviar", `Guardando y subiendo ${fotos.length} foto(s)…`);
            const res = await createReporte(reporte, fotos);
            id = res.id;
            const faltan = fotos.length - res.fotosSubidas;
            $("modal-db-note").textContent = faltan > 0
                ? `Reporte guardado, pero ${faltan} foto(s) no se pudieron subir`
                : "Guardado en MiVía: todos lo verán al instante";
        } catch (err) {
            console.error(err);
            mostrarAviso("error", err.paraUsuario
                ? err.message
                : "No se pudo guardar el reporte. Revisa tu conexión e inténtalo de nuevo.");
            boton.disabled = false;
            textoBoton(boton, "enviar", "Enviar reporte");
            return;
        }
    } else {
        // Modo demo: solo en este navegador
        id = "LOCAL-" + Date.now();
        reporte.id = id;
        reporte.photos = fotos.map(f => URL.createObjectURL(f));
        estado.reportes.unshift(reporte);
        pintarMarcadores();
        pintarLista(true);
        actualizarCifras();
        $("modal-db-note").textContent = "Guardado solo en este navegador (modo demo)";
    }

    estado.ultimoReporte = { lat: punto.lat, lng: punto.lng };
    marcarEnvio();
    $("modal-id").textContent = `Reporte #${id}`;
    $("modal").classList.add("show");

    textoBoton(boton, "enviar", "Enviar reporte");
    boton.disabled = false;
    limpiarFormulario(form);
}

function limpiarFormulario(form) {
    form.reset();
    document.querySelectorAll(".severity-btn").forEach(b => {
        b.classList.remove("selected");
        b.setAttribute("aria-pressed", "false");
    });
    $("gps-result").classList.remove("show");
    const gps = $("gps-btn");
    textoBoton(gps, "gps", "Mi ubicación");
    gps.classList.remove("listo");
    $("photo-preview").innerHTML = "";
    fotosElegidas = [];
    gravedad = "";
    quitarPin();
    actualizarPasos();
}

/** "Ver en el mapa" del aviso de reporte enviado. */
export function cerrarConfirmacion() {
    $("modal").classList.remove("show");
    cerrarFormulario();
    if (estado.ultimoReporte) irA(estado.ultimoReporte.lat, estado.ultimoReporte.lng);
}
