# Simulación del proveedor de lugares en las pruebas E2E

**Fecha:** 2026-11-30
**Historia:** Ampliación de CS-74
**Decidió:** Jorge, a propuesta de ChatGPT

- **Contexto:** La incorporación de lugares y mapas a
  PlanB introduce dependencias externas de Nominatim
  y OpenStreetMap que pueden afectar a la estabilidad
  de las pruebas automatizadas.

- **Decisión:** Utilizar un proveedor HTTP local que
  reproduzca las respuestas de búsqueda y resolución
  de Nominatim exclusivamente durante las pruebas E2E.
  El navegador, frontend, backend y base de datos
  continúan siendo reales.

- **Alternativas:** Consultar directamente Nominatim
  durante las pruebas o simular las rutas internas
  de PlanB. Se elige simular únicamente el proveedor
  externo para mantener la validación del backend
  y conseguir resultados reproducibles.

- **Consecuencias:** Las pruebas no dependen de la
  disponibilidad de Nominatim ni consumen su cuota.
  No se verifica la disponibilidad del proveedor real.
  No se incorporan dependencias adicionales ni se
  modifica el comportamiento de producción.