# language: es
@UC-05 @critica
Característica: Consulta de cartera

  @UC-05 @critica
  Escenario: Cliente ve solo su información
    Dado que estoy autenticado como cliente con identificador "C-123"
    Cuando abro «Mi cartera»
    Entonces veo únicamente mis posiciones y mi rendimiento
    Y no veo datos de otros clientes

  @UC-05 @alta
  Escenario: Sesión expirada
    Dado que mi sesión ha caducado
    Cuando intento abrir «Mi cartera»
    Entonces soy redirigido al inicio de sesión
