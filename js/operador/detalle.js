// ══════════════════════════════════════════════════════════════════
//  MiVía — Detalle de un reporte: datos, fotos, estado y eliminación
// ══════════════════════════════════════════════════════════════════

import { $, escHtml } from "../comun/dom.js";
import { haceCuanto } from "../comun/utilidades.js";
import { updateStatus, deleteReporte, subirFotoDespues, eliminarFotoDespues } from "../../backend/admin-service.js";
import { ETIQUETA_GRAVEDAD, ETIQUETA_ESTADO, ESTADOS, TIPOS_FOTO } from "./constantes.js";
import { estado, buscarReporte, puedeGestionar } from "./estado.js";
import { irAlReporte } from "./mapa.js";
import { mostrarAviso } from "./avisos.js";

const reporteAbierto = () => buscarReporte(estado.abiertoId);

export function configurarDetalle() {
    $("modal").addEventListener("click", e => { if (e.target === e.currentTarget) cerrarDetalle(); });
    $("after-input").addEventListener("change", e => subirDespues(e.target));
    // Cualquier clic en la foto ampliada la cierra
    $("lightbox").addEventListener("click", cerrarFoto);
}

export function abrirDetalle(id) {
    const r = buscarReporte(id);
    if (!r) return;
    estado.abiertoId = r.id;

    $("m-title").textContent    = r.type    || "—";
    $("m-addr").textContent     = r.address || "—";
    $("m-municipio").textContent = r.municipio
        ? `${r.municipio}${r.departamento ? ", " + r.departamento : ""}${r.sinEntidad ? " · sin entidad en MiVía (solo el admin puede gestionarlo)" : ""}`
        : (r.sinEntidad ? "Sin entidad asignada" : "—");
    $("m-desc").textContent     = r.desc     || "Sin descripción.";
    $("m-reporter").textContent = r.reporter || "Ciudadano anónimo";
    $("m-date").textContent     = haceCuanto(r.timestamp);

    const lat = r.lat ? Number(r.lat).toFixed(5) : null;
    const lng = r.lng ? Number(r.lng).toFixed(5) : null;
    $("m-coords").textContent = lat && lng ? `${lat}, ${lng}` : "—";
    const gmaps = $("m-gmaps");
    if (lat && lng) gmaps.href = `https://www.google.com/maps?q=${lat},${lng}`;
    gmaps.style.display = lat && lng ? "inline-flex" : "none";

    $("m-badges").innerHTML =
        `<span class="badge badge-${escHtml(r.severity)}">${ETIQUETA_GRAVEDAD[r.severity] || escHtml(r.severity)}</span>
         <span class="badge badge-${escHtml(r.status)}">${ETIQUETA_ESTADO[r.status] || escHtml(r.status)}</span>`;

    $("m-apoyos").textContent = r.apoyos
        ? `${r.apoyos} ${r.apoyos === 1 ? "persona también lo vio" : "personas también lo vieron"}`
        : "Nadie más lo ha confirmado todavía";

    pintarFotosDetalle(r);

    ESTADOS.forEach(s => $("btn-" + s).classList.toggle("current", r.status === s));
    $("delete-zone").classList.toggle("show", r.status === "done" || r.status === "rejected");
    cancelarBorrado();

    if (r.lat && r.lng) irAlReporte(r.lat, r.lng);
    $("modal").classList.add("show");
}

export function cerrarDetalle() {
    $("modal").classList.remove("show");
    estado.abiertoId = null;
}

/* ──────────── Fotos de "antes" y "después" ──────────── */
const miniatura = (url, alt) =>
    `<img src="${escHtml(url)}" alt="${alt}" data-accion="ver-foto" data-url="${escHtml(url)}" />`;

export function pintarFotosDetalle(r) {
    const antes = r.photos || [];
    $("m-photos-section").style.display = antes.length ? "block" : "none";
    $("m-photos").innerHTML = antes.map(url => miniatura(url, "foto")).join("");

    // "Después": la ven todos; la agregan o quitan el admin y el moderador del municipio
    const gestiona = puedeGestionar(r);
    const despues = r.afterPhotos || [];
    $("m-after-section").style.display = (despues.length || gestiona) ? "block" : "none";
    $("m-after-admin").hidden = !gestiona;
    $("m-after-photos").innerHTML = despues.length
        ? despues.map((url, i) => `
            <div class="after-thumb">
                ${miniatura(url, "después")}
                ${gestiona ? `<button class="after-remove" title="Quitar foto" data-accion="quitar-despues" data-indice="${i}">✕</button>` : ""}
            </div>`).join("")
        : '<span style="color:var(--gray);font-size:.85rem;">Aún no hay foto de cómo quedó la vía.</span>';
}

async function subirDespues(input) {
    const archivo = input.files && input.files[0];
    input.value = "";
    if (!archivo || !estado.abiertoId) return;
    if (!TIPOS_FOTO.includes(archivo.type)) {
        mostrarAviso("⚠️", "Formato no permitido (usa JPG, PNG o WEBP)");
        return;
    }
    const etiqueta = $("after-upload-label");
    etiqueta.classList.add("loading");
    try {
        await subirFotoDespues(estado.abiertoId, archivo);
        mostrarAviso("✨", 'Foto de "después" agregada');
    } catch (e) {
        mostrarAviso("❌", e.message || "No se pudo subir la foto");
    } finally {
        etiqueta.classList.remove("loading");
    }
}

export async function quitarDespues(indice) {
    const ruta = reporteAbierto()?.afterPaths?.[indice];
    if (!ruta || !confirmarQuitar()) return;
    try {
        await eliminarFotoDespues(ruta);
        mostrarAviso("🗑️", "Foto quitada");
    } catch (e) {
        mostrarAviso("❌", e.message);
    }
}

// Confirmación sin diálogos del navegador: segundo clic antes de 3 s
let primerClicQuitar = 0;
function confirmarQuitar() {
    if (Date.now() - primerClicQuitar < 3000) { primerClicQuitar = 0; return true; }
    primerClicQuitar = Date.now();
    mostrarAviso("⚠️", "Haz clic otra vez en ✕ para confirmar");
    return false;
}

/* ──────────── Foto ampliada ──────────── */
export function verFoto(url) {
    $("lb-img").src = url;
    $("lightbox").classList.add("show");
}

export function cerrarFoto() {
    $("lightbox").classList.remove("show");
}

/* ──────────── Estado ──────────── */
export async function cambiarEstado(nuevo) {
    if (!estado.abiertoId) return;
    try {
        await updateStatus(estado.abiertoId, nuevo);
        mostrarAviso("✅", `Estado cambiado a "${ETIQUETA_ESTADO[nuevo]}"`);
        cerrarDetalle();
    } catch (e) {
        console.error(e);
        mostrarAviso("❌", e.message || "Error al actualizar el estado.");
    }
}

/* ──────────── Eliminar (solo reparados o rechazados) ──────────── */
export function pedirBorrado() {
    $("confirm-zone").classList.add("show");
}

export function cancelarBorrado() {
    $("confirm-zone").classList.remove("show");
}

export async function confirmarBorrado() {
    if (!estado.abiertoId) return;
    try {
        await deleteReporte(estado.abiertoId, reporteAbierto()?.photoPaths || []);
        mostrarAviso("🗑️", "Reporte eliminado correctamente");
        cerrarDetalle();
    } catch (e) {
        console.error(e);
        mostrarAviso("❌", e.message || "Error al eliminar el reporte.");
        cancelarBorrado();
    }
}
