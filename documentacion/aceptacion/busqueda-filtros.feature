# language: es

@e2e
Característica: Búsqueda de planes con filtros

  Como usuario registrado
  Quiero filtrar los planes disponibles
  Para encontrar experiencias adaptadas a mis preferencias

  @CS-10 @CS-74
  Escenario: Buscar planes combinando varios filtros
    Dado que Ana abre la página de inicio de sesión
    Cuando introduce sus credenciales correctamente
    Entonces accede a la página de bienvenida
    Dado que existen cinco planes con distintas características
    Cuando Ana busca los planes de prueba
    Y selecciona Madrid y la categoría Cultura
    Y establece un presupuesto máximo de 20 euros
    Y establece una duración máxima de 120 minutos
    Entonces solo aparece el plan que cumple todos los filtros
    Y los filtros se conservan al recargar
    Cuando Ana reduce el presupuesto a 5 euros
    Entonces se muestra un aviso de ausencia de resultados
    Cuando Ana limpia los filtros
    Entonces vuelven a aparecer los cinco planes