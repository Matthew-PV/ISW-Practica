// Piezas comunes de las pantallas. Cada página que las usa carga este archivo después de
// shared/api.js y antes de su propio script.
// Lo usan: js/experiencias/experiencia.js, js/cuenta/perfil.js, js/social/personas.js, js/social/usuario.js, js/cuenta/bienvenida.js, js/social/amigos.js y
//          js/shared/experiencias.js.

// Muestra un texto en una caja de aviso (error, éxito...) que estaba oculta con la clase d-none.
function mostrarMensaje(caja, texto) {
  caja.textContent = texto;
  caja.classList.remove('d-none');
}

// Muestra un error de carga con un botón «Reintentar» que lo oculta y vuelve a lanzar `reintentar`.
function mostrarErrorConReintento(caja, texto, reintentar) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'btn btn-sm btn-outline-danger ms-2';
  boton.textContent = 'Reintentar';
  boton.addEventListener('click', () => {
    ocultarMensaje(caja);
    reintentar();
  });
  caja.replaceChildren(`${texto} `, boton);
  caja.classList.remove('d-none');
}

// Vuelve a ocultar una caja de aviso.
function ocultarMensaje(caja) {
  caja.classList.add('d-none');
}

// Muestra u oculta el texto «Cargando…» (#cargando) de una página mientras llegan sus datos.
function mostrarCargando() {
  document.getElementById('cargando')?.classList.remove('d-none');
}

function ocultarCargando() {
  document.getElementById('cargando')?.classList.add('d-none');
}

// Sin sesión no se puede usar la página: se vuelve al inicio de sesión.
function irAlLogin() {
  const { pathname = '', search } = window.location;
  const vuelta = pathname.startsWith('/paginas/')
    ? `?volver=${encodeURIComponent(pathname + search)}`
    : '';
  window.location.href = '/paginas/acceso/iniciar-sesion.html' + vuelta;
}

// Fallo al cargar los datos de la pantalla: solo sin sesión (401) se va al login. Con cualquier otro
// error la persona se queda donde está, con un aviso y «Reintentar».
function alFallarCarga(err, reintentar) {
  if (err.status === 401) {
    irAlLogin();
    return;
  }
  let caja = document.getElementById('error-carga');
  if (!caja) {
    caja = document.createElement('div');
    caja.id = 'error-carga';
    caja.className = 'alert alert-danger';
    caja.setAttribute('role', 'alert');
    document.querySelector('main').prepend(caja);
  }
  mostrarErrorConReintento(caja, err.message, reintentar);
}

// Convierte `enlace` (un <a>) en el enlace al perfil de `usuario`: el mío lleva a «Mi perfil» y
// el de otra persona, a su página (CS-62). El nombre se pone como texto, nunca como HTML.
// - `miUsuarioId`: el id del usuario de la sesión, si se conoce.
function crearEnlacePerfil(enlace, usuario, miUsuarioId) {
  enlace.textContent = usuario.nombreUsuario;
  enlace.href =
    usuario.id === miUsuarioId
      ? '/paginas/cuenta/perfil.html'
      : `/paginas/social/usuario.html?nombre=${encodeURIComponent(usuario.nombreUsuario)}`;
  return enlace;
}

// Hueco que ocupa el sitio de un elemento mientras llega (el CSS le da el tamaño y el latido).
function crearHuecoCarga() {
  const hueco = document.createElement('div');
  hueco.className = 'hueco-carga';
  hueco.setAttribute('aria-hidden', 'true');
  return hueco;
}

// Acciones de amistad según la relación: los mismos textos, estilos y orden en todas las pantallas
const ACCIONES_AMISTAD = {
  ninguna: [['pedir', 'Añadir amigo', 'btn-primary']],
  enviada: [['cancelar', 'Cancelar solicitud', 'btn-outline-secondary']],
  recibida: [
    ['aceptar', 'Aceptar', 'btn-primary'],
    ['rechazar', 'Rechazar', 'btn-outline-secondary'],
  ],
  amigos: [['eliminar', 'Eliminar amigo', 'btn-outline-danger']],
};

// Botones de la relación `amistad`; al pulsar uno se llama a `alPulsar(accion, boton)`.
function crearBotonesAmistad(amistad, alPulsar) {
  return ACCIONES_AMISTAD[amistad].map(([accion, texto, clase]) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = `btn btn-sm ${clase}`;
    boton.textContent = texto;
    boton.addEventListener('click', () => alPulsar(accion, boton));
    return boton;
  });
}

// Los botones que aparecen donde se acaba de pulsar tardan un instante en admitir clics, para que un
// doble clic no haga y deshaga (enviar y cancelar una solicitud)
function desactivarUnInstante(botones) {
  botones.forEach((boton) => {
    boton.disabled = true;
  });
  setTimeout(
    () =>
      botones.forEach((boton) => {
        boton.disabled = false;
      }),
    600,
  );
}

// Rótulo en singular o plural junto al número de un contador (#id)
function rotularContador(id, cuantos, uno, varios) {
  document.getElementById(id).nextElementSibling.textContent = cuantos === 1 ? uno : varios;
}

// Etiqueta de cada visibilidad (clases definidas en componentes.css)
const ETIQUETAS_VISIBILIDAD = {
  PUBLICA: { clase: 'etiqueta-publica', texto: 'Pública' },
  AMIGOS: { clase: 'etiqueta-amigos', texto: 'Amigos' },
  PRIVADA: { clase: 'etiqueta-privada', texto: 'Privada' },
};

// CS-53: duración y tarifa de un plan, como se enseñan en tarjetas y detalle. La tarifa puede llegar
// como texto decimal desde Prisma
const formatearDuracion = (minutos) => `${minutos} min`;
const formatearTarifa = (tarifa) =>
  Number(tarifa).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });

// Listado con «Cargar más» por cursor (ver backend/src/services/shared/paginacion.js):
// - `lista`: el elemento donde se añaden las filas; `vacio`: el aviso de lista vacía (opcional);
//   `botonMas`: el botón «Cargar más».
// - `pedir(cursor)`: pide una página (cursor null = la primera) y devuelve { elementos, siguiente }.
// - `crear(elemento)`: crea la fila de un elemento.
// - `alFallar(err, reintentar)`: qué hacer si falla una petición; `reintentar` la vuelve a pedir.
// - `alPintar(siguiente)` (opcional): se llama tras añadir una página.
// - `despues` (opcional): elemento fijo de la lista (la tarjeta «+») tras el que se ponen los huecos
//   de carga, para que no lo desplacen.
// Cada fila guarda el id de su elemento en data-id-elemento, para no repetir ninguna aunque la
// lista cambie entre dos páginas. Devuelve { cargar, reiniciar }: `cargar` pide la página
// siguiente y `reiniciar` vacía la lista y vuelve a pedir la primera.
function listaConCargarMas({ lista, vacio, botonMas, pedir, crear, alFallar, alPintar, despues }) {
  let siguiente = null;
  // Se cuenta cada reinicio: la respuesta de una petición anterior a él se descarta
  let generacion = 0;

  async function cargar() {
    const miGeneracion = generacion;
    // En la primera página se ponen huecos; el aviso de vacío espera a la respuesta
    const huecos = lista.querySelector('[data-id-elemento]') ? [] : [1, 2, 3].map(crearHuecoCarga);
    if (huecos.length) {
      vacio?.classList.add('d-none');
      if (despues) despues.after(...huecos);
      else lista.prepend(...huecos);
    }
    const quitarHuecos = () => huecos.forEach((hueco) => hueco.remove());
    try {
      const pagina = await pedir(siguiente);
      if (miGeneracion !== generacion) return;
      quitarHuecos();
      for (const elemento of pagina.elementos) {
        if (!lista.querySelector(`[data-id-elemento="${elemento.id}"]`)) {
          const fila = crear(elemento);
          fila.dataset.idElemento = elemento.id;
          lista.append(fila);
        }
      }
      siguiente = pagina.siguiente;
      // Solo cuentan los elementos de la lista: la bienvenida lleva además la tarjeta «+» dentro de la rejilla
      vacio?.classList.toggle('d-none', lista.querySelector('[data-id-elemento]') !== null);
      botonMas.classList.toggle('d-none', siguiente === null);
      alPintar?.(siguiente);
    } catch (err) {
      quitarHuecos();
      if (miGeneracion === generacion) alFallar(err, cargar);
    }
  }

  function reiniciar() {
    generacion++;
    siguiente = null;
    lista.replaceChildren();
    // Ni «Cargar más» ni el aviso de vacío valen hasta que llegue la primera página
    botonMas.classList.add('d-none');
    vacio?.classList.add('d-none');
    return cargar();
  }

  // El botón se desactiva mientras llega la página para no pedirla dos veces
  botonMas.addEventListener('click', async () => {
    const texto = botonMas.textContent;
    botonMas.disabled = true;
    botonMas.textContent = 'Cargando…';
    await cargar();
    botonMas.textContent = texto;
    botonMas.disabled = false;
  });

  return { cargar, reiniciar };
}

// Fila de una persona (foto y nombre) que enlaza a su perfil. El nombre se incorpora como texto para que
// nunca se interprete como HTML aportado por otra persona. La usan Mi perfil y Amigos.
function crearFilaPersona(persona) {
  const fila = crearEnlacePerfil(document.createElement('a'), persona);
  fila.className =
    'list-group-item list-group-item-action d-flex align-items-center gap-3 fila-persona';
  fila.dataset.usuarioId = persona.id;

  const foto = document.createElement('img');
  foto.src = persona.foto;
  foto.alt = '';
  foto.width = 48;
  foto.height = 48;
  foto.className = 'rounded-circle';

  const nombre = document.createElement('span');
  nombre.textContent = persona.nombreUsuario;

  fila.replaceChildren(foto, nombre);
  return fila;
}

// Fila de una solicitud de amistad recibida (foto, nombre que enlaza al perfil, «Aceptar» y «Rechazar»).
// `alResponder(aceptar, fila)` se llama al pulsar un botón. La usan Amigos y Notificaciones; el nombre
// se incorpora como texto para que nunca se interprete como HTML aportado por otra persona.
function crearFilaSolicitud(solicitud, alResponder) {
  const fila = document.createElement('div');
  fila.className =
    'list-group-item d-flex justify-content-between align-items-center gap-3 fila-solicitud';
  fila.dataset.solicitudId = solicitud.id;

  const persona = crearEnlacePerfil(document.createElement('a'), solicitud.solicitante);
  persona.className = 'd-flex align-items-center gap-3 fila-solicitud-persona';
  const foto = document.createElement('img');
  foto.src = solicitud.solicitante.foto;
  foto.alt = '';
  foto.width = 40;
  foto.height = 40;
  foto.className = 'rounded-circle';
  const nombre = document.createElement('span');
  nombre.textContent = solicitud.solicitante.nombreUsuario;
  persona.replaceChildren(foto, nombre);

  const acciones = document.createElement('div');
  acciones.className = 'd-flex gap-2';
  acciones.append(
    ...crearBotonesAmistad('recibida', (accion) => alResponder(accion === 'aceptar', fila)),
  );

  fila.append(persona, acciones);
  return fila;
}

// Categorías de las tarjetas de experiencia: palabras clave para reconocerlas en `tipo` (texto libre)
// y trazo del icono (24x24, de línea). El color de cada una está en componentes.css (.bloque-categoria).
const CATEGORIAS = {
  gastronomia: {
    palabras: /tapa|comer|comid|restaur|bar\b|cafe|café|cena|brunch|gastro|vino|cocina/i,
    trazo:
      '<path d="M5 3v8a3 3 0 0 0 3 3v7M8 3v6M11 3v8a3 3 0 0 1-3 3M17 21V3c-2.5 1.5-3.5 5-3.5 8H17"/>',
  },
  cultura: {
    palabras: /museo|arte|arquitect|histori|teatro|cine|exposici|monument|cultur/i,
    trazo: '<path d="M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M3 10l9-6 9 6"/>',
  },
  naturaleza: {
    palabras: /sendero|senderis|naturaleza|parque|playa|monte|ruta verde|jard[ií]n|campo/i,
    trazo: '<path d="M12 21v-6M12 15c-4 0-6-3-6-6 0-3 2-5 6-7 4 2 6 4 6 7 0 3-2 6-6 6Z"/>',
  },
  noche: {
    palabras: /copas|noche|m[uú]sica|concierto|fiesta|disco|club|karaoke/i,
    trazo: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  },
  deporte: {
    palabras:
      /deport|f[uú]tbol|baloncesto|correr|running|bici|nataci|padel|p[aá]del|tenis|gimnasio/i,
    trazo:
      '<circle cx="12" cy="12" r="9"/><path d="M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18M3 12h18"/>',
  },
  rincones: {
    palabras: /^$/,
    trazo:
      '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
  },
};

// Bloque de color con el icono de la categoría de `tipo` (puede ser null): va arriba de la tarjeta.
// El SVG es fijo, nada de lo que escribe el usuario entra en él.
function crearBloqueCategoria(tipo) {
  const categoria =
    Object.keys(CATEGORIAS).find((nombre) => CATEGORIAS[nombre].palabras.test(tipo ?? '')) ??
    'rincones';
  const bloque = document.createElement('div');
  bloque.className = 'bloque-categoria';
  bloque.dataset.categoria = categoria;
  bloque.innerHTML =
    '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CATEGORIAS[categoria].trazo}</svg>`;
  return bloque;
}

// Funciones que usan los scripts de las páginas, que se cargan después de este. En el navegador
// ya serían globales; se dejan en window de forma explícita para que también lo sean cuando las
// pruebas cargan el archivo como módulo (para medir su cobertura).
Object.assign(window, {
  mostrarMensaje,
  mostrarErrorConReintento,
  ocultarMensaje,
  mostrarCargando,
  ocultarCargando,
  irAlLogin,
  alFallarCarga,
  crearBotonesAmistad,
  crearHuecoCarga,
  crearEnlacePerfil,
  desactivarUnInstante,
  rotularContador,
  ETIQUETAS_VISIBILIDAD,
  formatearDuracion,
  formatearTarifa,
  crearFilaPersona,
  crearFilaSolicitud,
  listaConCargarMas,
  crearBloqueCategoria,
});
