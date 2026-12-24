# MiVía — Página web (antes VíasCúcuta)

Vista ciudadana para reportar daños viales y panel de operador para gestionarlos.
Usa la **misma base de datos de Supabase que la app móvil**: un reporte hecho
desde el celular aparece en la web y viceversa.

## 📂 Estructura de archivos

```
ProyectoIntegradorI/
│
├── index.html                  ← Vista ciudadana (HTML puro, sin lógica)
├── operador/index.html         ← Panel de operador (ruta /operador/, sin enlace público, noindex)
├── privacidad/index.html       ← Política de privacidad (enlazada desde el panel, el formulario y el login)
│
├── css/
│   ├── theme.css               ← Colores claro/oscuro compartidos
│   ├── index.css               ← Estilos de la vista ciudadana
│   ├── privacidad.css          ← Estilos de la política de privacidad
│   └── admin.css               ← Estilos del panel de operador
│
├── js/                         ← FRONTEND (lógica de UI, módulos ES sin compilar)
│   ├── comun/                  ← Lo que usan las dos páginas
│   │   ├── tema.js             ← Tema claro/oscuro (script clásico, carga en <head>)
│   │   ├── dom.js              ← $, escHtml, íconos y conectarAcciones (clics delegados)
│   │   └── utilidades.js       ← Fechas, "hace cuánto", distancias, tiempos de resolución
│   ├── inicio/                 ← Vista ciudadana (entrada: main.js)
│   │   ├── main.js             ← Mapa de acciones y arranque
│   │   ├── constantes.js · estado.js · avisos.js
│   │   ├── panel.js            ← Panel lateral / hoja en móvil
│   │   ├── mapa.js · pin.js    ← Mapa, marcadores, popups y pin del reporte
│   │   ├── ubicacion.js · lista.js · cifras.js
│   │   ├── buscador.js         ← Búsqueda de lugares y autocompletado
│   │   ├── formulario.js       ← Pasos, fotos, duplicados y envío
│   │   ├── galeria.js          ← Visor de fotos
│   │   └── datos.js            ← Reportes en vivo (o modo demo) y categorías
│   └── operador/               ← Panel de operador (entrada: main.js)
│       ├── main.js             ← Mapa de acciones y arranque
│       ├── constantes.js · estado.js · avisos.js
│       ├── sesion.js           ← Login y logout
│       ├── datos.js            ← Suscripción a reportes
│       ├── mapa.js             ← Marcadores, mapa de calor, pantalla completa
│       ├── tabla.js · cifras.js · exportar.js (CSV)
│       ├── detalle.js          ← Modal de detalle: estado, fotos "después", borrar
│       └── estadisticas.js
│
└── backend/                    ← BACKEND (acceso a datos / Supabase)
    ├── supabase-config.js      ← URL, llave pública y constantes compartidas
    ├── supabase-client.js      ← Cliente único + conversión BD ⇄ web + tiempo real
    ├── reportes-service.js     ← API para la vista ciudadana (lectura + creación + fotos)
    ├── admin-service.js        ← API para el panel (login con usuario, estados, eliminar)
    ├── map-config.js           ← Capas del mapa (OpenFreeMap) según el tema
    ├── lugares-service.js      ← Buscador: catálogo propio de lugares (tabla `lugares`)
    └── geocoding-service.js    ← Direcciones ⇄ coordenadas (respaldo con Nominatim)
```

## 🧩 Capas de la arquitectura

### 1. Capa de **presentación** (HTML + CSS)
- `index.html`, `operador/index.html` → solo estructura semántica.
- `css/*.css` → estilos visuales separados, sin mezclarse con lógica.

### 2. Capa de **frontend** (JS de UI)
- `js/inicio/`, `js/operador/` → manejan el DOM, eventos, mapa Leaflet, validaciones,
  galería, avisos, paginación, filtros, etc. Un módulo por tema; `main.js` solo arranca.
- `js/comun/` → piezas compartidas por ambas páginas.
- **Sin `onclick` en el HTML.** Los botones llevan `data-accion="nombre"` (y datos extra en
  `data-*`), y un único listener delegado (`conectarAcciones` en `dom.js`) llama a la
  función del mapa `ACCIONES` de cada `main.js`. Funciona también dentro de los popups.
  Para agregar un botón: ponle `data-accion` y añade la entrada en `ACCIONES`.
- **No tocan Supabase directamente.** Importan funciones del backend.

### 3. Capa de **backend** (acceso a datos)
- `backend/supabase-config.js` → única fuente de verdad de las credenciales.
- `backend/supabase-client.js` → crea el cliente y traduce las filas de la base de datos
  al formato que usa el frontend (por eso el frontend casi no cambió al migrar).
- `backend/reportes-service.js` → `subscribeReportes`, `createReporte`, `uploadPhotos`,
  `getCategorias`, `isSupabaseReady`.
- `backend/admin-service.js` → `onAuthChange`, `login`, `logout`, `subscribeReportes`,
  `updateStatus`, `deleteReporte`.

### 4. **Base de datos** (Supabase / PostgreSQL)
- El SQL está en `../supabase/` (raíz del proyecto), compartido con la app móvil.
  El orden de ejecución está en `../supabase/README.md`.
- Las reglas **RLS** son el filtro de seguridad real: cualquiera puede ver el mapa y
  crear reportes; solo **moderadores y administradores** cambian estados o eliminan.
- El historial de estados y la fecha de resolución los registra la base de datos sola.

## 🔄 Flujo de datos

```
┌─────────────┐    importa    ┌──────────────┐   supabase-js   ┌──────────┐
│  index.js   │  ───────────► │ reportes-    │  ─────────────► │ Supabase │ ◄── App móvil
│  (frontend) │               │ service.js   │                 │          │     (Flutter)
└─────────────┘               └──────────────┘                 └──────────┘
```

## 🔁 Estados y gravedad (iguales en la web y en la app)

| Se muestra como | Valor en la base de datos |
|---|---|
| Pendiente | `pendiente` |
| En revisión | `en_revision` |
| En reparación | `en_reparacion` |
| Reparado | `reparado` |
| Rechazado | `rechazado` (se oculta del mapa público) |
| Gravedad Leve / Moderado / Crítico | `baja` / `media` / `alta` |

## 👥 Quién puede hacer qué

| Acción | Visitante sin cuenta | Usuario de la app | Moderador / Admin |
|---|---|---|---|
| Ver mapa y reportes | ✅ | ✅ | ✅ |
| Crear reporte con fotos | ✅ (web, nombre opcional) | ✅ | ✅ |
| Entrar al panel de operador | ❌ | ❌ | ✅ |
| Cambiar estado / eliminar | ❌ | ❌ | ✅ |

Para volver moderador o admin a alguien (Supabase → SQL Editor):

```sql
update public.perfiles set rol = 'moderador' where usuario = 'su_usuario';
```

## 🚀 Cómo ejecutarlo

Como los archivos JS usan `import`/`export` (módulos ES), **el sitio debe servirse desde
un servidor HTTP**, no abrirse con `file://`:

```bash
# Opción 1: Python
python -m http.server 8000

# Opción 2: Node
npx http-server -p 8000

# Opción 3: WebStorm → clic derecho en index.html → Open in Browser
```

Luego entra a:
- `http://localhost:8000/index.html` → vista ciudadana
- `http://localhost:8000/operador/` → panel operador (entra con tu **usuario** de la app). No hay enlace a él desde la vista pública; la protección real es el login con rol `moderador`/`admin` y las reglas RLS de Supabase.

## 📝 Notas

- El plan gratuito de Supabase pausa el proyecto tras 7 días sin actividad. Antes de una
  presentación, entra al panel de Supabase y verifica que esté activo.
- Las fotos se reducen en el navegador (máx. 1280 px, JPEG) antes de subirlas, para no
  pasar el límite de 2 MB por foto ni gastar el almacenamiento gratuito.
- Si el sitio se publica en internet, conviene agregar un captcha al formulario
  (Supabase soporta hCaptcha y Cloudflare Turnstile) para evitar spam de reportes anónimos.

## 🔒 Seguridad

- La **llave anon** de `backend/supabase-config.js` es pública por diseño (va en el navegador);
  lo que protege los datos son las reglas **RLS**. Nunca pongas aquí la `service_role` ni
  ningún token `sbp_…`.
- Ambas páginas llevan una **Content-Security-Policy** (`<meta>` en el `<head>`): solo se
  cargan scripts, datos e imágenes de los dominios listados. Si cambias de proveedor de mapa
  o de proyecto de Supabase, agrega su dominio ahí o el mapa/los datos dejarán de cargar.
- Todos los scripts de CDN llevan **SRI** (`integrity=`). Si subes de versión una librería,
  actualiza también su hash.
- Todo texto que venga de la base de datos se inserta con `escHtml()` o `textContent`.
