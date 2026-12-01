// Comportamiento de la cabecera común de las pantallas con sesión (header.cabecera). Cada página
// la carga después de shared/api.js y shared/pantalla.js. No exporta nada: al cargarse, engancha
// sus eventos.
// Lo usan todas las pantallas con sesión (Inicio, Explorar, Mis planes, Amigos, perfil, ajustes, búsqueda, usuario y experiencia).

const menuCuenta = document.querySelector('details.menu-cuenta');

// Cierra la sesión en el servidor y vuelve al inicio de sesión. Mientras espera, el botón queda
// desactivado y marcado como ocupado; si falla, se restaura y se muestra un aviso.
async function cerrarSesion(evento) {
  const boton = evento.currentTarget;
  const textoOriginal = boton.textContent;
  boton.disabled = true;
  boton.setAttribute('aria-busy', 'true');
  boton.textContent = 'Cerrando sesión…';
  document.querySelector('.cabecera-aviso')?.remove();
  try {
    await api('/auth/logout', { method: 'POST' });
    window.location.href = '/paginas/acceso/iniciar-sesion.html';
  } catch {
    boton.disabled = false;
    boton.removeAttribute('aria-busy');
    boton.textContent = textoOriginal;
    mostrarAvisoCierre();
  }
}

// Crea (una sola vez) el aviso de error justo después de la cabecera
function mostrarAvisoCierre() {
  if (document.querySelector('.cabecera-aviso')) return;
  const aviso = document.createElement('div');
  aviso.className = 'alert alert-danger cabecera-aviso';
  aviso.setAttribute('role', 'alert');
  aviso.textContent = 'No se ha podido cerrar la sesión. Inténtalo de nuevo.';
  document.querySelector('header.cabecera').after(aviso);
}

for (const boton of document.querySelectorAll('button[data-cerrar-sesion]')) {
  boton.addEventListener('click', cerrarSesion);
}

if (menuCuenta) {
  // Clic fuera del menú: se cierra
  document.addEventListener('click', (e) => {
    if (!menuCuenta.contains(e.target)) menuCuenta.open = false;
  });

  // Escape, esté donde esté el foco: se cierra y el foco vuelve al resumen
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuCuenta.open) {
      menuCuenta.open = false;
      menuCuenta.querySelector('summary').focus();
    }
  });

  // Al elegir una opción también se cierra y el foco vuelve al resumen
  // «Cerrar sesión» no lo cierra, para que se vea la espera
  menuCuenta.querySelector('.menu-cuenta-lista')?.addEventListener('click', (e) => {
    if (e.target.closest('[data-cerrar-sesion]')) return;
    menuCuenta.open = false;
    menuCuenta.querySelector('summary').focus();
  });
}

// Avatar del menú: la foto del usuario en pequeño. Si no tiene o la petición falla, se queda la
// foto por defecto del HTML
const avatar = menuCuenta?.querySelector('img.menu-avatar');
if (avatar) {
  api('/perfil')
    .then((perfil) => {
      if (perfil?.foto) avatar.src = perfil.foto;
    })
    .catch(() => {});
}

// Campana (CS-77): enlace a la página de notificaciones con el número de solicitudes de amistad
// pendientes. Las solicitudes se responden en esa página (o en Amigos), que emiten
// 'solicitud-respondida' con { detail: { id, aceptada } }: cada una descuenta una del contador.
const contadorNotificaciones = document.getElementById('contador-notificaciones');

if (contadorNotificaciones) {
  let pendientes = 0;
  function mostrarPendientes() {
    contadorNotificaciones.textContent = pendientes;
    contadorNotificaciones.classList.toggle('d-none', pendientes === 0);
  }

  document.addEventListener('solicitud-respondida', () => {
    pendientes = Math.max(0, pendientes - 1);
    mostrarPendientes();
  });

  // Si falla la petición el contador se queda oculto: la campana sigue llevando a la página
  api('/amistades/solicitudes')
    .then((solicitudes) => {
      pendientes = solicitudes.length;
      mostrarPendientes();
    })
    .catch(() => {});
}

// El buscador (en la cabecera o, en Explorar, junto a las pestañas) no se envía si no hay texto (aparte de espacios)
document.querySelector('form[role="search"]')?.addEventListener('submit', (e) => {
  const campo = e.currentTarget.elements.q;
  if (campo.value.trim() !== '') return;
  e.preventDefault();
  campo.focus();
});
