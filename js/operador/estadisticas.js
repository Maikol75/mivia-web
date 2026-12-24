// ══════════════════════════════════════════════════════════════════
//  MiVía — Estadísticas (solo administradores)
//  Las calcula la función estadisticas() de Supabase.
// ══════════════════════════════════════════════════════════════════

import { $, escHtml } from "../comun/dom.js";
import { getEstadisticas } from "../../backend/admin-service.js";
import { estado } from "./estado.js";

const ESTADOS_BD = [
    ["pendiente",     "Pendiente",     "#FFA726"],
    ["en_revision",   "En revisión",   "#4FA3FF"],
    ["en_reparacion", "En reparación", "#7C5CFF"],
    ["reparado",      "Reparado",      "#2FD480"],
    ["rechazado",     "Rechazado",     "#9C94A8"],
];
const GRAVEDADES_BD = [["alta", "🔴 Crítico", "#F0384F"], ["media", "🟠 Moderado", "#FFA726"], ["baja", "🟢 Leve", "#2FD480"]];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const AZUL = "#33CCFF", GRIS = "#9C94A8";

let espera = null;

/** Cuando cambian los reportes, se recalculan con calma (una vez cada 1,5 s como mucho). */
export function programarEstadisticas() {
    if (!estado.esAdmin) return;
    clearTimeout(espera);
    espera = setTimeout(cargarEstadisticas, 1500);
}

function duracion(horas) {
    if (horas == null) return "—";
    if (horas < 1)  return `${Math.round(horas * 60)} min`;
    if (horas < 48) return `${Math.round(horas)} h`;
    return `${Math.round(horas / 24)} días`;
}

function barra(etiqueta, valor, maximo, color, detalle) {
    const pct = maximo ? Math.round(100 * valor / maximo) : 0;
    return `
        <div class="bar-row">
            <div class="bar-top"><span>${escHtml(etiqueta)}</span><strong>${escHtml(detalle ?? valor)}</strong></div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div>
        </div>`;
}

const sinDatos = texto => `<p class="stats-empty">${texto}</p>`;

export async function cargarEstadisticas() {
    if (!estado.esAdmin) return;
    const etiqueta = $("stats-actualizado");
    etiqueta.textContent = "Calculando…";
    let e;
    try {
        e = await getEstadisticas();
    } catch (err) {
        etiqueta.textContent = "Error";
        $("stats-kpis").innerHTML = `<p style="color:var(--coral)">${escHtml(err.message)}</p>`;
        return;
    }
    etiqueta.textContent = "Actualizado " + new Date(e.generado_en).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });

    pintarIndicadores(e);
    pintarBarras(e);
    pintarMeses(e.por_mes || []);
    pintarMasApoyados(e.mas_apoyados || []);
    pintarParticipacion(e);
}

function pintarIndicadores(e) {
    const kpis = [
        ["📋", e.total, "Reportes"],
        ["✅", e.porcentaje_reparados == null ? "—" : `${Math.round(e.porcentaje_reparados)}%`, "Reparados (sin rechazados)"],
        ["⏱️", duracion(e.horas_promedio_reparacion), "Tiempo promedio de reparación"],
        ["⌛", e.abiertos_mas_de_30_dias, "Abiertos hace más de 30 días"],
        ["👀", e.total_apoyos, "“Yo también lo vi” en total"],
    ];
    $("stats-kpis").innerHTML = kpis.map(([i, n, l]) =>
        `<div class="kpi"><span class="kpi-i">${i}</span><span class="kpi-n">${escHtml(n)}</span><span class="kpi-l">${l}</span></div>`
    ).join("");
}

function pintarBarras(e) {
    const total = e.total || 0;
    $("stats-estado").innerHTML = total
        ? ESTADOS_BD.map(([k, l, c]) => barra(l, e.por_estado[k] || 0, total, c)).join("")
        : sinDatos("Todavía no hay reportes.");

    $("stats-gravedad").innerHTML = total
        ? GRAVEDADES_BD.map(([k, l, c]) => barra(l, e.por_gravedad[k] || 0, total, c)).join("")
        : sinDatos("Sin datos.");

    const categorias = e.por_categoria || [];
    const maxCategoria = Math.max(1, ...categorias.map(c => c.total));
    $("stats-categorias").innerHTML = categorias.length
        ? categorias.map(c => barra(c.categoria, c.total, maxCategoria, AZUL, `${c.total} · ${c.reparados} reparados`)).join("")
        : sinDatos("Sin datos.");

    const municipios = e.por_municipio || [];
    const maxMunicipio = Math.max(1, ...municipios.map(m => m.total));
    $("stats-municipios").innerHTML = municipios.length
        ? municipios.map(m => barra(m.atendido ? m.municipio : `${m.municipio} (sin entidad)`, m.total, maxMunicipio,
                                    m.atendido ? AZUL : GRIS, `${m.total} · ${m.reparados} reparados`)).join("")
        : sinDatos("Sin datos.");
}

function pintarMeses(meses) {
    const max = Math.max(1, ...meses.flatMap(m => [m.creados, m.reparados]));
    $("stats-meses").innerHTML = `
        <div class="month-chart">
            ${meses.map(m => `
                <div class="month-col">
                    <div class="month-bars">
                        <div class="mb created" style="height:${Math.max(2, 100 * m.creados / max)}%" title="${m.creados} creados"><span>${m.creados}</span></div>
                        <div class="mb fixed"   style="height:${Math.max(2, 100 * m.reparados / max)}%" title="${m.reparados} reparados"><span>${m.reparados}</span></div>
                    </div>
                    <div class="month-label">${MESES[parseInt(m.mes.split("-")[1]) - 1]}</div>
                </div>`).join("")}
        </div>
        <div class="month-legend"><span class="dot created"></span>Creados <span class="dot fixed"></span>Reparados</div>`;
}

function pintarMasApoyados(top) {
    $("stats-apoyados").innerHTML = top.length
        ? top.map(r => `
            <div class="top-row" data-accion="abrir-detalle" data-id="${escHtml(String(r.id))}">
                <span class="top-n">👀 ${escHtml(r.apoyos)}</span>
                <span class="top-t">#${escHtml(r.id)} · ${escHtml(r.categoria)}<small>${escHtml(r.direccion || "Sin dirección")}</small></span>
            </div>`).join("")
        : sinDatos("Ningún reporte abierto tiene apoyos todavía.");
}

function pintarParticipacion(e) {
    $("stats-participacion").innerHTML = [
        ["👥", "Usuarios registrados", e.usuarios_registrados],
        ["📱", "Reportes desde la app (con cuenta)", e.reportes_con_cuenta],
        ["🌐", "Reportes anónimos desde la web", e.reportes_anonimos],
        ["📍", "Reportes en municipios sin entidad", e.sin_entidad ?? 0],
    ].map(([i, l, n]) => `<div class="part-row"><span>${i} ${l}</span><strong>${escHtml(n)}</strong></div>`).join("");
}
