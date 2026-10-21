/* ══════════════════════════════════════════════════════════════════
   MiVía — Modo claro / oscuro (compartido por index.html y admin.html)
   Se carga en el <head> (sin "defer") para aplicar el tema antes de pintar
   la página y evitar el parpadeo. La preferencia se guarda en el navegador.
══════════════════════════════════════════════════════════════════ */
(function () {
    var KEY = "mivia-theme";

    function readSaved() {
        try { var v = localStorage.getItem(KEY); return v === "dark" || v === "light" ? v : null; }
        catch (e) { return null; }
    }
    function save(theme) {
        try { localStorage.setItem(KEY, theme); } catch (e) { /* modo privado: se ignora */ }
    }

    function apply(theme, announce) {
        document.documentElement.setAttribute("data-theme", theme);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", theme === "dark" ? "#08121E" : "#33CCFF");
        if (announce) {
            window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: theme } }));
        }
    }

    window.getTheme = function () {
        return document.documentElement.getAttribute("data-theme") || "light";
    };
    window.setTheme = function (theme) {
        save(theme);
        apply(theme, true);
    };
    window.toggleTheme = function () {
        window.setTheme(window.getTheme() === "dark" ? "light" : "dark");
    };

    // Tema inicial: el guardado; si no hay, claro.
    apply(readSaved() || "light", false);

    // Si el tema cambia en otra pestaña (por ejemplo, entre la página y el panel)
    window.addEventListener("storage", function (e) {
        if (e.key === KEY && (e.newValue === "dark" || e.newValue === "light")) {
            apply(e.newValue, true);
        }
    });
})();
