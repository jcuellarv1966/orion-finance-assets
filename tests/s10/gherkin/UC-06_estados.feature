# language: es
@UC-06 @alta
Característica: Descarga de estados de cuenta

  @UC-06 @alta
  Escenario: Descarga correcta
    Dado que el cierre de octubre está aprobado
    Cuando selecciono octubre y pulso «Descargar PDF»
    Entonces obtengo el documento con marca de agua
    Y se registra la descarga en auditoría

  @UC-06 @media
  Escenario: Reporte no aprobado
    Dado que el cierre de noviembre está pendiente
    Cuando abro la lista de periodos
    Entonces no veo opción de descarga para noviembre
