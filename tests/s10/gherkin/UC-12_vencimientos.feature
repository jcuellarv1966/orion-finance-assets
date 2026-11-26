# language: es
@UC-12 @alta
Característica: Vencimientos de pagarés

  @UC-12 @critica
  Escenario: Aviso oportuno
    Dado que un pagaré vence en 15 días
    Cuando se ejecuta la tarea diaria
    Entonces se envía el aviso al inversionista
    Y se registra el evento en auditoría

  @UC-12 @media
  Escenario: Sin vencimientos
    Dado que no hay pagarés próximos a vencer
    Cuando abro la vista de vencimientos
    Entonces veo un estado vacío informativo

  @UC-12 @critica @pendiente-externo
  Escenario: Asiento ERP y comprobante SUNAT
    # Motivo: requiere ERP_API_URL/ERP_API_TOKEN y SUNAT_API_URL/SUNAT_API_TOKEN/SUNAT_RUC reales; no se simula el envío.
    Dado que los tokens de ERP y SUNAT están configurados
    Cuando publico el asiento y el comprobante
    Entonces se registra el evento en auditoría
