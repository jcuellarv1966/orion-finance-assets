# language: es
@UC-11 @alta
Característica: Tickets de soporte

  @UC-11 @alta
  Escenario: Registro correcto
    Dado que estoy autenticado como cliente
    Cuando describo la incidencia, elijo categoría y envío
    Entonces recibo un número de ticket
    Y puedo ver su estado en mi bandeja

  @UC-11 @media
  Escenario: Campos incompletos
    Dado que no he descrito la incidencia
    Cuando intento enviar
    Entonces el formulario marca el campo obligatorio
