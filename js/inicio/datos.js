// ══════════════════════════════════════════════════════════════════
//  MiVía — Conexión con los datos (Supabase en vivo, o modo demo)
//  El acceso a la base de datos está en backend/reportes-service.js.
// ══════════════════════════════════════════════════════════════════

import { $, escHtml } from "../comun/dom.js";
import { haceCuanto } from "../comun/utilidades.js";
import { isSupabaseReady, subscribeReportes, getCategorias } from "../../backend/reportes-service.js";
import { REPORTES_DEMO } from "./constantes.js";
import { estado } from "./estado.js";
import { pintarMarcadores } from "./mapa.js";
import { pintarLista } from "./lista.js";
import { actualizarCifras } from "./cifras.js";
import { mostrarAviso } from "./avisos.js";

function pintarTodo(resaltarPrimero = false) {
    pintarMarcadores();
    pintarLista(resaltarPrimero);
    actualizarCifras();
}

export function conectarDatos() {
    if (!isSupabaseReady()) {
        $("setup-banner").classList.add("show");
        estado.reportes = [...REPORTES_DEMO];
        pintarTodo();
        return;
    }

    estado.enVivo = true;
    const insignia = $("db-badge");
    insignia.textContent = "En vivo";
    insignia.classList.remove("offline");

    cargarCategorias();

    let primeraCarga = true;
    subscribeReportes(reportes => {
        const antes = estado.reportes.length;
        // Los reportes rechazados (duplicados, falsos...) no se muestran al público
        estado.reportes = reportes
            .filter(r => r.status !== "rejected")
            .map(r => ({ ...r, date: haceCuanto(r.timestamp, "Ahora mismo") }));

        const llegoUno = !primeraCarga && estado.reportes.length > antes;
        if (llegoUno) mostrarAviso("info", `Nuevo reporte registrado — ${estado.reportes.length} en total`);

        pintarTodo(llegoUno);
        primeraCarga = false;

        $("last-updated").hidden = false;
        $("last-updated-time").textContent = new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
    }, () => {
        mostrarAviso("error", "No se pudieron cargar los reportes. Revisa tu conexión.");
    });
}

/**
 * Reemplaza las opciones fijas de "Tipo de daño" por las categorías de la
 * base de datos (las mismas que usa la app móvil).
 */
async function cargarCategorias() {
    const select = $("damage-type");
    try {
        const categorias = await getCategorias();
        if (!categorias.length) return;
        select.innerHTML = '<option value="">Selecciona el tipo de daño…</option>' +
            categorias.map(c => `<option value="${c.id}">${escHtml(c.nombre)}</option>`).join("");
    } catch (e) {
        console.error("No se pudieron cargar las categorías:", e);
        mostrarAviso("aviso", "No se pudieron cargar los tipos de daño");
    }
}
