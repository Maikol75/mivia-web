// ══════════════════════════════════════════════════════════════════
//  MiVía — Configuración del mapa base (Leaflet)
//
//  Aquí se configura el proveedor de mapas y su API key.
//  Proveedores disponibles:
//     "osm"       → OpenStreetMap estándar, gratis, NO necesita key (valor por defecto,
//                   el mismo que usa la app móvil). Solo tiene estilo claro.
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
    provider: "osm",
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

/** Proveedor realmente en uso (cae a "osm" si falta la key). */
function resolveProvider() {
    const wanted = PROVIDERS[MAP_CONFIG.provider];
    if (!wanted) {
        console.warn(`[MiVía] Proveedor de mapa desconocido: "${MAP_CONFIG.provider}". Se usa "osm".`);
        return PROVIDERS.osm;
    }
    if (wanted.needsKey && !MAP_CONFIG.apiKey) {
        console.warn(`[MiVía] Falta la API key de "${MAP_CONFIG.provider}" en backend/map-config.js. Se usa "osm" mientras tanto.`);
        return PROVIDERS.osm;
    }
    return wanted;
}

function buildLayer(theme) {
    const p = resolveProvider();
    const url = theme === "dark" ? p.dark : p.light;
    return L.tileLayer(url, { ...p.options, key: MAP_CONFIG.apiKey, attribution: p.attribution });
}

/**
 * Añade al mapa la capa base del tema actual y la cambia sola
 * cuando la persona alterna entre modo claro y oscuro.
 */
export function addThemedBaseLayer(map) {
    const current = () => (window.getTheme ? window.getTheme() : "light");
    let layer = buildLayer(current()).addTo(map);
    window.addEventListener("themechange", () => {
        map.removeLayer(layer);
        layer = buildLayer(current()).addTo(map);
        layer.bringToBack();
    });
}
