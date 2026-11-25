/** Generador mínimo de PDF (Helvetica/WinAnsi) para estados de cuenta.
 *  Evita dependencias externas y estampa una marca de agua con la identidad
 *  del titular y el periodo, tal como exige UC-06. */

export type DatosEstadoCuenta = {
  cliente: string;
  periodo: string;
  aum: string;
  twr: string;
  instrumentos: number;
  emitido: string;
};

function escapar(texto: string): string {
  return texto
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[\r\n\t]/g, " ");
}

export function generarPdfEstadoDeCuenta(datos: DatosEstadoCuenta): Buffer {
  const lineas = [
    "ORION · Gestion de Inversiones y Patrimonio",
    `ESTADO DE CUENTA · ${datos.periodo}`,
    `Titular: ${datos.cliente}`,
    `AUM: ${datos.aum}`,
    `Rentabilidad (TWR): ${datos.twr}`,
    `Instrumentos: ${datos.instrumentos}`,
    `Emitido: ${datos.emitido}`,
    "",
    "Confidencial · Uso exclusivo del titular. Solo fines informativos.",
  ];

  let contenido = "BT\n/F1 16 Tf\n50 760 Td\n";
  contenido += `(${escapar(lineas[0])}) Tj\n`;
  contenido += "/F1 11 Tf\n";
  for (const linea of lineas.slice(1)) {
    contenido += `0 -22 Td\n(${escapar(linea)}) Tj\n`;
  }
  contenido += "ET\n";
  contenido +=
    "BT\n/F1 9 Tf\n0.75 g\n120 420 Td\n" +
    `(${escapar(`MARCA DE AGUA · ${datos.cliente} · ${datos.periodo}`)}) Tj\nET\n`;

  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] " +
      "/Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${Buffer.byteLength(contenido, "latin1")} >>\nstream\n${contenido}endstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ];

  let pdf = "%PDF-1.4\n";
  const desplazamientos: number[] = [];
  for (let i = 0; i < objetos.length; i++) {
    desplazamientos.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${objetos[i]}\nendobj\n`;
  }

  const inicioXref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const desplazamiento of desplazamientos) {
    pdf += `${String(desplazamiento).padStart(10, "0")} 00000 n \n`;
  }
  pdf +=
    `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\n` +
    `startxref\n${inicioXref}\n%%EOF`;

  return Buffer.from(pdf, "latin1");
}
