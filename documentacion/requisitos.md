# Requisitos — PlanB

> Requisitos funcionales (RF) y no funcionales (RNF) agrupados desde las historias del [libro](historias/libro-de-historias.md). La prioridad se toma de la columna «Prioridad» del libro (I → alta, N → media, M → baja); un requisito con varias historias lleva la más alta. Si ninguna historia tiene prioridad en el libro, se indica y no se inventa. El estado de cada historia (hecha o pendiente) está en el libro. Criterios de cada historia: [aceptación](aceptacion/README.md).

## Funcionales

| ID | Requisito | Prioridad | Historias |
|---|---|---|---|
| RF-01 | Registrarse, iniciar sesión y recuperar la contraseña | alta | CS-59, CS-64 |
| RF-02 | Crear y editar el perfil propio (nombre, foto, ciudad) | alta | CS-47 |
| RF-03 | Ver el perfil de otra persona y sus experiencias publicadas | baja | CS-62, CS-44, CS-45 |
| RF-04 | Crear una experiencia con título, descripción, ciudad y categoría | alta | CS-49, CS-55 |
| RF-05 | Editar una experiencia propia | alta | CS-57 |
| RF-06 | Indicar duración, tarifa y momento recomendado | sin prioridad en el libro | CS-53, CS-56 |
| RF-07 | Añadir lugares a una experiencia y verlos en un mapa | sin prioridad en el libro | CS-50, CS-73 |
| RF-08 | Elegir la visibilidad (privada, amigos, pública) y controlar el acceso | alta | CS-22, CS-30 |
| RF-09 | Recuperar borradores | baja | CS-29 |
| RF-10 | Ver una experiencia en resumen y en detalle | media | CS-25, CS-32 |
| RF-11 | Buscar con filtros combinables y ver el resultado | media | CS-10, CS-24, CS-31 |
| RF-12 | Ordenar y paginar los resultados de forma estable | alta | CS-11, CS-28, CS-36 |
| RF-13 | Ver el inicio y las recomendaciones por ciudad; página de ciudad | media | CS-27, CS-39, CS-75 |
| RF-14 | Valorar una experiencia y ver el resumen de valoraciones | alta | CS-01, CS-14, CS-63 |
| RF-15 | Ver las valoraciones de mis amigos y seguidores | sin prioridad en el libro | CS-48 |
| RF-16 | Gestionar amistades y seguimientos | media | CS-61, CS-72 |
| RF-17 | Compartir una experiencia con un enlace | sin prioridad en el libro | CS-37 |
| RF-18 | Comentar valoraciones, marcarlas útiles y señalar datos desactualizados | sin prioridad en el libro | CS-02, CS-03 |
| RF-19 | Reportar contenido y moderarlo | media | CS-04, CS-05, CS-06, CS-13, CS-15, CS-16, CS-17, CS-18, CS-19 |
| RF-20 | Recibir y configurar avisos | media | CS-07, CS-08, CS-09, CS-20, CS-21 |
| RF-21 | Recomendaciones personalizadas, guardados e itinerarios | media | CS-40, CS-41, CS-42, CS-43, CS-46, CS-51 |
| RF-22 | Compartir con otras aplicaciones, lugares con fotos y eventos, transporte | baja | CS-38, CS-52, CS-54, CS-58 |
| RF-23 | Agregados derivados para la búsqueda | baja | CS-12 |

## No funcionales

| ID | Requisito | Prioridad | Historias |
|---|---|---|---|
| RNF-01 | Seguridad: contraseña segura y autorización siempre en el backend | alta | CS-64, CS-30 |
| RNF-02 | Rendimiento: resultados paginados y carga por tramos | alta | CS-11, CS-35 |
| RNF-03 | Usabilidad: diseño visual coherente aplicado a todo el frontend, y página 404 | media | CS-65, CS-66, CS-76 |
| RNF-04 | Mantenibilidad: calidad de pruebas (TDD, aceptación BDD, E2E) y organización del equipo | alta | CS-60, CS-68, CS-69, CS-70, CS-71, CS-74, CS-77 |
| RNF-05 | Disponibilidad de datos: base de datos online compartida | sin prioridad en el libro | CS-67 |
