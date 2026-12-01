# PlanB — Práctica ISW

PlanB es una red social web, pensada para escritorio, para compartir y descubrir **experiencias**: planes completos por una ciudad (lugares, actividades, presupuesto y duración) creados por otras personas, en lugar de reseñas de sitios sueltos. Contexto y alcance: [contexto](documentacion/contexto.md).

## Instalar y ejecutar

Requiere Git y Node.js 22+; Docker solo para las pruebas con MySQL real y el modo demo. Cómo instalarlos en Windows, macOS y Linux: [herramientas e instalación](documentacion/anexo/herramientas-e-instalacion.md).

```bash
cd backend
cp .env.example .env          # rellenar DATABASE_URL y CLOUDINARY_URL (pídelos al equipo); cambiar SESSION_SECRET
npm install
npm run dev                   # http://localhost:3000
```

El desarrollo usa una única base online compartida: sin la `DATABASE_URL` del equipo la aplicación no arranca, y `db:migrate` y `db:seed` actúan sobre ella, así que no se ejecutan sin acordarlo. Sin esa base existe el modo demo, con una base local: `docker compose up -d`, `npm run demo:preparar` (una vez) y `npm run dev:demo`.

Tras un `git pull` con migraciones o dependencias nuevas: `npm install`, `npx prisma migrate deploy` y `npx prisma generate`.

## Pruebas

Desde `backend/`. Las baterías con MySQL necesitan `docker compose up -d` en la raíz.

| Comando | Qué comprueba |
|---|---|
| `npm test` | Unitarias, rutas y pantallas (jsdom), con la base simulada |
| `npm run test:mysql:preparar` | Aplica migraciones y carga las ciudades en el MySQL de pruebas |
| `npm run test:mysql` | Pruebas con MySQL real |
| `npm run test:bdd` | Escenarios de aceptación con Cucumber ([guía](documentacion/aceptacion/README.md)) |
| `npm run test:bdd:e2e` | Escenarios con navegador real (Playwright; [guía](documentacion/aceptacion/playwright-e2e.md)) |
| `npm run test:todo` | `test:mysql` y `test:bdd` |
| `npm run test:cobertura` | Todo lo anterior con informe en `backend/coverage/` y mínimos de cobertura |
| `npm run lint` · `npm run formato:comprobar` | ESLint y Prettier |

## Cobertura de la lista de evaluación

| # | Criterio | Evidencia |
|---|---|---|
| 1 | Backlog, estimación, prioridad e iteraciones | Libro de historias (hojas Índice, Backlog y Tiempos; columna Entrega): [guía](documentacion/historias/libro-de-historias.md), [requisitos](documentacion/requisitos.md) |
| 2 | Historias con criterios Dado/Cuando/Entonces | Cada hoja CS-XX del libro; escenarios en [aceptación](documentacion/aceptacion/README.md) |
| 3 | Entregas pequeñas y demo | Se trata en clase; el libro asigna cada historia a una entrega (E1 a E5) |
| 4 | TDD | [Estándares: Pruebas](documentacion/estandares.md#pruebas-tdd); `backend/tests/` (un archivo por historia en `criterios/`) |
| 5 | Aceptación vinculada a las historias | Escenarios `.feature` etiquetados `@CS-XX`; [Cucumber en lugar de Behave](documentacion/decisiones/2026-12-01-cucumber-en-lugar-de-behave.md) |
| 6 | Diseño simple y refactorización | [Estándares](documentacion/estandares.md) y ESLint/Prettier; commits de refactor en `git log` |
| 7 | Control de versiones | [Estándares: Git y registro](documentacion/estandares.md#git-y-registro); `git log`; [`.mailmap`](.mailmap) |
| 8 | Parejas y propiedad colectiva | Sin evidencia documentada en el repositorio |
| 9 | Arquitectura: secuencia y ADRs | [Flujos](documentacion/flujos.md), [arquitectura](documentacion/arquitectura.md) y [decisiones](documentacion/decisiones/README.md) |
| 10 | Retrospectivas | Se trata en clase; sin documentos en el repositorio |

Extras: [contexto](documentacion/contexto.md), [estándares de codificación](documentacion/estandares.md), [tabla de requisitos](documentacion/requisitos.md) y [diagrama de clases](documentacion/clases.md).

## Documentación

* [Arquitectura](documentacion/arquitectura.md), [API](documentacion/api.md), [flujos y estados](documentacion/flujos.md), [clases y módulos](documentacion/clases.md).
* [Pantallas](documentacion/frontend.md) y [arte](documentacion/arte.md).
* [Metodología con IA](documentacion/metodologia.md) y [estándares](documentacion/estandares.md); instrucciones para agentes en [`AGENTS.md`](AGENTS.md).
* [Decisiones](documentacion/decisiones/README.md), [aceptación](documentacion/aceptacion/README.md) y [anexo](documentacion/anexo/).
* Los diagramas son Mermaid: GitHub los dibuja y, en Visual Studio Code, se ven con «Markdown Preview Mermaid Support».

## Licencia

[Apache 2.0](LICENSE).
