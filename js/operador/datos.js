// ══════════════════════════════════════════════════════════════════
//  MiVía — Reportes en tiempo real para el panel
//  El acceso a la base de datos está en backend/admin-service.js.
// ══════════════════════════════════════════════════════════════════

import { $ } from "../comun/dom.js";
import { subscribeReportes } from "../../backend/admin-service.js";
import { estado, buscarReporte } from "./estado.js";
import { actualizarCifras } from "./cifras.js";
import { pintarTabla } from "./tabla.js";
import { pintarMarcadores, pintarCalor } from "./mapa.js";
import { pintarFotosDetalle } from "./detalle.js";
import { programarEstadisticas } from "./estadisticas.js";
import { mostrarAviso } from "./avisos.js";

let cancelarSuscripcion = null;

export function escucharReportes() {
    dejarDeEscuchar();
    cancelarSuscripcion = subscribeReportes(reportes => {
        const antes = estado.reportes.length;
        // Un moderador solo ve y gestiona los reportes de su municipio
        estado.reportes = estado.esAdmin ? reportes : reportes.filter(r => r.ciudadId === estado.miCiudadId);
        if (antes > 0 && estado.reportes.length > antes) {
            mostrarAviso("🆕", `Nuevo reporte recibido — ${estado.reportes.length} total`);
        }
        actualizarCifras();
        pintarTabla();
        pintarMarcadores();
        pintarCalor();
        // Si el detalle está abierto, refrescar sus fotos (p. ej. tras subir una de "después")
        if (estado.abiertoId && $("modal").classList.contains("show")) {
            const abierto = buscarReporte(estado.abiertoId);
            if (abierto) pintarFotosDetalle(abierto);
        }
        programarEstadisticas();
    }, () => {
        mostrarAviso("❌", "Error al leer los reportes. Revisa la conexión.");
    });
}

export function dejarDeEscuchar() {
    if (cancelarSuscripcion) { cancelarSuscripcion(); cancelarSuscripcion = null; }
}
