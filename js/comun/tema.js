/* ══════════════════════════════════════════════════════════════════
   MiVía — Modo claro / oscuro (lo usan la página pública y el panel)

   Es un script clásico, no un módulo: se carga en el <head> sin "defer"
   para aplicar el tema antes de pintar la página y evitar el parpadeo.
   La preferencia se guarda en el navegador.

   Los botones con data-accion="cambiar-tema" alternan el tema.
   backend/map-config.js usa window.getTheme() y el evento "themechange".
══════════════════════════════════════════════════════════════════ */
(function () {
    var CLAVE = "mivia-theme";

    function leerGuardado() {
        try { var v = localStorage.getItem(CLAVE); return v === "dark" || v === "light" ? v : null; }
        catch (e) { return null; }
    }
    function guardar(tema) {
        try { localStorage.setItem(CLAVE, tema); } catch (e) { /* modo privado: se ignora */ }
    }

    function aplicar(tema, avisar) {
        document.documentElement.setAttribute("data-theme", tema);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", tema === "dark" ? "#08121E" : "#33CCFF");
        if (avisar) window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: tema } }));
    }

    window.getTheme = function () {
        return document.documentElement.getAttribute("data-theme") || "light";
    };
    window.setTheme = function (tema) {
        guardar(tema);
        aplicar(tema, true);
    };
    function alternar() {
        window.setTheme(window.getTheme() === "dark" ? "light" : "dark");
    }

    // Tema inicial: el guardado; si no hay, claro.
    aplicar(leerGuardado() || "light", false);

    document.addEventListener("click", function (e) {
        if (e.target.closest && e.target.closest('[data-accion="cambiar-tema"]')) alternar();
    });

    // Si el tema cambia en otra pestaña (por ejemplo, entre la página y el panel)
    window.addEventListener("storage", function (e) {
        if (e.key === CLAVE && (e.newValue === "dark" || e.newValue === "light")) aplicar(e.newValue, true);
    });
})();
