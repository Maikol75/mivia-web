// ══════════════════════════════════════════════════════════════════
//  MiVía — Panel del operador (operador/index.html): arranque
//
//  Cada parte vive en su propio módulo de esta carpeta:
//
//    sesion.js        inicio y cierre de sesión
//    datos.js         reportes en tiempo real
//    mapa.js          mapa, mapa de calor y pantalla completa
//    cifras.js        tarjetas de cifras
//    tabla.js         tabla, filtros, búsqueda y paginación
//    exportar.js      exportar a CSV
//    detalle.js       detalle de un reporte, fotos, estado y eliminación
//    estadisticas.js  estadísticas (solo administradores)
//
//  Los botones del HTML no usan onclick: llevan data-accion="..." y aquí
//  se dice qué hace cada acción.
// ══════════════════════════════════════════════════════════════════

import { conectarAcciones } from "../comun/dom.js";
import { configurarSesion, entrar, salir } from "./sesion.js";
import { alternarCalor, alternarPantallaCompleta, enPantallaCompleta } from "./mapa.js";
import { configurarFiltros, cambiarPagina } from "./tabla.js";
import { exportarCsv } from "./exportar.js";
import {
    configurarDetalle, abrirDetalle, cerrarDetalle, cambiarEstado, verFoto, cerrarFoto,
    quitarDespues, pedirBorrado, cancelarBorrado, confirmarBorrado
} from "./detalle.js";
import { cargarEstadisticas } from "./estadisticas.js";

const ACCIONES = {
    // Sesión
    "entrar":                  () => entrar(),
    "salir":                   () => salir(),
    // Mapa
    "calor":                   () => alternarCalor(),
    "pantalla-completa":       () => alternarPantallaCompleta(),
    // Tabla
    "pagina":                  el => cambiarPagina(Number(el.dataset.paso)),
    "exportar":                () => exportarCsv(),
    "actualizar-estadisticas": () => cargarEstadisticas(),
    // Detalle (filas de la tabla, popups del mapa y "más apoyados")
    "abrir-detalle":           (el, e) => { e.preventDefault(); abrirDetalle(el.dataset.id); },
    "cerrar-detalle":          () => cerrarDetalle(),
    "estado":                  el => cambiarEstado(el.dataset.estado),
    "ver-foto":                el => verFoto(el.dataset.url),
    "cerrar-foto":             () => cerrarFoto(),
    "quitar-despues":          el => quitarDespues(Number(el.dataset.indice)),
    "pedir-borrado":           () => pedirBorrado(),
    "cancelar-borrado":        () => cancelarBorrado(),
    "confirmar-borrado":       () => confirmarBorrado(),
    // "cambiar-tema" lo atiende js/comun/tema.js
};

window.addEventListener("load", () => {
    configurarSesion();
    configurarFiltros();
    configurarDetalle();
    conectarAcciones(ACCIONES);

    document.addEventListener("keydown", e => {
        if (e.key !== "Escape") return;
        cerrarDetalle();
        cerrarFoto();
        if (enPantallaCompleta()) alternarPantallaCompleta();
    });
});
