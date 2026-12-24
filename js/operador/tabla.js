// ══════════════════════════════════════════════════════════════════
//  MiVía — Tabla de reportes: filtros, búsqueda y paginación
// ══════════════════════════════════════════════════════════════════

import { $, escHtml } from "../comun/dom.js";
import { haceCuanto } from "../comun/utilidades.js";
import { ETIQUETA_GRAVEDAD, ETIQUETA_ESTADO, REPORTES_POR_PAGINA } from "./constantes.js";
import { estado } from "./estado.js";

const filtro = { gravedad: "todos", estado: "todos", texto: "" };
let pagina = 1;

/** Reportes que cumplen los filtros y la búsqueda (los usan la tabla y el CSV). */
export function reportesFiltrados() {
    const texto = filtro.texto.toLowerCase();
    const contiene = v => v && v.toLowerCase().includes(texto);
    return estado.reportes.filter(r =>
        (filtro.gravedad === "todos" || r.severity === filtro.gravedad) &&
        (filtro.estado   === "todos" || r.status   === filtro.estado) &&
        (!texto || contiene(r.type) || contiene(r.address) || contiene(r.reporter) || contiene(r.desc))
    );
}

export function configurarFiltros() {
    $("search-input").addEventListener("input", e => {
        filtro.texto = e.target.value.trim();
        pagina = 1;
        pintarTabla();
    });
    conectarGrupo("[data-sev]",    b => { filtro.gravedad = b.dataset.sev; });
    conectarGrupo("[data-status]", b => { filtro.estado   = b.dataset.status; });
}

/** Botones de un filtro: solo uno activo a la vez. */
function conectarGrupo(selector, aplicar) {
    const botones = document.querySelectorAll(selector);
    botones.forEach(boton => boton.addEventListener("click", () => {
        botones.forEach(b => b.classList.toggle("active", b === boton));
        aplicar(boton);
        pagina = 1;
        pintarTabla();
    }));
}

export function cambiarPagina(paso) {
    const ultima = Math.ceil(reportesFiltrados().length / REPORTES_POR_PAGINA) || 1;
    pagina = Math.max(1, Math.min(pagina + paso, ultima));
    pintarTabla();
}

const vacio = '<span style="color:var(--gray);font-size:.8rem;">—</span>';

function fila(r) {
    return `
        <tr data-accion="abrir-detalle" data-id="${escHtml(String(r.id))}">
            <td data-label="Tipo de daño" class="td-type">${escHtml(r.type) || "—"}</td>
            <td data-label="Dirección" class="td-addr" title="${escHtml(r.address)}">${escHtml(r.address) || "—"}</td>
            <td data-label="Severidad"><span class="badge badge-${escHtml(r.severity)}">${ETIQUETA_GRAVEDAD[r.severity] || escHtml(r.severity)}</span></td>
            <td data-label="Estado"><span class="badge badge-${escHtml(r.status)}">${ETIQUETA_ESTADO[r.status] || escHtml(r.status)}</span></td>
            <td data-label="Fotos">${r.photos?.length ? `<span class="photos-count">📷 ${r.photos.length}</span>` : vacio}</td>
            <td data-label="Apoyos">${r.apoyos ? `<span class="photos-count">👀 ${r.apoyos}</span>` : vacio}</td>
            <td data-label="Hace" class="td-date">${haceCuanto(r.timestamp)}</td>
            <td data-label="Reportado por" class="td-date">${escHtml(r.reporter) || "Anónimo"}</td>
        </tr>`;
}

export function pintarTabla() {
    const filtrados = reportesFiltrados();
    const ultima = Math.ceil(filtrados.length / REPORTES_POR_PAGINA) || 1;
    if (pagina > ultima) pagina = ultima;
    const desde = (pagina - 1) * REPORTES_POR_PAGINA;
    const visibles = filtrados.slice(desde, desde + REPORTES_POR_PAGINA);

    $("tabla-body").innerHTML = filtrados.length
        ? visibles.map(fila).join("")
        : '<tr><td colspan="8" class="empty">No hay reportes con estos filtros.</td></tr>';

    const total = filtrados.length;
    $("page-info").textContent = total
        ? `Mostrando ${desde + 1}–${Math.min(desde + REPORTES_POR_PAGINA, total)} de ${total} reportes`
        : "0 reportes encontrados";
    $("page-current").textContent = `${pagina} / ${ultima}`;
    $("btn-prev").disabled = pagina <= 1;
    $("btn-next").disabled = pagina >= ultima;
}
