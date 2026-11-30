// Valoraciones de una experiencia: resumen (CS-14), estrellas, mi valoración (CS-01), listas de
// comentarios y de amigos y seguidores (CS-48) y el diálogo de reporte (CS-04).
// Lo usa js/experiencias/experiencia.js, que lo carga antes y llama a iniciarValoraciones() una vez.
// Usa `api` de shared/api.js y, de shared/pantalla.js, `listaConCargarMas`, `mostrarMensaje`,
// `ocultarMensaje`, `mostrarErrorConReintento` y `crearEnlacePerfil`.

// - `experienciaId`: el plan cuyas valoraciones se muestran.
// - `obtenerUsuarioId`: devuelve el id del usuario con sesión, que se conoce cuando llega /auth/yo.
// - `alFallarAcceso(error)`: lo llama ante un error de la API; devuelve true si ya lo ha tratado
//   (plan no disponible o sesión caducada).
// Devuelve lo que la página lanza: `cargarResumen`, `cargarMiValoracion` y `cargarListas`.
function iniciarValoraciones({ experienciaId, obtenerUsuarioId, alFallarAcceso }) {
  const listaComentarios = document.getElementById('lista-comentarios');
  const listaAmigos = document.getElementById('lista-valoraciones-amigos');
  const cajaResumen = document.getElementById('resumen-valoraciones');
  const cajaMiValoracion = document.getElementById('mi-valoracion');

  // Tarjeta de una valoración.
  function crearTarjetaValoracion(valoracion) {
    const tarjeta = document.createElement('div');
    tarjeta.className = 'card shadow-sm';
    tarjeta.dataset.valoracionId = valoracion.id;

    const cuerpo = document.createElement('div');
    cuerpo.className = 'card-body';

    const cabecera = document.createElement('div');
    cabecera.className = 'd-flex justify-content-between mb-2';

    const autorEnlace = crearEnlacePerfil(
      document.createElement('a'),
      valoracion.usuario,
      obtenerUsuarioId(),
    );
    autorEnlace.className = 'text-decoration-none fw-bold';

    const puntuacion = crearEstrellas(valoracion.puntuacion);
    cabecera.append(autorEnlace, puntuacion);
    cuerpo.appendChild(cabecera);

    if (valoracion.comentario) {
      const texto = document.createElement('p');
      texto.className = 'card-text mb-2 text-break';
      texto.textContent = valoracion.comentario;
      cuerpo.appendChild(texto);
    }

    const fechaElemento = document.createElement('small');
    fechaElemento.className = 'text-muted d-block mb-2';
    fechaElemento.textContent = new Date(valoracion.creadaEn).toLocaleDateString('es-ES');

    cuerpo.appendChild(fechaElemento);
    tarjeta.appendChild(cuerpo);

    return { tarjeta, cuerpo };
  }

  function avisarFalloDeCarga(lista, texto, reintentar) {
    const alertaError = document.createElement('div');
    alertaError.className = 'alert alert-danger mt-3';
    mostrarErrorConReintento(alertaError, texto, () => {
      alertaError.remove();
      reintentar();
    });
    lista.appendChild(alertaError);
  }

  async function pedirValoraciones(ruta, cursor) {
    const despuesDe = cursor === null ? '' : `?despuesDe=${cursor}`;
    const { valoraciones, siguiente } = await api(
      `/experiencias/${experienciaId}${ruta}${despuesDe}`,
    );
    return { elementos: valoraciones, siguiente };
  }

  // CS-02: botón Útil. Persistencia pendiente.
  function pintarUtil(boton, cantidad) {
    const contador = document.createElement('span');
    contador.className = 'badge text-bg-light ms-1';
    contador.textContent = cantidad;
    boton.replaceChildren('Útil ', contador);
  }

  function crearElementoComentario(valoracion) {
    const { tarjeta, cuerpo } = crearTarjetaValoracion(valoracion);

    const acciones = document.createElement('div');
    acciones.className = 'mt-2';

    const esMio = valoracion.usuario?.id === obtenerUsuarioId();

    const btnUtil = document.createElement('button');
    btnUtil.type = 'button';
    btnUtil.className = 'btn btn-sm btn-outline-success';

    pintarUtil(btnUtil, valoracion.utiles || 0);

    // CS-02: el voto aún no se guarda, así que no se deja marcar
    btnUtil.disabled = true;
    btnUtil.title = esMio ? 'No puedes votar tu propio comentario' : 'Todavía no está disponible';
    if (valoracion.leDiUtil) btnUtil.classList.replace('btn-outline-success', 'btn-success');
    // Un botón desactivado no enseña su title: el motivo se escribe al lado
    const motivoUtil = document.createElement('span');
    motivoUtil.className = 'small text-secondary ms-2';
    motivoUtil.textContent = btnUtil.title;

    // CS-04: botón Reportar. Persistencia pendiente.
    const btnReportar = document.createElement('button');
    btnReportar.type = 'button';
    btnReportar.className = 'btn btn-sm btn-outline-danger ms-2';
    btnReportar.textContent = 'Reportar';
    btnReportar.disabled = esMio;

    btnReportar.addEventListener('click', () => abrirReporte());

    acciones.append(btnUtil, btnReportar, motivoUtil);
    cuerpo.appendChild(acciones);

    return tarjeta;
  }

  // Lista general de comentarios.
  const listadoComentarios = listaConCargarMas({
    lista: listaComentarios,
    vacio: document.getElementById('sin-comentarios'),
    botonMas: document.getElementById('btn-cargar-mas'),
    pedir: (cursor) => pedirValoraciones('/valoraciones', cursor),
    crear: crearElementoComentario,
    alFallar: (error, reintentar) => {
      if (!alFallarAcceso(error)) {
        avisarFalloDeCarga(
          listaComentarios,
          'Problema de conexión al cargar los comentarios. Inténtalo de nuevo.',
          reintentar,
        );
      }
    },
  });

  // CS-48: valoraciones de amigos y seguidores.
  const listadoAmigos = listaConCargarMas({
    lista: listaAmigos,
    vacio: document.getElementById('sin-valoraciones-amigos'),
    botonMas: document.getElementById('btn-mas-amigos'),
    pedir: (cursor) => pedirValoraciones('/valoraciones/amigos', cursor),
    crear: (valoracion) => crearTarjetaValoracion(valoracion).tarjeta,
    alFallar: (error, reintentar) => {
      if (!alFallarAcceso(error)) {
        avisarFalloDeCarga(
          listaAmigos,
          'Problema de conexión al cargar las valoraciones de tus amigos. Inténtalo de nuevo.',
          reintentar,
        );
      }
    },
  });
  // CS-14: resumen de valoraciones.
  const formatearNota = (nota) => nota.toLocaleString('es-ES');
  const enPlural = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;

  function pintarResumen({ media, total, distribucion, comentarios }) {
    cajaResumen.querySelector('.hueco-carga')?.remove();
    const hayValoraciones = total > 0;

    document.getElementById('resumen-vacio').hidden = hayValoraciones;
    document.getElementById('resumen-cifras').hidden = !hayValoraciones;

    document.getElementById('resumen-media').textContent = hayValoraciones
      ? formatearNota(media)
      : '';

    document
      .getElementById('resumen-estrellas')
      .replaceChildren(...(hayValoraciones ? [crearEstrellas(media, formatearNota(media))] : []));

    document.getElementById('resumen-total').textContent = enPlural(
      total,
      'valoración',
      'valoraciones',
    );

    document.getElementById('resumen-comentarios').textContent = enPlural(
      comentarios,
      'comentario',
      'comentarios',
    );

    const filas = [];

    for (let estrellas = MAX_PUNTUACION; estrellas >= 1; estrellas--) {
      const cantidad = distribucion[estrellas] ?? 0;

      const fila = document.createElement('li');
      fila.dataset.estrellas = estrellas;

      const etiqueta = document.createElement('span');
      etiqueta.textContent = enPlural(estrellas, 'estrella', 'estrellas');

      const barra = document.createElement('span');
      barra.className = 'resumen-barra';
      barra.setAttribute('aria-hidden', 'true');

      const relleno = document.createElement('span');
      relleno.style.width = `${hayValoraciones ? (cantidad / total) * 100 : 0}%`;

      barra.append(relleno);

      const numero = document.createElement('span');
      numero.textContent = cantidad;

      fila.append(etiqueta, barra, numero);
      filas.push(fila);
    }

    document.getElementById('resumen-distribucion').replaceChildren(...filas);

    cajaResumen.hidden = false;
  }

  async function cargarResumen() {
    try {
      pintarResumen(await api(`/experiencias/${experienciaId}/resumen`));
    } catch (error) {
      cajaResumen.hidden = true;
      alFallarAcceso(error);
    }
  }

  // Mi valoración.
  function pintarMiValoracion(valoracion) {
    const contenido = [crearEstrellas(valoracion.puntuacion)];

    if (valoracion.comentario) {
      const texto = document.createElement('p');
      texto.className = 'mb-0 mt-2 text-break';
      texto.textContent = valoracion.comentario;
      contenido.push(texto);
    }

    document.getElementById('mi-valoracion-contenido').replaceChildren(...contenido);

    cajaMiValoracion.hidden = false;
  }

  // Estrellas.
  const MAX_PUNTUACION = 5;

  function crearEstrella(encendida) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');

    svg.setAttribute('viewBox', '-11 -11 22 22');
    svg.setAttribute('class', encendida ? 'estrella on' : 'estrella');
    svg.setAttribute('aria-hidden', 'true');

    const forma = document.createElementNS(ns, 'path');
    forma.setAttribute('d', 'M0-10L2.9-3.1 10-2.5 4.6 2 6.2 9 0 5.3-6.2 9-4.6 2-10-2.5-2.9-3.1Z');

    svg.append(forma);
    return svg;
  }

  function crearEstrellas(puntuacion, texto = puntuacion) {
    const contenedor = document.createElement('span');
    contenedor.className = 'estrellas';
    contenedor.setAttribute('role', 'img');
    contenedor.setAttribute('aria-label', `${texto} de ${MAX_PUNTUACION}`);

    for (let i = 1; i <= MAX_PUNTUACION; i++) {
      contenedor.append(crearEstrella(i <= Math.round(puntuacion)));
    }

    return contenedor;
  }

  // CS-01: formulario para crear o actualizar valoraciones.
  const formValoracion = document.getElementById('form-valoracion');
  const inputPuntuacion = document.getElementById('val-puntuacion');
  const inputComentario = document.getElementById('val-comentario');
  const contadorCaracteres = document.getElementById('contador-caracteres');
  const errorValoracion = document.getElementById('error-valoracion');
  const btnGuardarValoracion = document.getElementById('btn-guardar-valoracion');

  const MAX_COMENTARIO = 1000;

  const grupoEstrellas = formValoracion.querySelector('[role="radiogroup"]');
  const botonesEstrella = [];

  for (let n = 1; n <= MAX_PUNTUACION; n++) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'estrella-boton';
    boton.setAttribute('role', 'radio');
    boton.setAttribute('aria-label', n === 1 ? '1 estrella' : `${n} estrellas`);
    boton.append(crearEstrella(false));

    boton.addEventListener('click', () => elegirPuntuacion(n));

    boton.addEventListener('keydown', (e) => {
      const paso = {
        ArrowRight: 1,
        ArrowDown: 1,
        ArrowLeft: -1,
        ArrowUp: -1,
      }[e.key];

      if (!paso) return;

      e.preventDefault();

      const destino = (n - 1 + paso + MAX_PUNTUACION) % MAX_PUNTUACION;

      elegirPuntuacion(destino + 1);
      botonesEstrella[destino].focus();
    });

    botonesEstrella.push(boton);
  }

  grupoEstrellas.append(...botonesEstrella);

  function elegirPuntuacion(valor) {
    inputPuntuacion.value = valor;

    botonesEstrella.forEach((boton, i) => {
      boton.classList.toggle('on', i < valor);
      boton.setAttribute('aria-checked', String(i + 1 === valor));

      boton.tabIndex = i + 1 === (valor || 1) ? 0 : -1;
    });
  }

  elegirPuntuacion(0);

  function actualizarContador() {
    const actual = inputComentario.value.length;

    contadorCaracteres.textContent = `${actual} / ${MAX_COMENTARIO}`;

    const cercaDelLimite = actual >= MAX_COMENTARIO - 20;

    contadorCaracteres.classList.toggle('text-muted', !cercaDelLimite);
    contadorCaracteres.classList.toggle('text-danger', cercaDelLimite);
    contadorCaracteres.classList.toggle('fw-bold', cercaDelLimite);
  }

  inputComentario.addEventListener('input', actualizarContador);

  // Hasta saber si ya hay valoración, el formulario no se puede usar: publicar la reemplazaría
  function bloquearValoracion(bloquear) {
    for (const control of formValoracion.querySelectorAll('button, textarea, input')) {
      control.disabled = bloquear;
    }
  }

  async function cargarMiValoracion() {
    bloquearValoracion(true);
    ocultarMensaje(errorValoracion);
    try {
      const miValoracion = await api(`/experiencias/${experienciaId}/valoracion`);

      if (miValoracion) {
        elegirPuntuacion(miValoracion.puntuacion);
        inputComentario.value = miValoracion.comentario ?? '';

        actualizarContador();

        btnGuardarValoracion.textContent = 'Actualizar valoración';

        pintarMiValoracion(miValoracion);
      }
      bloquearValoracion(false);
    } catch (error) {
      if (!alFallarAcceso(error)) {
        mostrarErrorConReintento(
          errorValoracion,
          'No se ha podido comprobar si ya la habías valorado.',
          cargarMiValoracion,
        );
      }
    }
  }

  formValoracion.addEventListener('submit', async (e) => {
    e.preventDefault();

    const valor = Number(inputPuntuacion.value);

    if (
      inputPuntuacion.value === '' ||
      !Number.isInteger(valor) ||
      valor < 1 ||
      valor > MAX_PUNTUACION
    ) {
      mostrarMensaje(errorValoracion, 'Elige una puntuación de 1 a 5 estrellas.');
      return;
    }

    ocultarMensaje(errorValoracion);

    const exito = document.getElementById('exito-valoracion');
    exito.textContent = '';
    const textoGuardar = btnGuardarValoracion.textContent;
    btnGuardarValoracion.disabled = true;
    btnGuardarValoracion.setAttribute('aria-busy', 'true');
    btnGuardarValoracion.textContent = 'Guardando…';

    const datos = {
      puntuacion: Number(inputPuntuacion.value),
    };

    if (inputComentario.value.trim() !== '') {
      datos.comentario = inputComentario.value.trim();
    }

    try {
      const guardada = await api(`/experiencias/${experienciaId}/valoracion`, {
        method: 'PUT',
        body: JSON.stringify(datos),
      });

      pintarMiValoracion(guardada);
      exito.textContent = 'Valoración guardada.';
      btnGuardarValoracion.textContent = 'Actualizar valoración';

      await Promise.all([cargarResumen(), listadoComentarios.reiniciar()]);
    } catch (error) {
      btnGuardarValoracion.textContent = textoGuardar;

      if (!alFallarAcceso(error)) {
        mostrarMensaje(errorValoracion, error.message || 'Error al guardar la valoración');
      }
    } finally {
      btnGuardarValoracion.disabled = false;
      btnGuardarValoracion.removeAttribute('aria-busy');
    }
  });

  // CS-77: borrar mi valoración, tras confirmarlo. El formulario vuelve a quedar para valorar de nuevo.
  const dialogoBorrar = document.getElementById('dialogo-borrar-valoracion');
  const errorBorrar = document.getElementById('error-borrar-valoracion');

  document.getElementById('boton-borrar-valoracion').addEventListener('click', () => {
    ocultarMensaje(errorBorrar);
    dialogoBorrar.showModal();
  });
  document
    .getElementById('cancelar-borrar-valoracion')
    .addEventListener('click', () => dialogoBorrar.close());
  document.getElementById('confirmar-borrar-valoracion').addEventListener('click', async () => {
    try {
      await api(`/experiencias/${experienciaId}/valoracion`, { method: 'DELETE' });
    } catch (error) {
      // Un 404 aquí es «no habías valorado», no «plan no disponible»: solo la sesión caducada es de la página
      if (error.status === 401 && alFallarAcceso(error)) return;
      mostrarMensaje(errorBorrar, error.message);
      return;
    }
    dialogoBorrar.close();
    cajaMiValoracion.hidden = true;
    document.getElementById('mi-valoracion-contenido').replaceChildren();
    elegirPuntuacion(0);
    inputComentario.value = '';
    actualizarContador();
    btnGuardarValoracion.textContent = 'Publicar valoración';
    document.getElementById('exito-valoracion').textContent = '';
    await Promise.all([cargarResumen(), listadoComentarios.reiniciar()]);
  });

  // CS-04: diálogo de reporte (simulado).
  const dialogoReporte = document.getElementById('dialogo-reporte');
  const formReporte = document.getElementById('form-reporte');
  const mensajeReporte = document.getElementById('mensaje-reporte');

  function abrirReporte() {
    formReporte.reset();
    mensajeReporte.className = 'alert d-none small';
    dialogoReporte.showModal();
  }

  for (const boton of dialogoReporte.querySelectorAll('[data-cerrar-reporte]')) {
    boton.addEventListener('click', () => dialogoReporte.close());
  }

  // CS-04: todavía no hay ruta para reportar, y se dice tal cual
  formReporte.addEventListener('submit', (e) => {
    e.preventDefault();
    mensajeReporte.className = 'alert alert-warning small';
    mensajeReporte.textContent =
      'Los reportes todavía no se pueden enviar: no se ha guardado nada.';
  });

  return {
    cargarResumen,
    cargarMiValoracion,
    cargarListas: () => Promise.all([listadoAmigos.cargar(), listadoComentarios.cargar()]),
  };
}

window.iniciarValoraciones = iniciarValoraciones;
