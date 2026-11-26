# language: es
@UC-03 @critica
Característica: Alta de expediente KYC

  @UC-03 @critica
  Escenario: Registro correcto
    Dado que soy ejecutivo comercial autenticado con MFA
    Cuando cargo identidad, domicilio y declaración jurada y guardo el expediente
    Entonces el expediente queda en estado «En revisión»
    Y el oficial de cumplimiento recibe una notificación

  @UC-03 @critica
  Escenario: Patrimonio insuficiente para pagaré
    Dado que el patrimonio declarado es menor a 500000 soles
    Cuando guardo el expediente
    Entonces se muestra la advertencia «No apto para pagaré corporativo»

  @UC-03 @alta
  Escenario: Formato de evidencia no permitido
    Dado que el archivo no tiene un formato permitido
    Cuando cargo identidad, domicilio y declaración jurada y guardo el expediente
    Entonces el archivo es rechazado
