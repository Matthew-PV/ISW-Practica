# language: es

@e2e
Característica: Publicación de planes con lugares

  Como usuario registrado
  Quiero añadir lugares a mis planes
  Para compartir recorridos y recomendaciones

  @CS-49 @CS-50 @CS-74
  Escenario: Publicar un plan con dos lugares
    Dado que Ana abre la página de inicio de sesión
    Cuando introduce sus credenciales correctamente
    Entonces accede a la página de bienvenida
    Y puede acceder a sus planes
    Cuando prepara un nuevo plan cultural en Madrid
    Y busca y añade dos lugares al plan
    Y escribe una nota para cada lugar
    Y publica el plan con lugares
    Entonces puede consultar los lugares y sus notas
    Y los lugares permanecen guardados al recargar