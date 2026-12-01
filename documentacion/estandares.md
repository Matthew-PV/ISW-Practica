# Estándares de código y de repositorio — PlanB

> Las normas que cumple cualquier cambio, de una persona o de un agente. La configuración de las herramientas es la fuente: este documento explica lo que la herramienta no comprueba. Relacionados: [arquitectura](arquitectura.md), [API](api.md), [pantallas](frontend.md), [metodología](metodologia.md) y [`AGENTS.md`](../AGENTS.md) (cómo trabaja un agente). Decisión: [Estándar de codificación](decisiones/2026-12-01-estandar-de-codificacion.md).

## Formato y análisis

* Prettier da el formato (`.prettierrc.json`, `.prettierignore`) y ESLint el análisis (`eslint.config.js`). Desde `backend/`: `npm run formato` aplica el formato, `npm run formato:comprobar` lo verifica y `npm run lint` analiza el backend y `frontend/js`.
* Un cambio de formato masivo va en un commit aislado, añadido a `.git-blame-ignore-revs` (`git config blame.ignoreRevsFile .git-blame-ignore-revs`).
* Idioma: los comentarios, los mensajes de error y los commits van en español.

## Capas del backend

Monolito por capas: `rutas → servicios → repositorios → Prisma/MySQL` o `→ externos → servicio externo` (detalle y diagramas en [arquitectura](arquitectura.md)).

* `routes/*Routes.js`: HTTP, sin reglas de negocio ni repositorios. Cada ruta lleva un comentario `// GET /api/... → servicio.función`.
* `middlewares/*Middleware.js`: tareas comunes de las rutas.
* `services/*Service.js`: validaciones y reglas de negocio.
* `repositories/*Repository.js`: única frontera con Prisma y MySQL.
* `externos/`: servicios de fuera (Cloudflare Turnstile, correo, Cloudinary y Nominatim), un módulo por servicio con su nombre (`cloudinary.js`).
* Lo compartido va en `shared/` de su capa. Antes de duplicar, se busca el helper existente (sesión, validaciones, paginación, errores HTTP, `USUARIO_PUBLICO`): su ubicación está en el código.
* Cada archivo empieza con un comentario con su capa, quién lo usa y qué usa.

## Convenciones de la API

Detalle en [api.md](api.md).

* Una experiencia inexistente o no visible responde 404 «Contenido no disponible» a través de `experienciaService.obtenerExperiencia`; todo lo que cuelga de ella pasa por esa función.
* De otro usuario solo se devuelve `{ id, nombreUsuario, foto }`.
* Los errores de concurrencia de Prisma (P2002, P2025) se traducen a 400 o 404, nunca a 500.
* La autorización se comprueba siempre en el backend.

## Frontend

* El comportamiento va en `frontend/js/<área>/x.js` para cada `paginas/<área>/x.html`; lo compartido, en `js/shared/`.
* La CSP de Helmet prohíbe scripts en línea: ni `onclick` ni `<script>` en el HTML.
* El texto que escriben los usuarios se inserta con `textContent`. Con `FormData`, no se fija `Content-Type`.
* Si cambia la interfaz, se comprueba en escritorio (la aplicación es solo de escritorio).

## Datos y base de datos

* Todo cambio de `schema.prisma` que altere la base incluye su migración. `db:migrate` y `db:seed` actúan sobre la base online compartida: solo se ejecutan a propósito.
* Ningún secreto, contraseña, cookie ni `.env` en Git, documentos, pruebas o respuestas. Una variable nueva se añade a `.env.example`.
* `Usuario.ciudad` es texto libre; `Ciudad` es el catálogo de las experiencias.

## Pruebas (TDD)

Por cada comportamiento nuevo o corrección: **rojo** (la prueba falla por el motivo esperado), **verde** (el cambio mínimo que la pasa) y **refactor** (sin cambiar el comportamiento). No se escriben pruebas que pasen de entrada ni se cambian para acomodar código incorrecto. Si TDD no es viable, se dice y se define la verificación alternativa.

* Ubicación en `backend/tests/`: `services/`, `routes/`, `middlewares/`, `repositories/`, `externos/`, `criterios/` (un archivo por historia), `mysql/`, `bdd/` (pasos de Cucumber), `helpers/` y `frontend/`; los E2E, en `backend/e2e/`; los escenarios, en `documentacion/aceptacion/` ([guía](aceptacion/README.md)).
* Primero se ejecutan las pruebas del cambio y después `npm test`. La cobertura mínima está en `package.json` (`coverageThreshold`, `npm run test:cobertura`).
* Los comandos de cada batería están en el [README](../README.md#pruebas).

## Git y registro

* Antes de editar se revisa `git status` y se conservan los cambios ajenos. Un objetivo por commit; los archivos se añaden uno a uno. No se reescribe el historial ni se borran ramas sin autorización.
* Ramas: `CS-XX-descripcion`, una por historia.
* Antes de cada push: `npm test` y `git grep -nE '^(<<<<<<<|=======|>>>>>>>)( |$)'` sin resultados.
* **El commit es el registro.** Título `CS-XX: resultado` (sin `CS-XX` si no hay historia), en español. Cuerpo: qué y por qué, cómo se comprobó y lo pendiente. Si hay una decisión, termina con `Decisión: documentacion/decisiones/AAAA-MM-DD-titulo.md`.
* `.mailmap` unifica las identidades de una misma persona en `git shortlog` y `git blame`.
* **Decisiones:** una elección entre opciones razonables, una convención, un límite o algo de datos, seguridad o autenticación va en un archivo de `documentacion/decisiones/` con su [plantilla](decisiones/plantilla.md) («a propuesta de <agente>» si la idea fue del agente). No se editan las de otros.
* **Documentos de referencia:** quien cambia una ruta, un modelo, un flujo o una pantalla actualiza en el mismo commit su documento (`api.md`, `arquitectura.md`, `flujos.md`, `frontend.md`), o dice en el cuerpo «Documentación: sin cambios porque …». Describen lo que existe, sin porqués, conteos ni estados; los porqués van a `decisiones/` o al commit. Se enlaza lo que ya vive en el código, no se copia.
* **Historias:** objetivos de 3–6 macrotareas de 1–4 h con sus pruebas, nunca uno por capa o paso de TDD ([metodología](metodologia.md)).
