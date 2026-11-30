// Página del perfil de otro usuario (/paginas/social/usuario.html): muestra su foto, nombre, ciudad, el número de
// amigos y seguidores, el botón de amistad que corresponde a la relación con él y el de seguir.
// Se abre con /paginas/social/usuario.html?nombre=ana. Si el usuario no existe lo indica, y si es el propio usuario
// va a /paginas/cuenta/perfil.html. Debajo, sus experiencias que puedo ver (CS-44). Usa `api` de shared/api.js y
// `mostrarExperienciasDe` y `recargarExperiencias` de shared/experiencias.js, y `mostrarMensaje`,
// `ocultarMensaje`, `ocultarCargando` y `alFallarCarga` de shared/pantalla.js.

const nombre = new URLSearchParams(window.location.search).get('nombre');
const botonesAmistad = document.getElementById('botones-amistad');
const botonSeguir = document.getElementById('boton-seguir');
const cajaError = document.getElementById('error-usuario');
const dialogoEliminar = document.getElementById('dialogo-eliminar-amigo');
let eliminarConfirmado = null;

// Crea un botón con su texto y lo añade a la zona indicada
function crearBoton(zona, texto, clase, alPulsar) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = `btn ${clase}`;
  boton.textContent = texto;
  boton.addEventListener('click', alPulsar);
  zona.append(boton);
  return boton;
}

// Hace una petición de amistad o de seguimiento y, si sale bien, vuelve a pedir el perfil para actualizar
// los botones y los contadores sin recargar la página. Si falla, se muestra el mensaje del backend. Hasta que
// acaba no se admite otra.
let actuando = false;
async function actuar(ruta, opciones) {
  if (actuando) return;
  actuando = true;
  const botones = [
    ...botonesAmistad.querySelectorAll('button'),
    ...botonSeguir.querySelectorAll('button'),
  ];
  botones.forEach((boton) => {
    boton.disabled = true;
  });
  ocultarMensaje(cajaError);
  try {
    await api(ruta, opciones);
    await cargarPerfil();
    // Una amistad aceptada o eliminada cambia qué experiencias suyas se pueden ver (CS-44)
    if (ruta.startsWith('/amistades')) {
      await recargarExperiencias();
    }
    desactivarUnInstante([
      ...botonesAmistad.querySelectorAll('button'),
      ...botonSeguir.querySelectorAll('button'),
    ]);
  } catch (err) {
    mostrarMensaje(cajaError, err.message);
    // La relación puede haber cambiado (por ejemplo, ya estaba enviada): se vuelve a pedir
    await cargarPerfil();
  } finally {
    actuando = false;
    botones.forEach((boton) => {
      boton.disabled = false;
    });
  }
}

// Muestra el botón (o botones) de amistad que corresponden a la relación con este usuario
function mostrarBotonesAmistad(perfil) {
  botonesAmistad.replaceChildren();
  const { amistad, amistadId } = perfil.relacion;
  const ruta = `/amistades/${amistadId}`;
  const responder = (aceptar) =>
    actuar(ruta, { method: 'PATCH', body: JSON.stringify({ aceptar }) });

  const acciones = {
    pedir: () =>
      actuar('/amistades', { method: 'POST', body: JSON.stringify({ destinatarioId: perfil.id }) }),
    cancelar: () => actuar(ruta, { method: 'DELETE' }),
    aceptar: () => responder(true),
    rechazar: () => responder(false),
    eliminar: () => {
      document.getElementById('texto-eliminar-amigo').textContent =
        `${perfil.nombreUsuario} dejará de ser tu amigo. Podréis volver a enviaros una solicitud.`;
      eliminarConfirmado = () => actuar(ruta, { method: 'DELETE' });
      dialogoEliminar.showModal();
    },
  };
  botonesAmistad.append(...crearBotonesAmistad(amistad, (accion) => acciones[accion]()));
}

document
  .getElementById('cancelar-eliminar-amigo')
  .addEventListener('click', () => dialogoEliminar.close());
document.getElementById('confirmar-eliminar-amigo').addEventListener('click', () => {
  dialogoEliminar.close();
  eliminarConfirmado();
});

// Muestra «Seguir» o «Dejar de seguir» según si ya sigo a este usuario
function mostrarBotonSeguir(perfil) {
  botonSeguir.replaceChildren();
  const { texto, clase, ruta, opciones } = perfil.relacion.siguiendo
    ? {
        texto: 'Dejar de seguir',
        clase: 'btn-outline-secondary',
        ruta: `/seguimientos/${perfil.id}`,
        opciones: { method: 'DELETE' },
      }
    : {
        texto: 'Seguir',
        clase: 'btn-outline-primary',
        ruta: '/seguimientos',
        opciones: { method: 'POST', body: JSON.stringify({ seguidoId: perfil.id }) },
      };
  crearBoton(botonSeguir, texto, clase, () => actuar(ruta, opciones));
}

// Pone en la página los datos del perfil público que devuelve el backend
function mostrarPerfil(perfil) {
  // Si el perfil es el mío, la pantalla de otro usuario no tiene sentido: se va a «Mi perfil»
  if (perfil.esPropio) {
    window.location.href = '/paginas/cuenta/perfil.html';
    return;
  }
  document.getElementById('nombre-usuario').textContent = perfil.nombreUsuario;
  document.getElementById('ciudad').textContent = perfil.ciudad ?? '';
  document.getElementById('foto-usuario').src = perfil.foto;
  document.getElementById('amigos').textContent = perfil.amigos;
  document.getElementById('seguidores').textContent = perfil.seguidores;
  rotularContador('amigos', perfil.amigos, 'amigo', 'amigos');
  rotularContador('seguidores', perfil.seguidores, 'seguidor', 'seguidores');
  document.title = `PlanB · ${perfil.nombreUsuario}`;
  mostrarBotonesAmistad(perfil);
  mostrarBotonSeguir(perfil);
  // Hasta que llega el perfil la página no enseña datos de relleno (0 amigos, foto vacía...)
  document.getElementById('perfil-usuario').classList.remove('d-none');
}

// Pide el perfil del usuario indicado en la dirección (?nombre=...). Devuelve true si se ha
// mostrado (existe y no es el propio).
async function cargarPerfil(reintentar = cargarPerfil) {
  try {
    const perfil = await api(`/usuarios/${encodeURIComponent(nombre)}`);
    mostrarPerfil(perfil);
    return !perfil.esPropio;
  } catch (err) {
    if (err.status === 404) {
      document.getElementById('perfil-usuario').classList.add('d-none');
      document.getElementById('no-encontrado').classList.remove('d-none');
    } else {
      alFallarCarga(err, () => reintentar());
    }
    return false;
  } finally {
    ocultarCargando();
  }
}

// La campana respondió una solicitud estando aquí: cambian la relación, los contadores y quizá lo visible
document.addEventListener('solicitud-respondida', (e) => {
  cargarPerfil();
  if (e.detail.aceptada) recargarExperiencias();
});

// Al abrir la página: el perfil y sus experiencias. Las acciones de amistad y
// seguimiento vuelven a pedir solo el perfil.
function abrirPerfil() {
  // A la vez; si el perfil no se muestra, su bloque (y el listado dentro) queda oculto
  cargarPerfil(abrirPerfil);
  mostrarExperienciasDe(nombre);
}
abrirPerfil();
