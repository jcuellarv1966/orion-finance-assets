# language: es
@UC-04 @critica
Característica: Aprobación de KYC

  @UC-04 @critica
  Escenario: Aprobación conforme
    Dado que el expediente tiene checklist completo y listas verificadas
    Cuando apruebo el expediente con mi cuenta con MFA
    Entonces el cliente queda activo para gestión segregationada
    Y se registran mi usuario, fecha y hora

  @UC-04 @critica
  Escenario: Evidencia incompleta
    Dado que falta la declaración jurada
    Cuando intento aprobar
    Entonces el sistema bloquea la acción y muestra el motivo

  @UC-04 @alta
  Escenario: Rechazo sin motivo
    Dado que el rechazo no tiene motivo
    Cuando registro el rechazo
    Entonces el rechazo es rechazado por falta de motivo

  @UC-04 @critica @pendiente-externo
  Escenario: Aprobación con challenge TOTP real
    # Motivo: requiere un secreto TOTP real inscrito y el challenge de Supabase MFA; no se simula el código.
    Dado que el oficial de cumplimiento debe resolver un challenge TOTP real
    Cuando completo el código TOTP real
    Entonces obtengo una sesión con MFA activo
