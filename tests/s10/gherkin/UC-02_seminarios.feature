# language: es
@UC-02 @media
Característica: Registro a seminarios

  @UC-02 @critica @pendiente-externo
  Escenario: Inscripción correcta
    # Motivo: requiere CRM_API_URL/CRM_API_TOKEN y SMTP_PASS reales para la confirmación; no se simula el envío.
    Dado que existe un seminario publicado con cupos disponibles
    Cuando completo nombre y correo, acepto la privacidad y envío el formulario
    Entonces veo la confirmación de inscripción
    Y recibo un correo con los detalles del evento

  @UC-02 @alta
  Escenario: Consentimiento incompleto
    Dado que no he aceptado la política de privacidad
    Cuando intento enviar el formulario
    Entonces el botón permanece deshabilitado

  @UC-02 @media
  Escenario: Lista de espera sin cupo
    Dado que el seminario está completo
    Cuando completo nombre y correo, acepto la privacidad y envío el formulario
    Entonces veo la lista de espera

  @UC-02 @alta
  Escenario: Solo datos no patrimoniales
    Dado que existe un seminario publicado con cupos disponibles
    Cuando completo nombre y correo, acepto la privacidad y envío el formulario
    Entonces el registro no solicita datos patrimoniales
