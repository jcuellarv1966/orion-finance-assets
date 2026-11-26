# language: es
@UC-10 @media
Característica: Publicación de contenido

  @UC-10 @alta
  Escenario: Publicación correcta
    Dado que soy usuario con rol comercial y MFA activo
    Cuando guardo una página con fecha de publicación en el pasado
    Entonces la página aparece en la web pública

  @UC-10 @critica
  Escenario: Contenido prohibido
    Dado que el texto incluye "rentabilidad garantizada"
    Cuando intento publicar
    Entonces el sistema bloquea la publicación y muestra la causa
