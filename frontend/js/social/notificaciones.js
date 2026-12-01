// Página Notificaciones (/paginas/social/notificaciones.html), CS-77: las solicitudes de amistad
// pendientes que ha recibido la persona de la sesión, con «Aceptar» y «Rechazar». No hay otros tipos
// de notificación ni historial: al responder, la solicitud desaparece. Usa `api` de shared/api.js y
// `crearFilaSolicitud`, `crearHuecoCarga`, `mostrarErrorConReintento`, `mostrarMensaje` y
// `ocultarMensaje` de shared/pantalla.js.
// Al responder emite 'solicitud-respondida' ({ detail: { id, aceptada } }): la campana de la cabecera
// (shared/cabecera.js) descuenta una del contador.

const lista = document.getElementById('lista-notificaciones');
const sinNotificaciones = document.getElementById('sin-notificaciones');
const cajaError = document.getElementById('error-notificaciones');

// El estado vacío se ve cuando no queda ninguna solicitud por responder
function actualizarEstadoVacio() {
  sinNotificaciones.classList.toggle('d-none', lista.children.length !== 0);
}

async function cargarSolicitudes() {
  ocultarMensaje(cajaError);
  sinNotificaciones.classList.add('d-none');
  lista.replaceChildren(crearHuecoCarga());
  try {
    const solicitudes = await api('/amistades/solicitudes');
    lista.replaceChildren(
      ...solicitudes.map((solicitud) =>
        crearFilaSolicitud(solicitud, (aceptar, fila) => responder(solicitud, aceptar, fila)),
      ),
    );
    actualizarEstadoVacio();
  } catch (err) {
    lista.replaceChildren();
    mostrarErrorConReintento(cajaError, err.message, cargarSolicitudes);
  }
}

async function responder(solicitud, aceptar, fila) {
  ocultarMensaje(cajaError);
  const botones = fila.querySelectorAll('button');
  botones.forEach((boton) => {
    boton.disabled = true;
  });
  try {
    await api(`/amistades/${solicitud.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ aceptar }),
    });
  } catch (err) {
    // Ya no se puede responder (se resolvió en otro sitio): se vuelve a pedir la lista
    if (err.status === 400 || err.status === 404) await cargarSolicitudes();
    mostrarMensaje(cajaError, err.message);
    botones.forEach((boton) => {
      boton.disabled = false;
    });
    return;
  }
  fila.remove();
  actualizarEstadoVacio();
  document.dispatchEvent(
    new CustomEvent('solicitud-respondida', { detail: { id: solicitud.id, aceptada: aceptar } }),
  );
}

cargarSolicitudes();
