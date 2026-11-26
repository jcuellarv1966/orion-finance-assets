# language: es
@UC-07 @critica
Característica: Consulta de pagarés

  @UC-07 @critica
  Escenario: Detalle del pagaré
    Dado que tengo un pagaré vigente por 10000 soles al 11.50% TEA
    Cuando abro el detalle
    Entonces veo intereses de 1150 soles y retención de 57.50 soles
    Y no veo ningún botón para pagar o transferir

  @UC-07 @media
  Escenario: Sin pagarés
    Dado que no he suscrito pagarés
    Cuando abro «Mis pagarés»
    Entonces veo un mensaje informativo sin opciones de contratación

  @UC-07 @critica
  Esquema del escenario: Retención PDT 0617 por capital
    Dado que un pagaré tiene capital de <capital> soles y TEA de <tea> por ciento
    Cuando calculo su retención
    Entonces la retención es de <retencion> soles

    Ejemplos:
      | capital | tea   | retencion |
      | 10000   | 11.50 | 57.5      |
      | 5000    | 11.50 | 28.75     |
      | 20000   | 11.50 | 115       |
