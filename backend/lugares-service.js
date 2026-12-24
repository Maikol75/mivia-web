// ══════════════════════════════════════════════════════════════════
//  MiVía — Catálogo de lugares (tabla public.lugares de Supabase)
//
//  El buscador consulta primero este catálogo: es instantáneo, conoce
//  nombres locales y siglas ("HUEM", "UFPS", "cenabastos") y nunca se
//  va a otra ciudad. Nominatim queda como respaldo para direcciones
//  de calle (ver geocoding-service.js).
//
//  La app móvil usa la misma tabla y las mismas reglas de puntuación
//  (mivia APP/lib/services/lugares_service.dart): si cambias algo
//  aquí, cámbialo también allá.
// ══════════════════════════════════════════════════════════════════

import { supabase, isSupabaseReady } from "./supabase-client.js";

const CLAVE_CACHE = "mivia-lugares-v2";   // v1 guardaba solo las primeras 1000 filas
const DURACION_CACHE_MS = 12 * 60 * 60 * 1000;   // 12 h

export const TIPO_LUGAR = {
    municipio: "Municipio",       barrio: "Barrio",            vereda: "Vereda",
    terminal: "Terminal",         aeropuerto: "Aeropuerto",    universidad: "Universidad",
    hospital: "Hospital",         clinica: "Clínica",          colegio: "Colegio",
    comercio: "Centro comercial", supermercado: "Supermercado", mercado: "Mercado",
    parque: "Parque",             estadio: "Escenario deportivo", iglesia: "Iglesia",
    alcaldia: "Alcaldía",         entidad: "Entidad pública",  sitio: "Sitio conocido"
};

// Desempate entre lugares con el mismo puntaje de texto: los más buscados primero
const PESO_TIPO = {
    terminal: 9, aeropuerto: 9, universidad: 8, hospital: 8, municipio: 7, comercio: 7,
    mercado: 6, estadio: 6, clinica: 5, alcaldia: 5, entidad: 5, barrio: 4,
    sitio: 4, supermercado: 3, parque: 3, colegio: 2, iglesia: 2, vereda: 1
};
// Tipos cuyo nombre suele abreviarse por siglas (HUEM, UFPS, UDES…)
const TIPOS_CON_SIGLA = new Set(["universidad", "hospital", "clinica", "entidad", "terminal", "colegio"]);
const PALABRAS_VACIAS = new Set(["de", "del", "la", "las", "el", "los", "y", "e", "en"]);

/* ──────────── Texto ──────────── */

/** "Clínica  Santa-Ana." → "clinica santa ana" */
export function normalizar(texto) {
    return String(texto || "")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[.'´`"]/g, "")
        .replace(/[^a-z0-9ñ]+/g, " ")
        .trim();
}

const palabras = t => t.split(" ").filter(p => p && !PALABRAS_VACIAS.has(p));

/** ¿a y b difieren como mucho en una letra (cambio, sobra, falta o dos letras al revés)? */
function unaLetraDeDiferencia(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (a.length === b.length) {
        if (a.slice(i + 1) === b.slice(i + 1)) return true;                       // cambio
        return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); // transposición
    }
    const [largo, corto] = a.length > b.length ? [a, b] : [b, a];
    return largo.slice(i + 1) === corto.slice(i);                                  // sobra / falta
}

/**
 * Puntaje de un nombre (ya normalizado) contra la búsqueda (ya normalizada).
 * 100 igual · 80 empieza igual · 60 una palabra empieza igual · 50 todas las
 * palabras buscadas empiezan alguna palabra del nombre · 40 lo contiene ·
 * 25 igual salvo un error de tipeo · 0 nada.
 */
function puntajeNombre(nombre, q) {
    if (!nombre || !q) return 0;
    if (nombre === q) return 100;
    if (nombre.startsWith(q)) return 80;
    if (nombre.includes(" " + q)) return 60;
    const pq = palabras(q), pn = palabras(nombre);
    if (pq.length > 1 && pq.every(w => pn.some(n => n.startsWith(w)))) return 50;
    if (nombre.includes(q)) return 40;
    // Error de tipeo: cada palabra buscada de 5+ letras coincide (salvo una letra)
    // con el comienzo de alguna palabra del nombre
    if (pq.length && pq.every(w => w.length >= 5 && pn.some(n => unaLetraDeDiferencia(n.slice(0, w.length), w) || unaLetraDeDiferencia(n, w)))) {
        return 25;
    }
    return 0;
}

/** "Universidad Francisco de Paula Santander" → "ufps" */
function sigla(nombreNormalizado) {
    return palabras(nombreNormalizado).map(p => p[0]).join("");
}

/* ──────────── Catálogo ──────────── */

let catalogo = null;        // lugares ya preparados para buscar
let cargando = null;

function preparar(filas) {
    return filas.map(f => {
        const nombres = [f.nombre, ...(f.alias || [])].map(normalizar).filter(Boolean);
        return {
            id: f.id,
            nombre: f.nombre,
            tipo: f.tipo,
            alias: f.alias || [],
            lat: f.lat,
            lng: f.lng,
            municipio: f.municipios?.nombre || f.municipio || null,
            prioridad: f.prioridad || 0,
            _nombres: nombres,
            _sigla: TIPOS_CON_SIGLA.has(f.tipo) ? sigla(normalizar(f.nombre)) : ""
        };
    });
}

/**
 * Carga el catálogo (una vez por sesión; se guarda 12 h en el navegador).
 * Sin Supabase configurado devuelve una lista vacía y el buscador usa solo Nominatim.
 * @returns {Promise<object[]>}
 */
// Supabase entrega como mucho 1000 filas por consulta: el catálogo se pide por páginas
const FILAS_POR_PAGINA = 1000;

async function descargarTodo() {
    const data = [];
    for (let desde = 0; ; desde += FILAS_POR_PAGINA) {
        const { data: pagina, error } = await supabase
            .from("lugares")
            .select("id, nombre, tipo, alias, lat, lng, prioridad, municipios(nombre)")
            .eq("activo", true)
            .order("id")
            .range(desde, desde + FILAS_POR_PAGINA - 1);
        if (error) return { data: null, error };
        data.push(...pagina);
        if (pagina.length < FILAS_POR_PAGINA) return { data, error: null };
    }
}

export function cargarLugares() {
    if (catalogo) return Promise.resolve(catalogo);
    if (cargando) return cargando;
    if (!isSupabaseReady()) { catalogo = []; return Promise.resolve(catalogo); }

    cargando = (async () => {
        try {
            const guardado = JSON.parse(localStorage.getItem(CLAVE_CACHE) || "null");
            if (guardado && Date.now() - guardado.fecha < DURACION_CACHE_MS && Array.isArray(guardado.filas)) {
                catalogo = preparar(guardado.filas);
                return catalogo;
            }
        } catch { /* caché dañada o modo privado: se descarga de nuevo */ }

        const { data, error } = await descargarTodo();
        if (error) {
            console.warn("[MiVía] No se pudo cargar el catálogo de lugares:", error.message);
            catalogo = [];
            cargando = null;          // se reintenta en la próxima búsqueda
            return catalogo;
        }
        const filas = data.map(f => ({ ...f, municipio: f.municipios?.nombre || null, municipios: undefined }));
        try { localStorage.setItem(CLAVE_CACHE, JSON.stringify({ fecha: Date.now(), filas })); } catch { /* sin espacio */ }
        catalogo = preparar(filas);
        return catalogo;
    })();
    return cargando;
}

/** Lugares ya cargados (vacío si todavía no han llegado). */
export const lugaresCargados = () => catalogo || [];

/* ──────────── Búsqueda ──────────── */

function distanciaKm(a, b) {
    const R = 6371, rad = x => x * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Busca en el catálogo. Instantáneo (no usa la red).
 * @param {string} texto
 * @param {{ limite?: number, cerca?: {lat:number,lng:number} }} [op]
 *        cerca: da un pequeño impulso a lo que está a menos de 3 km
 * @returns {object[]} lugares, del más al menos parecido. Cada uno trae `coincidencia`:
 *          100 nombre o alias exacto (o sigla), 80 empieza igual, 60 o menos parcial.
 */
export function buscarEnCatalogo(texto, { limite = 6, cerca = null } = {}) {
    const q = normalizar(texto);
    if (!q || !catalogo?.length) return [];

    const resultados = [];
    for (const l of catalogo) {
        let p = 0;
        for (const n of l._nombres) {
            const s = puntajeNombre(n, q);
            if (s > p) p = s;
            if (p === 100) break;
        }
        if (l._sigla && q.length >= 3 && l._sigla === q.replace(/ /g, "")) p = Math.max(p, 100);
        if (!p) continue;

        let total = p + PESO_TIPO[l.tipo] / 10 + l.prioridad;
        if (cerca && distanciaKm(cerca, l) < 3) total += 2;
        resultados.push({ l, p: Math.min(p, 100), total });
    }
    resultados.sort((a, b) => b.total - a.total || a.l.nombre.localeCompare(b.l.nombre, "es"));
    return resultados.slice(0, limite).map(r => ({ ...r.l, coincidencia: r.p }));
}

/** Sugerencias con la caja vacía: los lugares más útiles (terminal, aeropuerto, hospitales…). */
export function lugaresDestacados(limite = 6) {
    if (!catalogo?.length) return [];
    return [...catalogo]
        .filter(l => l.prioridad > 0)
        .sort((a, b) => b.prioridad - a.prioridad || PESO_TIPO[b.tipo] - PESO_TIPO[a.tipo] || a.nombre.localeCompare(b.nombre, "es"))
        .slice(0, limite);
}
