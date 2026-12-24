// ══════════════════════════════════════════════════════════════════
//  MiVía — Lista de reportes del panel
//
//  La lista nunca pinta todos los reportes de la ciudad:
//   - con ubicación: solo los del radio elegido, por cercanía;
//   - sin ubicación, sin resultados cerca o con "Toda la ciudad": los más recientes.
//  En ambos casos se muestran de PAGINA_LISTA en PAGINA_LISTA con "Ver más".
// ══════════════════════════════════════════════════════════════════

import { $, escHtml, ico } from "../comun/dom.js";
import { ETIQUETA_ESTADO, CLASE_ESTADO, ETIQUETA_GRAVEDAD, PAGINA_LISTA, claseGravedad, estaAbierto } from "./constantes.js";
import { estado } from "./estado.js";
import { reportesCercanos, distanciaA, formatoDistancia } from "./ubicacion.js";

/** @param {boolean} [resaltarPrimero]  anima el primero (acaba de llegar) */
export function pintarLista(resaltarPrimero = false) {
    const contenedor = $("report-list-container");
    const abiertos = estado.reportes.filter(estaAbierto);
    const cercanos = reportesCercanos();
    const modoCerca = estado.ubicacion && estado.radioKm !== "ciudad" && cercanos.length > 0;

    const items = modoCerca ? cercanos : abiertos.map(r => ({ r, d: distanciaA(r) }));

    // Cabecera: título, contador resumido (visible también con el panel plegado) y filtros
    $("titulo-lista").textContent = modoCerca ? `Cerca de ti · ${estado.radioKm} km` : "Más recientes en Cúcuta";
    $("resumen").textContent = modoCerca
        ? `${cercanos.length} cerca de ti`
        : (abiertos.length ? `${abiertos.length} activos` : "");
    $("radios").hidden = !estado.ubicacion;
    document.querySelectorAll(".radio-chip").forEach(b =>
        b.setAttribute("aria-pressed", String(b.dataset.radio === String(estado.radioKm))));

    pintarAviso(modoCerca);

    const botonMas = $("lista-mas");
    if (!items.length) {
        contenedor.innerHTML = '<p class="empty-note">No hay reportes activos.</p>';
        botonMas.hidden = true;
        return;
    }

    const visibles = items.slice(0, estado.limiteLista);
    contenedor.innerHTML = visibles.map(({ r, d }, i) => `
        <button type="button" class="report-item ${resaltarPrimero && i === 0 ? "new-report" : ""}"
                data-accion="ver-reporte" data-id="${escHtml(String(r.id))}">
            <i class="punto punto--${claseGravedad(r.severity)}" title="${ETIQUETA_GRAVEDAD[r.severity] || ""}"></i>
            <span class="report-info">
                <strong>${escHtml(r.type)}</strong>
                <span>${d != null ? `${formatoDistancia(d)} · ` : ""}${escHtml(r.address)} · ${escHtml(r.date)}</span>
            </span>
            <span class="report-badge ${CLASE_ESTADO[r.status] || "badge-pending"}">${ETIQUETA_ESTADO[r.status] || "Pendiente"}</span>
        </button>
    `).join("");

    const restantes = items.length - visibles.length;
    botonMas.hidden = restantes <= 0;
    botonMas.textContent = `Ver ${Math.min(PAGINA_LISTA, restantes)} más (${restantes} restantes)`;
}

export function verMas() {
    estado.limiteLista += PAGINA_LISTA;
    pintarLista();
}

/** Mensaje sobre la ubicación encima de la lista (o nada si todo va bien). */
function pintarAviso(modoCerca) {
    const aviso = $("aviso-lista");
    let texto = "", acciones = "";

    if (estado.geo === "buscando") {
        aviso.hidden = false;
        aviso.innerHTML = `<div class="spinner"></div><div class="aviso__texto">Buscando tu ubicación para mostrarte los daños cercanos…</div>`;
        return;
    }
    if (estado.geo === "denegado") {
        texto = "Activa la ubicación en tu navegador para ver los daños cerca de ti. Mientras tanto te mostramos los más recientes de Cúcuta.";
        acciones = `<button type="button" class="enlace" data-accion="ubicar">Intentar de nuevo</button>`;
    } else if (estado.geo === "error" || estado.geo === "pendiente") {
        texto = "Comparte tu ubicación para ver los daños cerca de ti. Mientras tanto te mostramos los más recientes de Cúcuta.";
        acciones = `<button type="button" class="enlace" data-accion="ubicar">Usar mi ubicación</button>`;
    } else if (estado.ubicacion && estado.radioKm !== "ciudad" && !modoCerca) {
        texto = `No hay daños reportados a menos de ${estado.radioKm} km de ti. Estos son los más recientes de Cúcuta.`;
        const mayor = [2, 5].find(k => k > estado.radioKm);
        if (mayor) acciones = `<button type="button" class="enlace" data-accion="radio" data-radio="${mayor}">Ampliar a ${mayor} km</button>`;
    } else {
        aviso.hidden = true;
        aviso.innerHTML = "";
        return;
    }
    aviso.hidden = false;
    aviso.innerHTML = `${ico("info")}<div class="aviso__texto"><span>${texto}</span>${acciones ? `<div class="aviso__acciones">${acciones}</div>` : ""}</div>`;
}
