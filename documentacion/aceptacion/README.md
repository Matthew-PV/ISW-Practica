
# Pruebas de aceptación BDD — PlanB

Este directorio contiene los escenarios de aceptación de PlanB,
escritos en Gherkin y automatizados mediante Cucumber.

## Relación con las historias de usuario

Cada escenario lleva en su etiqueta las historias que cubre (`@CS-XX`, una o varias) junto a `@bdd` o `@e2e`. Una característica puede cubrir varias historias, así que la etiqueta va por escenario y no por fichero. Para ejecutar solo los de una historia, desde `backend`:

```bash
npm run test:bdd -- --tags "@CS-61"
```

Los escenarios `@e2e` (con navegador real, ver [playwright-e2e.md](playwright-e2e.md)) se filtran igual con `npm run test:bdd:e2e -- --tags "@CS-74"`.

| Historia | Característica |
|---|---|
| CS-01 | `valoraciones` |
| CS-10 | `busqueda-filtros`; `busqueda` |
| CS-11 | `busqueda` |
| CS-22 | `busqueda`; `experiencias`; `valoraciones` |
| CS-24 | `busqueda` |
| CS-30 | `busqueda`; `experiencias` |
| CS-31 | `busqueda` |
| CS-32 | `experiencias` |
| CS-35 | `busqueda` |
| CS-44 | `experiencias` |
| CS-47 | `perfiles` |
| CS-48 | `valoraciones` |
| CS-49 | `crear-plan-lugares`; `experiencias` |
| CS-50 | `crear-plan-lugares` |
| CS-53 | `cs53-duracion-tarifa` |
| CS-55 | `experiencias` |
| CS-56 | `experiencias` |
| CS-57 | `experiencias` |
| CS-59 | `autenticacion` |
| CS-61 | `amistades-seguimientos`; `seguimiento` |
| CS-62 | `experiencias`; `perfiles` |
| CS-63 | `valoraciones` |
| CS-64 | `autenticacion` |
| CS-72 | `seguimiento` |
| CS-74 | `busqueda-filtros`; `crear-plan-lugares`; `inicio-sesion`; `seguimiento` |
| CS-77 | `cs77-gestion-y-notificaciones` |

Los escenarios de inicio de sesión, contraseña incorrecta y cierre de sesión (`autenticacion`) no llevan etiqueta de historia: ninguna historia del libro los recoge como criterio.

Los escenarios con la etiqueta `@bdd` se ejecutan con `npm run test:bdd` y los de `@e2e` con `npm run test:bdd:e2e` (perfil `e2e` de `backend/cucumber.cjs`).

## CS-53: duración y tarifa de las experiencias

La historia CS-53 permite indicar y consultar la duración
en minutos y la tarifa en euros de las experiencias.

### Implementación

- Se incorporan los campos `duracionMinutos` y `tarifa` al modelo de Prisma.
- Ambos campos son opcionales para mantener la compatibilidad
  con las experiencias existentes.
- La duración se almacena como número entero de minutos.
- La tarifa se almacena como decimal con dos posiciones.
- El backend valida ambos campos al crear y editar experiencias.
- El frontend permite introducir, editar y consultar estos datos.
- Las tarjetas de experiencias muestran duración y tarifa
  cuando están disponibles.

### Pruebas automatizadas

Pruebas Jest:

- `backend/tests/criterios/cs53DuracionTarifa.test.js`
- Validaciones de creación y edición.
- Tarifas gratuitas.
- Campos opcionales.
- Rechazo de valores incorrectos.

Pruebas Cucumber:

- `documentacion/aceptacion/cs53-duracion-tarifa.feature`
- `backend/tests/bdd/cs53-duracion-tarifa.steps.js`

Los escenarios BDD comprueban la persistencia real
en MySQL local, la consulta por API y las validaciones.

### Resultados de CS-53

- Jest específico: 16 pruebas superadas.
- Cucumber específico: 9 escenarios superados.
- Regresión general de Jest: superada.

### Seguridad de las pruebas BDD

Las pruebas BDD usan la base MySQL local `planb` en `127.0.0.1`.
`.env.test` proporciona la conexión y el puerto predeterminado es el 3306.

Los usuarios y experiencias temporales utilizados por los
escenarios se eliminan al finalizar cada uno.

`npm run test:mysql` usa también la base `planb`: no ejecutes las dos baterías a la vez, porque
chocan al compartir los datos.

## Ejecución

Desde la carpeta `backend`:

### Pruebas Jest de CS-53

```powershell
npm.cmd test -- --runInBand tests/criterios/cs53DuracionTarifa.test.js
```

### Todas las pruebas Jest

```powershell
npm.cmd test -- --runInBand
```

### Pruebas BDD de CS-53

```powershell
npm.cmd run test:bdd -- --tags "@CS-53"
```

### Regresión BDD completa

```powershell
npm.cmd run test:bdd
```

## Histórico

Documentos fechados de fases anteriores, ya no se mantienen:

- [Informe final de CS-70](historico/informe-CS-70.md): pruebas de aceptación y regresión del 03/11.
- [Plan de pruebas de CS-37](historico/cs37-plan-de-pruebas.md): compartir una experiencia mediante un enlace.

## Criterios generales

- Ejecutar las pruebas de forma reproducible.
- Aislar y limpiar los datos temporales.
- Verificar los casos válidos y los errores.
- Respetar los permisos y la visibilidad.
- Mantener las pruebas Jest existentes.
- Documentar los resultados antes de integrar los cambios.

## Pruebas End-to-End con navegador real

PlanB dispone de pruebas automatizadas mediante Playwright
y escenarios Cucumber ejecutados en Chromium.

Consulta la [guía de instalación y ejecución](playwright-e2e.md).