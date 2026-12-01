# Cucumber en lugar de Behave para las pruebas de aceptación

**Fecha:** 2026-12-01 · **Historia:** sin historia · **Decidió:** Joaquín, con la aceptación del profesor, a propuesta de Claude

- **Contexto:** la lista de evaluación pide pruebas de aceptación con Behave (Python), pero PlanB es un proyecto JavaScript con Jest y Playwright.
- **Decisión:** las pruebas de aceptación se escriben en Gherkin y se ejecutan con Cucumber.js. Los `.feature` viven en `documentacion/aceptacion/`, se distinguen por las etiquetas `@bdd` (API y MySQL local) y `@e2e` (navegador real), y cada escenario lleva la etiqueta de su historia (`@CS-XX`). Un solo `backend/cucumber.cjs` con los perfiles `default` y `e2e`.
- **Alternativas:** Behave, descartado porque obligaría a añadir Python y un segundo entorno de pruebas sin ventaja para el equipo.
- **Consecuencias:** `npm run test:bdd` y `npm run test:bdd:e2e` sustituyen a `behave`. La guía está en [aceptacion/README.md](../aceptacion/README.md).
