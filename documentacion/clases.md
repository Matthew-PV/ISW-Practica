# Diagramas de clases y de módulos — PlanB

> Modelo de datos (fiel a [`schema.prisma`](../backend/prisma/schema.prisma)) y dependencias entre módulos del backend (fiel a los `require` de [`backend/src/`](../backend/src)). Relacionados: [arquitectura](arquitectura.md), [API](api.md).

## Modelo de datos

Un arco `Restrict` impide borrar lo referenciado; `Cascade` borra lo dependiente. `Session` guarda las sesiones de Express y no se relaciona con el resto.

```mermaid
classDiagram
  class Usuario {
    +Int id
    +String nombreUsuario
    +String email
    +String passwordHash
    +String foto
    +String ciudad
    +DateTime creadoEn
  }
  class Ciudad {
    +Int id
    +String nombre
    +String pais
    +String codigoPais
  }
  class Experiencia {
    +Int id
    +String titulo
    +String descripcion
    +String tipo
    +Int duracionMinutos
    +Decimal tarifa
    +Visibilidad visibilidad
  }
  class MomentoExperiencia {
    +Int id
    +String momento
  }
  class LugarExperiencia {
    +Int id
    +String proveedorId
    +String nombre
    +String tipo
    +String direccion
    +Float lat
    +Float lon
    +String imagen
    +String web
    +String nota
    +Int orden
  }
  class Valoracion {
    +Int id
    +Int puntuacion
    +String comentario
    +DateTime creadaEn
    +DateTime actualizadaEn
  }
  class Amistad {
    +Int id
    +EstadoAmistad estado
    +String parejaClave
    +DateTime fecha
  }
  class Seguimiento {
    +Int id
    +DateTime fecha
  }
  class TokenRecuperacion {
    +Int id
    +String tokenHash
    +DateTime caducaEn
    +DateTime usadoEn
    +DateTime creadoEn
  }
  class Session {
    +String id
    +String sid
    +String data
    +DateTime expiresAt
  }
  class Visibilidad {
    <<enumeration>>
    PRIVADA
    AMIGOS
    PUBLICA
  }
  class EstadoAmistad {
    <<enumeration>>
    PENDIENTE
    ACEPTADA
  }
  Usuario "0..1" --> "*" Experiencia : autor (Restrict)
  Ciudad "1" --> "*" Experiencia : ciudad (Restrict)
  Experiencia "1" --> "*" MomentoExperiencia : Cascade
  Experiencia "1" --> "*" LugarExperiencia : Cascade
  Experiencia "1" --> "*" Valoracion : Restrict
  Usuario "1" --> "*" Valoracion : Restrict
  Usuario "1" --> "*" Amistad : solicitante (Restrict)
  Usuario "1" --> "*" Amistad : destinatario (Restrict)
  Usuario "1" --> "*" Seguimiento : seguidor (Restrict)
  Usuario "1" --> "*" Seguimiento : seguido (Restrict)
  Usuario "1" --> "*" TokenRecuperacion : Cascade
  Experiencia ..> Visibilidad
  Amistad ..> EstadoAmistad
```

Restricciones únicas: `Valoracion (usuario, experiencia)`, `Amistad (solicitante, destinatario)` y `parejaClave`, `Seguimiento (seguidor, seguido)`, `MomentoExperiencia (experiencia, momento)`, `LugarExperiencia (experiencia, proveedor)` y `(experiencia, orden)`, `Ciudad (codigoPais, nombre)`.

## Módulos del backend

Cada flecha es un `require` directo. Se omiten los helpers de `shared/`, `errores.js` y `prisma`, que usan casi todos los módulos de su capa. `lugarRepository` lee un JSON de lugares y `ciudadService` uno de capitales, sin pasar por Prisma.

```mermaid
flowchart LR
  subgraph rutas
    authR[authRoutes]
    perfilR[perfilRoutes]
    experienciaR[experienciaRoutes]
    ciudadR[ciudadRoutes]
    usuarioR[usuarioRoutes]
    amistadR[amistadRoutes]
    seguimientoR[seguimientoRoutes]
    valoracionR[valoracionRoutes]
    lugarR[lugarRoutes]
  end
  subgraph middlewares
    sesionM[sesionMiddleware]
    fotoM[fotoMiddleware]
    limitesM[limitesMiddleware]
  end
  subgraph servicios
    authS[authService]
    perfilS[perfilService]
    experienciaS[experienciaService]
    ciudadS[ciudadService]
    usuarioS[usuarioService]
    amistadS[amistadService]
    seguimientoS[seguimientoService]
    valoracionS[valoracionService]
    lugarS[lugarService]
  end
  subgraph repositorios
    usuarioRe[usuarioRepository]
    tokenRe[tokenRecuperacionRepository]
    experienciaRe[experienciaRepository]
    ciudadRe[ciudadRepository]
    amistadRe[amistadRepository]
    seguimientoRe[seguimientoRepository]
    valoracionRe[valoracionRepository]
    lugarRe[lugarRepository]
  end
  subgraph externos
    email
    turnstile
    cloudinary
    nominatim
  end
  authR --> authS
  perfilR --> perfilS
  experienciaR --> experienciaS
  ciudadR --> ciudadS
  usuarioR --> usuarioS
  amistadR --> amistadS
  seguimientoR --> seguimientoS
  valoracionR --> valoracionS
  lugarR --> lugarS
  authR --> sesionM & limitesM
  perfilR --> sesionM & fotoM & limitesM
  experienciaR & usuarioR & amistadR & seguimientoR & valoracionR --> sesionM
  sesionM --> authS
  authS --> usuarioRe & tokenRe & email & turnstile
  perfilS --> usuarioRe & amistadRe & seguimientoRe & cloudinary
  experienciaS --> experienciaRe & usuarioRe & ciudadRe & lugarS
  ciudadS --> ciudadRe
  usuarioS --> usuarioRe & amistadRe & seguimientoRe
  amistadS --> usuarioRe & amistadRe
  seguimientoS --> usuarioRe & seguimientoRe
  valoracionS --> valoracionRe & experienciaS
  lugarS --> ciudadRe & lugarRe & nominatim
```
