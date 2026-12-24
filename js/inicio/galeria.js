// ══════════════════════════════════════════════════════════════════
//  MiVía — Galería de fotos a pantalla completa (lightbox)
// ══════════════════════════════════════════════════════════════════

import { $, escHtml } from "../comun/dom.js";
import { buscarReporte } from "./estado.js";

let fotos = [];
let indice = 0;

export const galeriaAbierta = () => $("lightbox").classList.contains("show");

export function abrirGaleria(lista, i = 0) {
    if (!lista?.length) return;
    fotos = lista;
    indice = i;
    pintar();
    $("lightbox").classList.add("show");
}

/** Miniatura de un popup: data-id, data-grupo ("antes" | "despues") y data-indice. */
export function verFotoDeReporte(el) {
    const r = buscarReporte(el.dataset.id);
    if (!r) return;
    abrirGaleria(el.dataset.grupo === "despues" ? r.afterPhotos : r.photos, Number(el.dataset.indice) || 0);
}

export function cerrarGaleria() {
    $("lightbox").classList.remove("show");
}

export function moverGaleria(paso) {
    irAFoto(indice + paso);
}

export function irAFoto(i) {
    indice = (i + fotos.length) % fotos.length;
    pintar();
}

function pintar() {
    const variasFotos = fotos.length > 1;
    $("lb-img").src = fotos[indice];
    $("lb-prev").style.display = variasFotos ? "grid" : "none";
    $("lb-next").style.display = variasFotos ? "grid" : "none";
    $("lb-thumbs").innerHTML = fotos.map((url, i) =>
        `<img class="lightbox-thumb ${i === indice ? "active" : ""}" src="${escHtml(url)}" alt="" data-accion="galeria-ir" data-indice="${i}" />`
    ).join("");
}

export function configurarGaleria() {
    // Clic en el fondo oscuro (no en la foto ni en los botones) cierra
    $("lightbox").addEventListener("click", e => { if (e.target === e.currentTarget) cerrarGaleria(); });
    document.addEventListener("keydown", e => {
        if (!galeriaAbierta()) return;
        if (e.key === "ArrowRight") moverGaleria(1);
        if (e.key === "ArrowLeft")  moverGaleria(-1);
    });
}
