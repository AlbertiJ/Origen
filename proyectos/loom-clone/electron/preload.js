// Preload: puente seguro entre Electron y la app web.
// Por ahora no exponemos nada (la app funciona 100% con APIs del navegador).
// contextIsolation está activo, así que acá iría cualquier API nativa que
// quisiéramos dar a la web en el futuro (ej: guardar archivos en disco).
window.addEventListener("DOMContentLoaded", () => {
  // placeholder para futuras integraciones nativas
});
