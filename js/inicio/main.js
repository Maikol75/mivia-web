// ══════════════════════════════════════════════════════════════════
//  MiVía — Página pública (index.html): arranque
//
//  Diseño "mapa primero": el mapa ocupa toda la pantalla y el panel
//  (#hoja) tiene dos vistas, "reportes" y "reportar". Cada parte vive en
//  su propio módulo de esta carpeta:
//
//    panel.js       hoja / panel lateral, mover el mapa sin que lo tape
//    mapa.js        mapa, marcadores y grupos
//    pin.js         punto del daño que marca quien reporta
//    ubicacion.js   ubicación de quien visita y radio "cerca de ti"
//    lista.js       lista de reportes
//    buscador.js    buscador de lugares (catálogo + Nominatim)
//    formulario.js  formulario de nuevo reporte
//    galeria.js     fotos a pantalla completa
//    cifras.js      cifras del panel
//    datos.js       Supabase en vivo o modo demo
//
//  Los botones del HTML no usan onclick: llevan data-accion="..." y aquí
//  se dice qué hace cada acción.
// ══════════════════════════════════════════════════════════════════

import { conectarAcciones } from "../comun/dom.js";
import { cargarLugares } from "../../backend/lugares-service.js";
import { configurarHoja, abrirFormulario, cerrarFormulario, alternarMinimizado } from "./panel.js";
import { iniciarMapa, verReporteEnMapa } from "./mapa.js";
import { alternarModoPin, modoPinActivo, desactivarModoPin } from "./pin.js";
import { pedirUbicacion, cambiarRadio } from "./ubicacion.js";
import { pintarLista, verMas } from "./lista.js";
import { conectarBuscadores, reportarAqui } from "./buscador.js";
import {
    configurarFormulario, elegirGravedad, usarMiUbicacion,
    cerrarDuplicado, verDuplicadoEnMapa, cerrarConfirmacion
} from "./formulario.js";
import { configurarGaleria, verFotoDeReporte, irAFoto, moverGaleria, cerrarGaleria, galeriaAbierta } from "./galeria.js";
import { actualizarCifras } from "./cifras.js";
import { conectarDatos } from "./datos.js";

const ACCIONES = {
    // Panel
    "abrir-formulario":    () => abrirFormulario(),
    "cerrar-formulario":   () => cerrarFormulario(),
    "minimizar":           () => alternarMinimizado(),
    // Lista y ubicación
    "ubicar":              () => pedirUbicacion(),
    "radio":               el => cambiarRadio(el.dataset.radio),
    "ver-mas":             () => verMas(),
    "ver-reporte":         el => verReporteEnMapa(el.dataset.id),
    // Fotos
    "ver-foto":            el => verFotoDeReporte(el),
    "galeria-ir":          el => irAFoto(Number(el.dataset.indice)),
    "galeria-anterior":    () => moverGaleria(-1),
    "galeria-siguiente":   () => moverGaleria(1),
    "cerrar-galeria":      () => cerrarGaleria(),
    // Formulario
    "gravedad":            el => elegirGravedad(el),
    "mi-ubicacion":        () => usarMiUbicacion(),
    "modo-pin":            () => alternarModoPin(),
    "reportar-aqui":       () => reportarAqui(),
    // Avisos
    "cerrar-confirmacion": () => cerrarConfirmacion(),
    "cerrar-duplicado":    () => cerrarDuplicado(),
    "ver-duplicado":       () => verDuplicadoEnMapa(),
    // "cambiar-tema" lo atiende js/comun/tema.js
};

/** La barra del navegador en el celular toma el color de fondo de la página. */
function ajustarColorNavegador() {
    const meta = document.querySelector('meta[name="theme-color"]');
    const fondo = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    if (meta && fondo) meta.setAttribute("content", fondo);
}

window.addEventListener("load", () => {
    configurarHoja();
    iniciarMapa();
    pintarLista();
    actualizarCifras();
    conectarDatos();
    cargarLugares();                  // catálogo del buscador (queda guardado 12 h)
    pedirUbicacion({ auto: true });   // reportes cercanos (con permiso del navegador)
    ajustarColorNavegador();
    window.addEventListener("themechange", ajustarColorNavegador);

    conectarBuscadores();
    configurarFormulario();
    configurarGaleria();
    conectarAcciones(ACCIONES);

    document.addEventListener("keydown", e => {
        if (e.key !== "Escape") return;
        if (galeriaAbierta()) cerrarGaleria();
        if (modoPinActivo()) desactivarModoPin({ restaurar: true });
    });
});
