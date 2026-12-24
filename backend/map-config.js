// ══════════════════════════════════════════════════════════════════
//  MiVía — Configuración del mapa base (Leaflet)
//
//  Aquí se configura el proveedor de mapas y su API key.
//  Proveedores disponibles:
//     "openfreemap" → mapa vectorial claro/oscuro, gratis, NO necesita key (valor por
//                   defecto). Necesita MapLibre GL: ambas páginas lo cargan en el <head>.
//     "osm"       → OpenStreetMap estándar, gratis, NO necesita key (el mismo que usa
//                   la app móvil). Solo tiene estilo claro.
//     "carto"     → gratis, NO necesita key. Tiene estilo claro y oscuro.
//     "maptiler"  → https://cloud.maptiler.com/account/keys/
//     "mapbox"    → https://account.mapbox.com/access-tokens/
//     "stadia"    → https://client.stadiamaps.com/
//     "geoapify"  → https://myprojects.geoapify.com/
//
//  Pasos: 1) cambia `provider`  2) pega tu key en `apiKey`.
//  Si el proveedor necesita key y `apiKey` está vacío, se usa "osm"
//  automáticamente para que el mapa nunca quede en blanco.
//
//  IMPORTANTE: una key de mapas va en el navegador y es visible para
//  cualquiera. Restríngela por dominio (HTTP referrer) en el panel del
//  proveedor para que nadie más pueda gastar tu cuota.
// ══════════════════════════════════════════════════════════════════

export const MAP_CONFIG = {
    // El mismo mapa en la vista ciudadana y en el panel de operador:
    // estilo claro y minimalista para que los marcadores de daños resalten.
    // Gratis, sin key y sin límite.
    provider: "openfreemap",
    apiKey:   ""
};

const PROVIDERS = {
    // OpenStreetMap estándar (igual que la app móvil). No existe versión oscura:
    // el mapa se ve claro tanto en modo claro como en modo oscuro.
    osm: {
        needsKey: false,
        light: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        dark:  "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        options: { maxZoom: 19 },
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    },
    carto: {
        needsKey: false,
        light: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
        dark:  "https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png",
        options: { subdomains: "abcd", maxZoom: 20 },
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
    },
    // OpenFreeMap (mapa vectorial): estilo "positron" en claro y "dark" en oscuro.
    // Necesita MapLibre GL y su plugin para Leaflet (index.html los carga). Si el
    // navegador no tiene WebGL, se usa "osm" automáticamente.
    openfreemap: {
        needsKey: false,
        vector: true,
        light: "https://tiles.openfreemap.org/styles/positron",
        dark:  "https://tiles.openfreemap.org/styles/dark"
    },
    maptiler: {
        needsKey: true,
        light: "https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key={key}",
        dark:  "https://api.maptiler.com/maps/streets-v2-dark/256/{z}/{x}/{y}.png?key={key}",
        options: { maxZoom: 22 },
        attribution: '&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    },
    mapbox: {
        needsKey: true,
        light: "https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}@2x?access_token={key}",
        dark:  "https://api.mapbox.com/styles/v1/mapbox/dark-v11/tiles/256/{z}/{x}/{y}@2x?access_token={key}",
        options: { maxZoom: 22 },
        attribution: '&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    },
    stadia: {
        needsKey: true,
        light: "https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png?api_key={key}",
        dark:  "https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png?api_key={key}",
        options: { maxZoom: 20 },
        attribution: '&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    },
    geoapify: {
        needsKey: true,
        light: "https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey={key}",
        dark:  "https://maps.geoapify.com/v1/tile/dark-matter/{z}/{x}/{y}.png?apiKey={key}",
        options: { maxZoom: 19 },
        attribution: 'Powered by <a href="https://www.geoapify.com/">Geoapify</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }
};

/** Nombre del proveedor realmente en uso (cae a "osm" si falta la key). */
function resolveProviderName(name = MAP_CONFIG.provider) {
    const wanted = PROVIDERS[name];
    if (!wanted) {
        console.warn(`[MiVía] Proveedor de mapa desconocido: "${name}". Se usa "osm".`);
        return "osm";
    }
    if (wanted.needsKey && !MAP_CONFIG.apiKey) {
        console.warn(`[MiVía] Falta la API key de "${name}" en backend/map-config.js. Se usa "osm" mientras tanto.`);
        return "osm";
    }
    if (wanted.vector && !puedeVectorial()) {
        console.warn(`[MiVía] "${name}" necesita MapLibre GL y WebGL. Se usa "osm".`);
        return "osm";
    }
    return name;
}

/** ¿Está cargado MapLibre GL (con su plugin de Leaflet) y el navegador tiene WebGL? */
function puedeVectorial() {
    if (typeof L.maplibreGL !== "function" || !window.maplibregl) return false;
    try {
        const c = document.createElement("canvas");
        return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch { return false; }
}

function buildLayer(providerName, theme) {
    const p = PROVIDERS[providerName];
    const url = theme === "dark" ? p.dark : p.light;
    if (p.vector) {
        const capa = L.maplibreGL({ style: url });   // la atribución sale del propio estilo
        capa.once("add", () => taparImagenesFaltantes(capa.getMaplibreMap()));
        return capa;
    }
    return L.tileLayer(url, { ...p.options, key: MAP_CONFIG.apiKey, attribution: p.attribution });
}

/**
 * Los estilos de OpenFreeMap nombran texturas (p. ej. "wood-pattern") que no
 * vienen en su sprite, y MapLibre lo avisa en consola. Se rellenan con un
 * píxel transparente: el mapa se ve igual y la consola queda limpia.
 */
function taparImagenesFaltantes(mapaGL) {
    if (!mapaGL) return;
    mapaGL.on("styleimagemissing", e => {
        if (!mapaGL.hasImage(e.id)) mapaGL.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) });
    });
}

/**
 * Añade al mapa la capa base del tema actual y la cambia sola
 * cuando la persona alterna entre modo claro y oscuro.
 * @param {L.Map} map
 */
/**
 * Límites de los mapas (página pública y panel del operador).
 * - ZOOM_MINIMO: con él se ve Colombia completa.
 * - LIMITES_MAPA: zona de la que no se puede salir (Colombia con margen,
 *   incluye San Andrés). Además de que MiVía solo atiende municipios
 *   colombianos, evita llegar a los polos o alejarse al mundo entero, donde
 *   MapLibre ya no se mueve igual que Leaflet y los íconos quedan corridos.
 */
export const ZOOM_MINIMO = 5;
export const LIMITES_MAPA = [[-10, -90], [18, -60]];
export const OPCIONES_LIMITES = {
    minZoom: ZOOM_MINIMO,
    maxBounds: LIMITES_MAPA,
    maxBoundsViscosity: 1.0 // el borde es firme: no se puede arrastrar más allá
};

export function addThemedBaseLayer(map) {
    const current = () => (window.getTheme ? window.getTheme() : "light");
    const nombre = resolveProviderName(MAP_CONFIG.provider);
    // Permite ajustar el estilo de las teselas por proveedor desde el CSS (p. ej. .tiles-osm)
    map.getContainer().classList.add("tiles-" + nombre);
    let layer = buildLayer(nombre, current()).addTo(map);
    window.addEventListener("themechange", () => {
        // Mapa vectorial: solo se cambia el estilo. Destruirlo y crearlo de nuevo
        // cortaba las descargas en curso (AbortError en la consola) y parpadeaba.
        const mapaGL = PROVIDERS[nombre].vector && layer.getMaplibreMap ? layer.getMaplibreMap() : null;
        if (mapaGL) {
            const p = PROVIDERS[nombre];
            mapaGL.setStyle(current() === "dark" ? p.dark : p.light);
            return;
        }
        map.removeLayer(layer);
        layer = buildLayer(nombre, current()).addTo(map);
        if (layer.bringToBack) layer.bringToBack();
    });
}
