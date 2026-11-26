# language: es
@UC-09 @critica
Característica: Conciliación diaria

  @UC-09 @critica
  Escenario: Sin diferencias
    Dado que los extractos de ambas SAB están importados
    Cuando ejecuto la conciliación
    Entonces el sistema muestra «Sin diferencias» y habilita el cierre

  @UC-09 @critica
  Escenario: Con diferencia
    Dado que una posición difiere en más de 1 sol
    Cuando ejecuto la conciliación
    Entonces se resalta la fila y se bloquea la publicación del reporte

  @UC-09 @alta
  Escenario: Extracto ilegible
    Dado que el extracto SAB es ilegible
    Cuando ejecuto la conciliación
    Entonces se registra el error y se solicita el reenvío

  @UC-09 @critica @pendiente-externo
  Escenario: Descarga automática del extracto SAB
    # Motivo: requiere credenciales SFTP/API de SAB (SAB_HOST/SAB_USER/SAB_PASSWORD o SAB_API_URL/SAB_API_TOKEN) en el VPS.
    Dado que las credenciales SFTP/API de SAB están configuradas
    Cuando descargo el extracto diario desde SAB
    Entonces el sistema muestra «Sin diferencias» y habilita el cierre
