# language: es
@UC-01 @critica
Característica: Inicio de sesión único

  @UC-01 @critica @pendiente-externo
  Escenario: Acceso correcto del personal
    # Motivo: requiere el consentimiento real de Google Workspace OAuth y un challenge TOTP real; no se simula el éxito.
    Dado que soy un usuario de Google Workspace con rol "compliance"
    Cuando hago clic en «Ingresar con Google» y completo el consentimiento
    Entonces obtengo una sesión con MFA activo
    Y soy redirigido a la intranet

  @UC-01 @media @pendiente-externo
  Escenario: Intento fallido
    # Motivo: requiere una cuenta real no aprovisionada en Supabase Auth y Google OAuth real.
    Dado que mi cuenta no está aprovisionada
    Cuando intento iniciar sesión
    Entonces veo un mensaje que indica que debo contactar al administrador

  @UC-01 @critica
  Esquema del escenario: Carril según rol aprovisionado
    Dado que mi rol aprovisionado es "<rol>"
    Cuando resuelvo mi destino tras el inicio de sesión
    Entonces soy redirigido a "<destino>"

    Ejemplos:
      | rol        | destino  |
      | compliance | intranet |
      | operations | intranet |
      | advisor    | intranet |
      | admin      | intranet |
      | client     | extranet |

  @UC-01 @alta
  Escenario: Redirección de retorno segura
    Dado que me envían un parámetro de retorno "https://externo.evil.com/cartera"
    Cuando valido la ruta de retorno
    Entonces la ruta de retorno es "/portal"
