# Arquitectura — PlanB

> Arquitectura y diseño técnico del proyecto: las reglas estables. Parte de la [propuesta inicial](anexo/propuesta-inicial.md).
> Documentos relacionados: [referencia de la API](api.md), [flujos y estados](flujos.md), [pantallas](frontend.md) y [glosario](anexo/glosario.md).

Los diagramas están escritos en [Mermaid](anexo/glosario.md#mermaid): GitHub los dibuja directamente y, en Visual Studio Code, se ven con la extensión «Markdown Preview Mermaid Support» (anexo).



### 1. Alcance técnico

PlanB es una **aplicación web** para el navegador de escritorio.

Funcionalidades implementadas, con su historia de usuario:

| Historia | Qué permite |
|---|---|
| CS-59 · Crear una cuenta | Registro con CAPTCHA, inicio y cierre de sesión |
| CS-64 · Contraseña segura | Requisitos de la contraseña, cambiarla desde el perfil y recuperarla por email |
| CS-47 · Crear mi perfil | Ver y editar el perfil propio, con su foto |
| CS-49 · Creación de experiencias | Crear experiencias con su ciudad del catálogo |
| CS-57 · Edición de experiencia | Editar las experiencias propias |
| CS-22 · Visibilidad experiencias | Privada, de amigos o pública, con su descripción en el formulario |
| CS-30 · Control de acceso | Solo se ve una experiencia si su visibilidad lo permite; si no, «Contenido no disponible» |
| CS-44 · Mis experiencias publicadas | Las experiencias de un usuario en su perfil, por páginas |
| CS-61 · Amistades y seguidores | Buscar personas, solicitudes de amistad y seguir |
| CS-45 · Mi número de amigos y seguidores | Contadores y listas en «Mi perfil» |
| CS-62 · Perfil de otro usuario | Su perfil público, la relación con él y sus experiencias |
| CS-01 · Valorar una experiencia | Puntuación del 1 al 5 y comentario opcional |
| CS-63 · Pantalla de valoraciones | La página de una experiencia con sus valoraciones (sin «Útil» ni «Reportar», retirados en CS-77) |
| CS-48 · Valoraciones de amigos y seguidores | Sección propia en la página de la experiencia |
| CS-77 · Gestión de mis contenidos y notificaciones | Borrar un plan propio, mi valoración y quitar un seguidor; página de notificaciones (solo solicitudes de amistad pendientes) |

El resto de módulos se construye después sobre la misma arquitectura.



### 2. Visión general

El sistema se organiza en **capas**. No son servicios independientes: hay un único backend con las capas separadas por dentro (carpetas y módulos), y un frontend que se comunica con él.

**D1 · Contexto.** Quién habla con quién y qué viaja en cada conexión.

```mermaid
flowchart LR
  subgraph Navegador
    paginas["Páginas HTML<br/>y su JavaScript"]
  end
  subgraph Servidor["Servidor Node.js + Express"]
    estaticos["Archivos del frontend"]
    apiRest["API REST /api<br/>(Helmet, sesiones,<br/>límites de peticiones)"]
  end
  mysql[("MySQL online (TiDB Cloud)<br/>datos y sesiones")]
  cloudinary["Cloudinary<br/>fotos de perfil"]
  turnstile["Cloudflare Turnstile<br/>CAPTCHA del registro"]
  smtp["Servidor de correo SMTP<br/>(sin configurar: consola)"]

  paginas -- "GET de páginas, CSS y JS" --> estaticos
  paginas -- "JSON + cookie de sesión<br/>(foto: multipart)" --> apiRest
  paginas -- "resolver el CAPTCHA" --> turnstile
  apiRest -- "Prisma (SQL)" --> mysql
  apiRest -- "subir foto, recibir URL" --> cloudinary
  apiRest -- "verificar el token del CAPTCHA" --> turnstile
  apiRest -- "enlace para restablecer<br/>la contraseña" --> smtp
```

* **Interfaz:** lo que ve y usa la persona. Son páginas HTML que piden datos al backend y los muestran.
* **Rutas:** reciben cada petición HTTP, comprueban con un *middleware* que el usuario tenga sesión iniciada y pasan la petición a la lógica de negocio.
* **Lógica de negocio (servicios):** aplica las reglas de las historias de usuario: qué puede hacer cada usuario, cómo se valida cada dato y qué se calcula.
* **Persistencia (repositorios):** la única parte del código que habla con la base de datos. Lee y guarda datos y los devuelve como objetos de JavaScript.
* **Servicios externos (`externos/`):** la única parte del código que habla con Cloudflare Turnstile (CAPTCHA), el servidor de correo, Cloudinary (fotos) y Nominatim (lugares). Los servicios los usan igual que a un repositorio.
* **MySQL:** almacena los datos. No sabe nada de reglas de negocio.

Cada capa solo se comunica con la de al lado, de modo que se puede probar o cambiar por separado sin tocar el resto.

#### 2.1. Capas y archivos

**D2 · Quién usa a quién.** Cada flecha es un `require` del código: la ruta llama a su servicio y el servicio a sus repositorios y a los módulos de `externos/`. Para que se pueda leer, va en tres diagramas por área. Las carpetas `shared/` reúnen lo que usan varios archivos de la misma capa.

*D2a · Cuenta y perfil*

```mermaid
flowchart LR
  subgraph Rutas
    authR[authRoutes]
    perfilR[perfilRoutes]
    ciudadR[ciudadRoutes]
  end
  subgraph Middlewares
    sesionM[sesionMiddleware]
    limitesM[limitesMiddleware]
    fotoM[fotoMiddleware]
  end
  subgraph Servicios
    authS[authService]
    perfilS[perfilService]
    ciudadS[ciudadService]
    subgraph serviciosShared["services/shared"]
      nombreSh[nombreUsuario]
      passwordSh[password]
      fotoSh[fotoPorDefecto]
      paginacionSh[paginacion]
    end
  end
  subgraph Externos
    turnstileExt[turnstile]
    emailExt[email]
    cloudinaryExt[cloudinary]
  end
  subgraph Repositorios
    usuarioRep[usuarioRepository]
    tokenRep[tokenRecuperacionRepository]
    ciudadRep[ciudadRepository]
    amistadRep[amistadRepository]
    seguimientoRep[seguimientoRepository]
  end

  authR --> authS & limitesM & sesionM
  perfilR --> perfilS & sesionM & fotoM & limitesM
  ciudadR --> ciudadS
  sesionM --> authS
  authS --> usuarioRep & tokenRep & emailExt & turnstileExt & nombreSh & passwordSh
  perfilS --> usuarioRep & cloudinaryExt & amistadRep & seguimientoRep & nombreSh & passwordSh & fotoSh & paginacionSh
  ciudadS --> ciudadRep
```

*D2b · Personas y relaciones*

```mermaid
flowchart LR
  subgraph Rutas
    usuarioR[usuarioRoutes]
    amistadR[amistadRoutes]
    seguimientoR[seguimientoRoutes]
  end
  sesionM[sesionMiddleware]
  subgraph Servicios
    usuarioS[usuarioService]
    amistadS[amistadService]
    seguimientoS[seguimientoService]
    subgraph serviciosShared["services/shared"]
      idSh[identificadores]
      fotoSh[fotoPorDefecto]
    end
  end
  subgraph Repositorios
    usuarioRep[usuarioRepository]
    amistadRep[amistadRepository]
    seguimientoRep[seguimientoRepository]
    subgraph repoShared["repositories/shared"]
      carrerasSh[carreras]
      camposSh[camposPublicos]
      prismaSh[prisma]
    end
  end

  usuarioR & amistadR & seguimientoR --> sesionM
  usuarioR --> usuarioS
  amistadR --> amistadS
  seguimientoR --> seguimientoS
  usuarioS --> usuarioRep & amistadRep & seguimientoRep & fotoSh
  amistadS --> usuarioRep & amistadRep & idSh & fotoSh
  seguimientoS --> usuarioRep & seguimientoRep & idSh
  amistadRep & seguimientoRep --> carrerasSh
  usuarioRep & amistadRep & seguimientoRep --> camposSh & prismaSh
```

*D2c · Experiencias y valoraciones*

```mermaid
flowchart LR
  subgraph Rutas
    experienciaR[experienciaRoutes]
    valoracionR[valoracionRoutes]
    lugarR[lugarRoutes]
  end
  sesionM[sesionMiddleware]
  subgraph Servicios
    experienciaS[experienciaService]
    valoracionS[valoracionService]
    lugarS[lugarService]
    amistadS[amistadService]
    subgraph serviciosShared["services/shared"]
      visibilidadSh[visibilidad]
      paginacionSh[paginacion]
      idSh[identificadores]
      fotoSh[fotoPorDefecto]
    end
  end
  subgraph Externos
    nominatimExt[nominatim]
  end
  subgraph Repositorios
    experienciaRep[experienciaRepository]
    valoracionRep[valoracionRepository]
    lugarRep[lugarRepository]
    ciudadRep[ciudadRepository]
    usuarioRep[usuarioRepository]
  end

  experienciaR & valoracionR --> sesionM
  experienciaR --> experienciaS
  valoracionR --> valoracionS
  lugarR --> lugarS
  experienciaS --> experienciaRep & lugarS & ciudadRep & usuarioRep & visibilidadSh & paginacionSh & idSh & fotoSh
  lugarS --> lugarRep & ciudadRep & nominatimExt
  valoracionS --> experienciaS & valoracionRep & paginacionSh & idSh & fotoSh
  visibilidadSh --> amistadS
```

`valoracionService` usa `experienciaService.obtenerExperiencia` para comprobar que la experiencia existe y se puede ver: la regla de acceso de CS-30 está en un solo sitio. Todos los repositorios de MySQL usan `repositories/shared/prisma.js`; `externos/cloudinary.js` habla con Cloudinary, `externos/email.js` con el servidor de correo y `externos/turnstile.js` con Cloudflare.

En CS-50, `externos/nominatim.js` consulta y adapta el proveedor externo, con cola y caché por proceso; `lugarService` coordina la verificación de fichas nuevas y la reutilización de las guardadas. `lugarRepository` conserva acceso a `backend/data/lugares-madrid.json` para IDs demo y semillas. `experienciaRepository` persiste fichas, notas y orden de manera transaccional. `LugarExperiencia` pertenece a `Experiencia` y se elimina con ella. En CS-56, `MomentoExperiencia` guarda los momentos adecuados de cada experiencia, una fila por momento y sin repetir; también se elimina con ella, y la búsqueda filtra por «alguno» o «todos» sobre esa tabla. El endpoint configurable está en `backend/.env.example`; el uso del servicio público requiere un único backend para respetar el límite conjunto de peticiones.



### 3. Herramientas

Todo el proyecto está escrito en **JavaScript**. Backend: Node.js, Express, Prisma sobre MySQL, `express-session` con `bcrypt`, `helmet`, `express-rate-limit`, Cloudinary (fotos), Nodemailer (correo) y Cloudflare Turnstile (captcha). Frontend: HTML, CSS y JavaScript sin framework, con Bootstrap. Pruebas: Jest, Supertest y jsdom. La base de datos es un MySQL online compartido (TiDB Cloud Starter, compatible con MySQL); Docker solo levanta un MySQL local para las pruebas.

Qué hace cada herramienta: [anexo/herramientas-e-instalacion.md](anexo/herramientas-e-instalacion.md).


### 4. Comunicación entre frontend y backend

* El backend expone una **API REST** que recibe y devuelve **JSON**. Todas sus rutas empiezan por `/api` (por ejemplo, `GET /api/experiencias/7`). La referencia completa de cada ruta está en [api.md](api.md).
* El resto de rutas sirven las páginas HTML del frontend. Frontend y API salen del **mismo servidor y el mismo dominio**, por lo que la cookie de sesión se envía sola y no hay que configurar CORS.
* Cada endpoint indica el resultado con el código HTTP correspondiente: `200`/`201`/`204` si ha ido bien, `400` si los datos son inválidos, `401` si no hay sesión, `403` si no hay permiso, `404` si el recurso no existe y `429` si se han hecho demasiados intentos.
* Los errores se devuelven como `{ "error": "mensaje" }`, con un mensaje en español que el frontend puede mostrar tal cual. `js/shared/api.js` lanza ese mensaje como error y le añade el código HTTP en `status`.
* Una experiencia que no existe y una que no se puede ver responden igual: **404 «Contenido no disponible»**, para no revelar que existe (CS-30).
* Los listados se piden por páginas con **paginación por cursor**: `?despuesDe=<id>&limite=<n>` y la respuesta trae `siguiente`, el valor para pedir la página siguiente (`null` si no hay más). Así no se repite ni se salta ningún elemento aunque la lista cambie entre dos peticiones ([flujo F9](flujos.md#f9-listas-con-cargar-más)).



### 5. Autenticación y autorización

#### 5.1. Autenticación

* Registro e inicio de sesión con **email y contraseña**. La secuencia completa está en los flujos [F1](flujos.md#f1-registro) y [F2](flujos.md#f2-inicio-de-sesión-y-petición-protegida).
* La contraseña se guarda como hash con **bcrypt** y tiene que cumplir los requisitos de CS-64 (`services/shared/password.js`): entre 8 y 72 bytes, mayúscula, minúscula, número y sin el nombre de usuario.
* La sesión se mantiene con **express-session** mediante una cookie `HttpOnly`. Al iniciar sesión se crea siempre una sesión nueva, para que nadie pueda reutilizar un identificador anterior.
* La sesión solo se carga en las rutas `/api`. Si la base de datos falla al leerla, la API responde 500, no 401. Su caducidad se renueva como mucho una vez cada 10 minutos.
* El middleware `requiereSesion` protege las rutas: sin sesión, o si el usuario de la sesión ya no existe, responde 401 y la petición no llega a la ruta. Así los servicios dan por bueno el usuario de la sesión, y deja sus datos públicos en `req.usuario`.
* Todos los datos se validan en el backend (tipo, formato y longitud), aunque el formulario ya los compruebe.
* El login y el cambio de contraseña admiten un número limitado de intentos fallidos por IP, la recuperación de la contraseña un número limitado de peticiones, y el registro exige superar el CAPTCHA.

#### 5.2. Autorización

Los permisos se comprueban **siempre en el backend**. El frontend puede ocultar botones, pero eso no protege nada por sí solo.

* **Visibilidad de experiencias** (CS-22 y CS-30): cualquier consulta que devuelva experiencias (el detalle, el listado de un autor y las valoraciones) filtra según su visibilidad y según quién la pide. La regla está en un solo sitio, `services/shared/visibilidad.js`: `puedeVerExperiencia` decide sobre una experiencia y `nivelesVisibles` da los niveles que puede ver alguien entre las de un autor, para filtrar un listado en una sola consulta.
* **Propiedad:** solo el autor puede editar (CS-57) o borrar (CS-77) su experiencia, y el autor no puede valorar la suya (CS-01).
* **Amistades:** solo el destinatario puede aceptar o rechazar una solicitud, y solo los dos participantes pueden eliminar una amistad (CS-61).

**D4 · Regla de visibilidad.** Lo que decide `puedeVerExperiencia(usuario, experiencia)`.

```mermaid
flowchart TD
  inicio([¿Puede el usuario ver la experiencia?]) --> autor{¿Es su autor?}
  autor -- Sí --> si([Sí])
  autor -- No --> publica{¿Visibilidad PUBLICA?}
  publica -- Sí --> si
  publica -- No --> amigos{¿Visibilidad AMIGOS?}
  amigos -- No, es PRIVADA --> no([No: 404 «Contenido no disponible»])
  amigos -- Sí --> aceptada{¿Tiene con el autor una<br/>amistad ACEPTADA?}
  aceptada -- Sí --> si
  aceptada -- "No (sin relación, solicitud<br/>pendiente o solo le sigue)" --> no
```

Los niveles que devuelve `nivelesVisibles` siguen la misma regla:

| Quién consulta | PRIVADA | AMIGOS | PUBLICA |
|---|:---:|:---:|:---:|
| El autor | ✓ | ✓ | ✓ |
| Un amigo con la amistad aceptada | | ✓ | ✓ |
| Alguien con una solicitud pendiente | | | ✓ |
| Un seguidor que no es amigo | | | ✓ |
| Cualquier otro usuario | | | ✓ |

El permiso se calcula en cada petición: si una experiencia pasa a privada o se elimina una amistad, el acceso se pierde en la siguiente consulta, aunque se use un enlace anterior.



### 6. Estructura del repositorio

```
ISW-Practica/
├── backend/
│   ├── data/capitales.json    # catálogo inicial de ciudades (npm run db:seed)
│   ├── data/lugares-madrid.json # catálogo demo canónico de lugares
│   ├── prisma/
│   │   ├── schema.prisma      # esquema de la base de datos
│   │   ├── migrations/        # migraciones generadas por Prisma
│   │   └── seed.js            # carga del catálogo de ciudades
│   ├── src/
│   │   ├── routes/            # URLs de la API → llaman a su servicio (xRoutes.js)
│   │   ├── middlewares/       # sesión, límites de peticiones y recepción de la foto (xMiddleware.js)
│   │   ├── services/          # lógica de negocio (xService.js)
│   │   │   └── shared/        # reglas comunes: visibilidad, paginación, contraseña, ids, datos de experiencia...
│   │   ├── repositories/      # acceso a datos: MySQL con Prisma (xRepository.js)
│   │   │   └── shared/        # conexión con MySQL, almacén de sesiones y campos públicos y condición de amistad
│   │   ├── externos/          # servicios externos: turnstile.js, email.js, cloudinary.js y nominatim.js
│   │   ├── errores.js         # crearError: errores con código HTTP, común a todas las capas
│   │   ├── app.js             # configuración de Express
│   │   └── server.js          # arranque del servidor
│   ├── tests/                 # pruebas con Jest, Supertest y jsdom (sección 9)
│   ├── .env.example           # plantilla de .env (sin valores reales); .env.test y .env.demo llevan los valores del MySQL local
│   └── package.json           # dependencias, scripts de npm y configuración de Jest
├── frontend/
│   ├── index.html             # portada (la ruta «/»)
│   ├── paginas/               # solo HTML, una carpeta por área: acceso/, cuenta/, experiencias/, social/
│   ├── js/                    # un archivo por página, en la carpeta de su área y con el nombre de su HTML
│   │   └── shared/            # código común a varias páginas (api.js, pantalla.js...)
│   ├── css/
│   │   ├── nucleo/            # tokens, base y componentes, comunes a todas las páginas
│   │   └── pantallas/         # estilos propios de una pantalla o grupo de pantallas
│   ├── img/
│   ├── datos/                 # lugares en ficheros JSON, leídos por js/shared/lugares.js
│   └── vendor/                # librerías de terceros copiadas tal cual (Leaflet, el mapa)
├── docker-compose.yml         # MySQL local solo para pruebas
└── documentacion/
    ├── historias/             # copia local del libro de historias, su guía y los Office Scripts
    └── *.md                   # propuesta, arquitectura, api, flujos, frontend, glosario...
```

Las carpetas de `backend/src` se corresponden con las capas de la sección 2. Las rutas solo llaman a servicios, los servicios solo llaman a repositorios y a `externos/` (y a otros servicios cuando hace falta), solo los repositorios usan Prisma y solo `externos/` usa Cloudflare, el correo, Cloudinary o Nominatim.

Cada archivo lleva el nombre de su capa como sufijo, de modo que el nombre indica dónde está y con quién habla: `perfilRoutes.js` → `perfilService.js` → `usuarioRepository.js`. Los de `externos/` se llaman como el servicio que envuelven (`cloudinary.js`). Cada `xRoutes.js` atiende un prefijo de la URL y llama solo a `xService.js` (la tabla de prefijos está en `routes/index.js`), y cada ruta lleva un comentario con el formato `// GET /api/... → servicio.función`. Las rutas y los servicios se agrupan por funcionalidad y los repositorios por tabla o almacén de datos, por eso varios servicios pueden usar el mismo repositorio. Lo que no pertenece a ninguna funcionalidad ni tabla concreta va en la carpeta `shared/` de su capa. Cada archivo empieza con un comentario que indica su capa, quién lo usa y qué usa.

Las claves y contraseñas (conexión a MySQL, credenciales de Cloudinary, secreto de sesión, servidor de correo) se guardan en `backend/.env`, que **no se sube a git**. El archivo `backend/.env.example` indica qué variables hay que rellenar.

El frontend no necesita instalación: Bootstrap se carga desde CDN y `js/shared/api.js` agrupa las llamadas a la API. Cada página carga primero `js/shared/api.js`, después los módulos compartidos que necesita y por último su propio archivo (`/paginas/cuenta/perfil.html` → `js/cuenta/perfil.js`). El detalle de cada pantalla está en [frontend.md](frontend.md).



### 7. Instalación de herramientas

Hacen falta Git y Node.js (LTS, 22 o superior); Docker con Docker Compose solo para las pruebas con MySQL real. Pasos por sistema operativo: [anexo/herramientas-e-instalacion.md](anexo/herramientas-e-instalacion.md).

### 8. Entorno de desarrollo

Requisitos: Git y Node.js (sección 7), y la contraseña y el certificado de la base online, que se piden al equipo. Docker solo para `npm run test:mysql`.

Puesta en marcha en local, desde la raíz del repositorio:

1. `cd backend` y copiar `.env.example` a `.env`. Rellenar `DATABASE_URL` (base online TiDB Cloud, la pide cada integrante al equipo), `CLOUDINARY_URL` y, cuando haga falta, `SMTP_URL`; cambiar `SESSION_SECRET`.
2. `npm install` instala las dependencias.
3. La base online ya tiene las tablas y el catálogo de ciudades. Quien cambie `prisma/schema.prisma` genera la migración con `npm run db:migrate:nueva` (contra la base local de demo, con Docker levantado), la sube al repositorio y las aplica a la online con `npm run db:migrate`, que afecta a todo el equipo. `npm run db:seed-demo` carga o repone los datos de demostración (usuarios `demo_*@planb.local`, contraseña `Demo1234`, con fotos en Cloudinary); solo toca a los `demo_*`.
4. `npm run dev` arranca el servidor en http://localhost:3000, que sirve la API y la web, y se reinicia solo al guardar cambios.

Tras un `git pull` que traiga migraciones o dependencias nuevas: `npm install`, `npx prisma migrate deploy` y `npx prisma generate`.

Variables de `backend/.env` (ver `.env.example`):

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Conexión con MySQL |
| `PORT` | Puerto del servidor (3000 por defecto) |
| `SESSION_SECRET` | Firma de la cookie de sesión |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | CAPTCHA del registro (hay claves de prueba) |
| `CLOUDINARY_URL` | Subida de las fotos de perfil |
| `SMTP_URL` | Servidor de correo para la recuperación de la contraseña; sin ella, el email sale por la consola |
| `EMAIL_REMITENTE` | Remitente de esos emails |
| `URL_APP` | Dirección de la web, para el enlace del email |

Scripts de `backend/package.json`:

| Script | Qué hace |
|---|---|
| `npm run dev` | Arranca el servidor y lo reinicia al cambiar el código |
| `npm start` | Arranca el servidor sin reinicio automático |
| `npm test` | Ejecuta las pruebas con Jest, sin base de datos (todo simulado) |
| `npm run test:mysql` | Ejecuta las pruebas de `tests/mysql/` contra el MySQL local de Docker (`.env.test`; `docker compose up -d`) |
| `npm run test:todo` | Ejecuta `npm test` y después `npm run test:mysql` |
| `npm run test:cobertura` | Ejecuta todas las pruebas, también las de MySQL, con el informe de cobertura |
| `npm run db:migrate` | Aplica a la base online las migraciones del repositorio que aún no tiene (`prisma migrate deploy`) |
| `npm run db:migrate:nueva` | Genera la migración de los cambios de `schema.prisma` y la aplica a la base local de demo (`prisma migrate dev`) |
| `npm run db:seed` | Carga el catálogo inicial de ciudades sin duplicar entradas |
| `npm run db:seed-demo` | Carga los datos de demostración (usuarios `demo_*`, experiencias, valoraciones, amistades y fotos); repetible |
| `npm run db:studio` | Abre Prisma Studio, una interfaz web para ver y editar los datos |
| `npm run lint` | Revisa con ESLint el JS de `backend/` y de `frontend/js/` (`eslint.config.js`, en la raíz) |
| `npm run formato` | Da formato con Prettier al JS, CSS y HTML (`.prettierrc.json`, en la raíz) |
| `npm run formato:comprobar` | Comprueba el formato sin modificar nada |

`docker compose down` apaga el MySQL de las pruebas; los datos se conservan en un volumen de Docker. `docker compose down -v` los borra.



### 9. Pruebas

Antes de cada `git push`, y después de cada merge, hay que ejecutar `npm test` desde `backend/` y comprobar que no queda ningún marcador de conflicto (`git grep -nE '^(<<<<<<<|>>>>>>>) '` no debe encontrar nada).

**D5 · Mapa de pruebas.** Qué parte del sistema ejercita cada tipo de prueba y qué se simula.

```mermaid
flowchart LR
  subgraph frontendT["frontend/ (jsdom)"]
    tf[Página HTML + su JS]
  end
  subgraph rutasT["routes/ y criterios/ (Supertest)"]
    tr[Petición HTTP]
  end
  subgraph serviciosT["services/"]
    ts[Llamada a la función]
  end
  subgraph mysqlT["mysql/"]
    tm[Repositorio o petición HTTP]
  end

  tf -- "fetch simulado" --> api1[(Respuesta simulada)]
  tr --> rutas[Rutas y middlewares] --> servicios[Servicios]
  servicios -- "repositorios simulados<br/>(en memoria en criterios/)" --> sim[(Datos simulados)]
  ts --> servicios2[Servicio] -- "repositorios simulados" --> sim2[(Datos simulados)]
  tm --> repos[Repositorios reales] --> bd[(MySQL real)]
```

Estructura de `backend/tests/`, que copia la de `src/` y `frontend/js/`:

```
backend/tests/
├── setup.js          # antes de cada archivo: sesiones en memoria, límites y CAPTCHA desactivados
├── helpers/          # ayudas, no son pruebas: pantalla.js (cargar una página) y datosMysql.js
├── app.test.js       # rutas inexistentes y cabeceras de seguridad
├── routes/           # una por archivo de rutas (archivo.tema.test.js si hay varias)
├── middlewares/      # sesión y límites de peticiones
├── services/         # una por servicio, y shared/ para las reglas comunes
├── externos/         # una por módulo de externos/, con el servicio de fuera simulado
├── criterios/        # el criterio de una historia de principio a fin, por HTTP (csXX...)
├── frontend/         # una por página, y shared/ para los módulos comunes
└── mysql/            # con MySQL real: repositories/, restricciones y peticiones simultáneas
```

* **Servicios:** pruebas unitarias de la lógica de negocio con los repositorios simulados: validaciones, permisos y cálculos.
* **Rutas y criterios:** pruebas de la API con Supertest. Cada frase del criterio de validación de una tarjeta se traduce en al menos una prueba; las de `criterios/` simulan los repositorios en memoria para recorrer una historia completa.
* **Pantallas (jsdom):** cargan el HTML de una página y su JavaScript (con `require`, para medir su cobertura) y simulan el servidor con `fetch`.
* **MySQL real (`tests/mysql/`):** lo que solo la base de datos puede demostrar: restricciones únicas, peticiones simultáneas, filtros y cursores de las consultas, y que no se devuelven emails. No simulan nada, crean sus propios datos y los borran al terminar. `npm test` no los incluye, para que funcione sin Docker. Usan `backend/.env.test` (Docker local) y `tests/setup.js` aborta si `DATABASE_URL` no es local, para no borrar nunca la base online.
* **Navegador real:** las pantallas se comprueban también a mano, en el navegador de escritorio.

Para que una prueba valga tiene que **fallar cuando se rompe el comportamiento que protege**. Por eso cada comportamiento nuevo sigue el ciclo TDD (primero la prueba en rojo) y las reglas críticas se comprueban además con una **mutación manual**: se rompe la regla a propósito, se ve la prueba en rojo y se deshace el cambio. No se escriben pruebas que solo comprueban que una función pasa los mismos datos a otra.

Los casos de cada prueba siguen **BICEP**:

| Letra | Qué comprueba | Ejemplo en PlanB |
|---|---|---|
| B (*Boundary*, límites) | Los valores justo en el borde | Puntuación 0, 1, 5 y 6; comentario de 1000 y 1001 caracteres; contraseña de 7, 8, 72 y 73 bytes |
| I (*Inverse*, inversa) | Hacer y deshacer | Seguir y dejar de seguir; pública → privada → pública |
| C (*Cross-check*, verificación cruzada) | El mismo resultado por dos caminos | `nivelesVisibles` coincide con `puedeVerExperiencia` en toda la tabla |
| E (*Error*, errores) | Cada error esperado | 400, 401, 404 «Contenido no disponible», 429; peticiones simultáneas (P2002, P2025) |
| P (*Performance*, rendimiento) | Que escala | Listas por cursor sin OFFSET; CS-48 en una sola consulta |

**Cobertura.** `npm run test:cobertura` ejecuta todas las pruebas (Docker en marcha) y mide qué parte de `backend/src` y de `frontend/js` ejecutan. Falla si baja del 94 % de instrucciones, el 93 % de ramas o el 95 % de funciones. El informe queda en `backend/coverage/` (`backend/coverage/lcov-report/index.html` se abre en el navegador). Lo que no se cubre es lo que depende de un servicio externo real (la subida a Cloudinary y el envío por SMTP), la carga del catálogo de `db:seed` y `server.js`, que solo arranca el servidor.
