// ══════════════════════════════════════════════════════════════════
//  MiVía — Inicio y cierre de sesión del panel
//  Solo entran moderadores y administradores (lo decide backend/admin-service.js).
// ══════════════════════════════════════════════════════════════════

import { $ } from "../comun/dom.js";
import { onAuthChange, login, logout } from "../../backend/admin-service.js";
import { estado } from "./estado.js";
import { iniciarMapa, mapa } from "./mapa.js";
import { escucharReportes, dejarDeEscuchar } from "./datos.js";
import { cargarEstadisticas } from "./estadisticas.js";

const loginVisible = () => $("login-screen").style.display !== "none";

export function configurarSesion() {
    onAuthChange(usuario => {
        if (usuario) mostrarPanel(usuario);
        else mostrarLogin();
    }, mensaje => {
        mostrarLogin();
        $("login-error").textContent = mensaje;
    });

    // Usuario: igual que en la app, solo minúsculas, números, punto y guion bajo
    const campo = $("login-user");
    campo.addEventListener("input", () => {
        const limpio = campo.value.toLowerCase().replace(/[^a-z0-9_.]/g, "");
        if (limpio !== campo.value) {
            const pos = Math.max(0, (campo.selectionEnd ?? limpio.length) - (campo.value.length - limpio.length));
            campo.value = limpio;
            campo.setSelectionRange(pos, pos);
        }
    });

    document.addEventListener("keydown", e => {
        if (e.key === "Enter" && loginVisible()) entrar();
    });
}

function mostrarPanel(usuario) {
    $("login-screen").style.display = "none";
    $("panel").style.display = "block";
    $("nav-email").textContent = usuario.email;
    estado.esAdmin = usuario.rol === "admin";
    estado.miCiudadId = usuario.ciudadId ?? null;
    $("stats-admin").hidden = !estado.esAdmin;
    if (!mapa) iniciarMapa();
    else setTimeout(() => mapa.invalidateSize(), 50);
    escucharReportes();
    if (estado.esAdmin) cargarEstadisticas();
}

function mostrarLogin() {
    $("login-screen").style.display = "flex";
    $("panel").style.display = "none";
    dejarDeEscuchar();
}

export async function entrar() {
    const usuario = $("login-user").value.trim();
    const clave   = $("login-pass").value;
    const boton   = $("login-btn");
    const error   = $("login-error");
    if (!usuario || !clave) { error.textContent = "Completa todos los campos."; return; }
    boton.disabled = true;
    boton.textContent = "⏳ Verificando...";
    error.textContent = "";
    try {
        await login(usuario, clave);
        // onAuthChange abre el panel si el usuario es moderador o admin
    } catch (e) {
        error.textContent = e.message || "No se pudo iniciar sesión.";
    } finally {
        boton.disabled = false;
        boton.textContent = "🔐 Ingresar al panel";
    }
}

export async function salir() {
    await logout();
}
