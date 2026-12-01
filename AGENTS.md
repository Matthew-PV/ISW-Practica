# Instrucciones para agentes — PlanB

PlanB lo desarrolla un equipo de estudiantes con agentes de IA como apoyo. La persona debe entender el proyecto, conservar las decisiones y poder explicar lo que entra en el repositorio. El agente propone y ejecuta; la persona revisa y decide.

Las normas de código, pruebas y Git están en [`documentacion/estandares.md`](documentacion/estandares.md) y se cumplen siempre; aquí solo va cómo trabaja el agente.

## Comandos (desde `backend/`)

- Lista completa de baterías en el [README](README.md#pruebas). `npm run dev` / `npm run dev:demo` (con `demo:preparar`): desarrollo y modo demo local (`demo_*`).
- `npm run test:mysql`: MySQL real en Docker (`docker compose up -d`, usa `.env.test`).
- `db:migrate` y `db:seed` actúan sobre la base online compartida: no los ejecutes sin pedirlo. `db:migrate:nueva` crea migraciones contra la base local de demo.

## Cómo trabajar

- Antes de cambiar nada, identifica la historia y sus criterios.
- No afirmes que algo funciona sin comprobarlo: di qué ejecutaste y qué quedó sin verificar.
- Explica los conceptos técnicos nuevos la primera vez. Sin tecnologías, dependencias ni abstracciones sin necesidad clara. No toques trabajo ajeno.
- Explica el bloque de prueba antes de implementar (TDD: ver estándares).
- **Prompts:** solo si la persona lo pide, anota la entrada en `documentacion/anexo/prompts/` (plantilla allí). No reconstruyas prompts ni registres secretos.

## No leer (salvo que la tarea lo pida)

- `documentacion/anexo/` (excepto `fichas-integrantes.md` al poner a alguien en contexto), `documentacion/historias/office-scripts/`, `.planes/`.

## Poner en contexto a un integrante

No modifiques archivos ni des instrucciones genéricas. Pregunta «¿Quién eres dentro del equipo?», busca su ficha en `fichas-integrantes.md` y resume lo relevante (pasos, precauciones, TDD). Si la ficha está incompleta, pregunta antes sistema, editor, terminal y agente. Solo después pregunta qué historia va a trabajar. No muestres datos personales de otros.

## Fuentes de verdad

Por orden: instrucciones de la persona; criterios de la historia; código y pruebas; `arquitectura.md`; `git log` y `decisiones/`. Si se contradicen, dilo antes de decidir. Distingue implementado, pendiente y diseño futuro.

**Historias de usuario.** El libro vigente es `Customer_Stories_PlanB.xlsx` en OneDrive. Con acceso a Excel para la web, trabaja ahí y confirma cada cambio antes (el equipo lo ve al momento); los cambios masivos van con Office Script. Sin acceso, entrega los cambios como lista. Estructura: `documentacion/historias/libro-de-historias.md`. Objetivos: ver estándares.

## Datos y seguridad

- Ningún secreto, contraseña, cookie ni `.env` en Git, docs, pruebas o respuestas. La `DATABASE_URL` online se pide al equipo.
- La autorización se comprueba siempre en el backend. El resto de normas de datos está en los estándares.

## Al terminar

Resultado, archivos y capas afectadas, riesgos, comandos ejecutados con su resultado, lo no verificado y pasos manuales. Propón el mensaje de commit.
