# Estándar de codificación con Prettier y ESLint

**Fecha:** 2026-12-01 · **Historia:** sin historia · **Decidió:** Joaquín (acordado el 2026-11-30), a propuesta de Claude

- **Contexto:** el código mezclaba sangrías de 2 y 4 espacios y no había análisis estático. Los estándares de codificación son un extra de la evaluación y las normas estaban repartidas en `AGENTS.md`.
- **Decisión:** Prettier fija el formato (`.prettierrc.json`: 100 columnas, comillas simples, punto y coma, 2 espacios; en HTML `htmlWhitespaceSensitivity: strict` para no alterar el espacio de los `textContent`). ESLint usa solo las reglas recomendadas de `@eslint/js` más `eslint-config-prettier`, con entornos Node, navegador (frontend) y Jest. Se comprueban con `npm run lint` y `npm run formato:comprobar`; las normas escritas están en [estandares.md](../estandares.md). El reformateo masivo se aísla en un commit y se registra en `.git-blame-ignore-revs`.
- **Alternativas:** reglas de ESLint más estrictas o de una guía de estilo externa, descartadas por el ruido que añaden en un código ya escrito; Prettier con el valor por defecto de espacios en HTML, descartado porque cambiaba el texto mostrado.
- **Consecuencias:** toda contribución debe pasar lint y formato; las normas de código salen de `AGENTS.md` y viven en `estandares.md`.
