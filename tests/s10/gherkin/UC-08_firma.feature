# language: es
@UC-08 @alta
Característica: Firma digital de mandatos

  @UC-08 @critica
  Escenario: Firma correcta
    Dado que el mandato tiene las dos aprobaciones internas
    Cuando confirmo mi firma digital
    Entonces el contrato queda firmado con sello de tiempo
    Y recibo una copia en mis documentos

  @UC-08 @alta
  Escenario: Aprobación pendiente
    Dado que falta la aprobación de cumplimiento
    Cuando abro el mandato
    Entonces el botón de firma está deshabilitado con una explicación
