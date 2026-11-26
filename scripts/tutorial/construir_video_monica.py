#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tutorial narrado de ORIÓN con capturas reales y voz femenina Mónica (es_ES)."""

from PIL import Image, ImageDraw, ImageFont
import subprocess, os

TMP = "scripts/tutorial/work_monica"
SCREENS = "scripts/tutorial/screens"
OUT = "../_Documentos_Sistema/Tutorial_ORION_Narrado_Monica.mp4"
W, H = 1920, 1080
NAVY = (11, 31, 58)
COBALT = (0, 71, 171)
WHITE = (255, 255, 255)
MUTED = (198, 211, 228)
VOZ = "Mónica"
RITMO = 150

FONT_B = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
FONT_R = "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"
def font(sz, bold=False): return ImageFont.truetype(FONT_B if bold else FONT_R, sz)

def wrap(draw, texto, fnt, max_w):
    lineas, actual = [], ""
    for palabra in texto.split():
        prueba = (actual + " " + palabra).strip()
        if draw.textbbox((0, 0), prueba, font=fnt)[2] <= max_w:
            actual = prueba
        else:
            if actual: lineas.append(actual)
            actual = palabra
    if actual: lineas.append(actual)
    return lineas

slides = [
  ("public-inicio", "1 · Bienvenida a ORIÓN",
   "Bienvenido a ORIÓN, la plataforma de gestión de inversiones. Desde la portada pública puedes conocer la institución, acceder a la biblioteca educativa, revisar el aviso legal y consultar la agenda de seminarios.",
   "Portada pública · institución, educación, legal y seminarios"),
  ("public-institucional", "2 · Información institucional",
   "En Institucional encontrarás quiénes somos, nuestro objeto social y la sede. Toda la información publicada proviene del contenido aprobado por la institución.",
   "Objeto social y sede desde contenido publicado"),
  ("public-educacion", "3 · Biblioteca educativa",
   "La biblioteca reúne materiales revisados por Cumplimiento. Puedes filtrar por categoría y consultar contenidos formativos, sin recomendaciones de inversión.",
   "Contenido revisado · sin recomendaciones de inversión"),
  ("public-seminarios", "4 · Registro a seminarios",
   "En la agenda puedes inscribirte indicando nombre, correo y consentimiento. El sistema confirma tu cupo o te coloca en lista de espera, y envía el correo de confirmación.",
   "Nombre, correo y consentimiento · cupo o lista de espera"),
  ("public-legal", "5 · Aviso legal",
   "El apartado Legal contiene el aviso, la privacidad y el canal de reclamaciones. Consulta siempre la versión vigente antes de realizar cualquier gestión.",
   "Aviso, privacidad y reclamaciones"),
  ("login", "6 · Acceso seguro",
   "Para ingresar, pulsa Iniciar sesión y completa el acceso con Google. El sistema verifica tu identidad en el servidor, aplica tu rol y solicita el segundo factor cuando es obligatorio.",
   "Google OAuth con PKCE y verificación en servidor"),
  ("intranet-panel", "7 · Panel de intranet",
   "El panel resume clientes, patrimonio bajo gestión y rendimiento medio. También muestra los expedientes pendientes y los accesos a Cumplimiento, Operaciones y Documentos.",
   "Clientes, AUM, TWR y expedientes pendientes"),
  ("intranet-cumplimiento", "8 · KYC y cumplimiento",
   "En Cumplimiento registras el expediente del cliente con su declaración patrimonial y su fecha. Verificas las listas GAFI y OFAC, y aprobas o rechazas con un aprobador distinto.",
   "Alta KYC · GAFI y OFAC · aprobador distinto"),
  ("intranet-operaciones", "9 · Operaciones y conciliación",
   "En Operaciones importas el extracto del custodio en formato CSV. La carga es idempotente; la pantalla compara el portafolio interno contra el extracto y resalta las diferencias críticas.",
   "Importación CSV idempotente y conciliación diaria"),
  ("intranet-documentos", "10 · Gestor documental",
   "El gestor documental controla versiones, aprobación por roles internos y descargas mediante enlaces firmados temporales. Cada alta o aprobación queda registrada en auditoría.",
   "Versiones, aprobación y enlaces firmados"),
  ("intranet-tesoreria", "11 · Tesorería",
   "Tesorería muestra los pagarés que vencen en los próximos quince días, con principal, interés y retención. La liquidación se realiza por transferencia bancaria fuera de la plataforma.",
   "Vencimientos a 15 días · retención del 5 por ciento"),
  ("extranet-inicio", "12 · Extranet del cliente",
   "La extranet es el autoservicio del cliente. Muestra únicamente la información de su titularidad, protegida por seguridad a nivel de fila y por sesión con segundo factor.",
   "Autoservicio con RLS por cliente y MFA"),
  ("extranet-cartera", "13 · Mi cartera",
   "En Mi cartera el cliente consulta su patrimonio, el rendimiento compuesto y la distribución por instrumento. Nunca podrá ver posiciones de otros clientes.",
   "AUM, TWR compuesto y distribución por instrumento"),
  ("extranet-estados", "14 · Estados de cuenta",
   "Los estados mensuales aprobados se descargan en PDF con marca de agua del titular. Cada descarga queda registrada con usuario y fecha.",
   "PDF aprobado con marca de agua y auditoría"),
  ("extranet-documentos", "15 · Documentos del cliente",
   "En Documentos el cliente encuentra sus archivos disponibles y puede abrir enlaces firmados de acceso temporal. No hay URLs públicas ni exposición de datos ajenos.",
   "Enlaces firmados temporales · sin URLs públicas"),
  ("extranet-pagares", "16 · Mis pagarés",
   "La pantalla de pagarés muestra principal, interés, retención automática del cinco por ciento y fecha de vencimiento. No existe botón de pago: la operación se liquida fuera de la plataforma.",
   "Interés, retención PDT 0617 y sin botón de pago"),
  ("extranet-firma", "17 · Firma de mandato",
   "En Firma el titular revisa el mandato y lo firma digitalmente. La acción exige segundo factor y actualiza el estado del documento de forma auditada.",
   "Firma digital con MFA y registro en auditoría"),
  ("extranet-soporte", "18 · Soporte y cierre",
   "Si necesitas ayuda, el módulo de soporte permite reportar una incidencia. El ticket queda registrado y el equipo designado realiza el seguimiento. Gracias por usar ORIÓN.",
   "Tickets de soporte y seguimiento · gracias por usar ORIÓN"),
]

os.makedirs(TMP, exist_ok=True)
segmentos = []

for indice, (imagen, titulo, narracion, subtitulo) in enumerate(slides, 1):
    ruta_img = f"{SCREENS}/{imagen}.png"
    if not os.path.exists(ruta_img):
        print("falta", ruta_img)
        continue

    audio = f"{TMP}/audio{indice:02d}.aiff"
    texto = f"{TMP}/narr{indice:02d}.txt"
    with open(texto, "w", encoding="utf-8") as f:
        f.write(narracion)
    subprocess.run(["say", "-v", VOZ, "-r", str(RITMO), "-o", audio, "-f", texto], check=True)

    audio_proc = f"{TMP}/audio{indice:02d}_proc.wav"
    filtro_audio = (
        "highpass=f=80,lowpass=f=9000,"
        "acompressor=threshold=-20dB:ratio=3:attack=20:release=250,"
        "loudnorm=I=-14:TP=-2:LRA=9"
    )
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", audio,
        "-af", filtro_audio, "-ar", "48000", "-c:a", "pcm_s16le", audio_proc,
    ], check=True)

    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.rectangle([0, H - 260, W, H], fill=(*NAVY, 238))
    d.rectangle([0, H - 264, W, H - 260], fill=(*COBALT, 255))
    d.text((70, H - 232), titulo, font=font(42, True), fill=WHITE)
    yy = H - 164
    for linea in wrap(d, subtitulo, font(30), W - 140)[:3]:
        d.text((70, yy), linea, font=font(30), fill=MUTED)
        yy += 42
    ruta_overlay = f"{TMP}/overlay{indice:02d}.png"
    overlay.save(ruta_overlay)

    salida = f"{TMP}/seg{indice:02d}.mp4"
    filtro = (
        "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,"
        "zoompan=z='min(zoom+0.00016,1.04)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':"
        "d=1:s=1920x1080:fps=30,format=yuv420p[v];"
        "[v][1:v]overlay=0:0:format=auto[vout]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-loop", "1", "-framerate", "30", "-i", ruta_img,
        "-i", ruta_overlay, "-i", audio_proc,
        "-filter_complex", filtro,
        "-map", "[vout]", "-map", "2:a",
        "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-shortest", "-movflags", "+faststart", salida,
    ], check=True)
    segmentos.append(salida)
    print("segmento", indice, "listo")

with open(f"{TMP}/lista.txt", "w", encoding="utf-8") as f:
    for s in segmentos:
        f.write(f"file '{os.path.abspath(s)}'\n")

subprocess.run([
    "ffmpeg", "-y", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", f"{TMP}/lista.txt",
    "-c", "copy", "-movflags", "+faststart", OUT,
], check=True)
print("VIDEO FINAL:", OUT, os.path.getsize(OUT), "bytes")
