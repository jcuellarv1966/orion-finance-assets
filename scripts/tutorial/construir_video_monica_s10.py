#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tutorial narrado de ORIÓN · edición Sprint 10 (voz Mónica, es_ES).

Reutiliza las 17 primeras diapositivas del tutorial original, inserta cuatro
diapositivas de calidad y seguridad (S10) y deja el cierre al final.
El video original se conserva; este script genera un archivo nuevo.
"""

from PIL import Image, ImageDraw, ImageFont
import ast
import os
import re
import subprocess

TMP = "scripts/tutorial/work_monica_s10"
SCREENS = "scripts/tutorial/screens"
OUT = "../_Documentos_Sistema/Tutorial_ORION_Narrado_Monica_S10.mp4"
ORIGINAL = "scripts/tutorial/construir_video_monica.py"
W, H = 1920, 1080
NAVY = (11, 31, 58)
COBALT = (0, 71, 171)
WHITE = (255, 255, 255)
MUTED = (198, 211, 228)
VOZ = "Mónica"
RITMO = 150

FONT_B = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
FONT_R = "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"


def font(sz, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT_R, sz)


def wrap(draw, texto, fnt, max_w):
    lineas, actual = [], ""
    for palabra in texto.split():
        prueba = (actual + " " + palabra).strip()
        if draw.textbbox((0, 0), prueba, font=fnt)[2] <= max_w:
            actual = prueba
        else:
            if actual:
                lineas.append(actual)
            actual = palabra
    if actual:
        lineas.append(actual)
    return lineas


def fondo_s10(nombre, titulo, viñetas):
    """Fondo cobalto para las diapositivas del Sprint 10."""
    img = Image.new("RGB", (W, H), NAVY)
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        color = (int(NAVY[0] + (COBALT[0] - NAVY[0]) * t * 0.65),
                 int(NAVY[1] + (COBALT[1] - NAVY[1]) * t * 0.65),
                 int(NAVY[2] + (COBALT[2] - NAVY[2]) * t * 0.65))
        d.line([(0, y), (W, y)], fill=color)
    d.rounded_rectangle((90, 90, 520, 170), radius=24, fill=COBALT)
    d.text((125, 108), "SPRINT 10", font=font(42, True), fill=WHITE)
    d.text((92, 215), titulo, font=font(62, True), fill=WHITE)
    d.line([(92, 310), (1820, 310)], fill=(*MUTED,), width=3)
    yy = 370
    for viñeta in viñetas:
        d.ellipse((100, yy + 14, 124, yy + 38), fill=(120, 200, 255))
        for linea in wrap(d, viñeta, font(38), 1600)[:2]:
            d.text((150, yy), linea, font=font(38), fill=WHITE)
            yy += 50
        yy += 50
    ruta = f"{SCREENS}/{nombre}.png"
    img.save(ruta)
    return ruta


# Diapositivas originales: se leen del script canónico para no duplicar textos.
with open(ORIGINAL, encoding="utf-8") as f:
    codigo = f.read()
coincidencia = re.search(r"slides = (\[.*?\n\])", codigo, re.S)
if not coincidencia:
    raise SystemExit("No se pudo leer la lista de diapositivas original")
base = ast.literal_eval(coincidencia.group(1))

s10 = [
    ("s10-seguridad", "18 · Seguridad reforzada",
     "En el Sprint 10 revisamos las diez principales riesgos de OWASP 2025. La plataforma incorpora una política de contenido y permisos del navegador, mantiene la seguridad a nivel de fila en las veinte tablas y exige segundo factor en las operaciones críticas.",
     "OWASP 2025 · CSP y Permissions-Policy · RLS en 20/20 tablas · MFA"),
    ("s10-accesibilidad", "19 · Accesibilidad",
     "También mejoramos la accesibilidad conforme a WCAG 2.2: mayor contraste, foco visible, etiquetas claras y tablas con encabezados. Las pruebas automatizadas pasan y el recorrido queda preparado para la validación manual.",
     "Contraste 5,15:1 · foco visible · skip link · 24 pruebas en verde"),
    ("s10-calidad", "20 · Calidad automatizada",
     "Los doce casos de uso cuentan con escenarios Gherkin. Las pruebas de extremo a extremo cubren KYC, pagarés y estados de cuenta sin acceso cruzado, y las reglas de negocio están cubiertas al ciento por ciento en sentencias.",
     "12 features · 41 escenarios · 10 pruebas E2E · 169 pruebas en verde"),
    ("s10-entrega", "21 · Rendimiento y entrega",
     "La prueba de carga con ochenta y tres clientes y veintiséis concurrentes terminó en menos de un segundo en el percentil noventa y cinco, sin errores. Publicamos la imagen de producción versión trece y el informe de calidad del Sprint 10.",
     "p95 973 ms · 0 errores · orion-web:v13 · informe de calidad"),
]

fondo_s10("s10-seguridad", "18 · Seguridad reforzada", [
    "OWASP Top 10 2025 revisado en producción",
    "CSP y Permissions-Policy en todas las respuestas",
    "RLS en 20/20 tablas · segundo factor activo",
])
fondo_s10("s10-accesibilidad", "19 · Accesibilidad", [
    "WCAG 2.2 · contraste mínimo 5,15:1",
    "Foco visible, skip link y tablas etiquetadas",
    "24 pruebas automatizadas en verde",
])
fondo_s10("s10-calidad", "20 · Calidad automatizada", [
    "12 features Gherkin · 41 escenarios",
    "E2E de KYC, pagarés y reportes sin acceso cruzado",
    "Reglas de negocio: 100% en sentencias",
])
fondo_s10("s10-entrega", "21 · Rendimiento y entrega", [
    "83 clientes · 26 concurrentes · p95 973 ms",
    "Imagen orion-web:v13 desplegada",
    "Informe de calidad publicado",
])

cierre = base[-1]
cierre = (cierre[0], "22 · Cierre",
          cierre[2] + " El siguiente paso es el Sprint 11, con hardening, respaldos y release 1.0.",
          "Tickets de soporte y seguimiento · gracias por usar ORIÓN")
slides = base[:-1] + s10 + [cierre]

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
    print("segmento", indice, "de", len(slides), "listo", flush=True)

with open(f"{TMP}/lista.txt", "w", encoding="utf-8") as f:
    for s in segmentos:
        f.write(f"file '{os.path.abspath(s)}'\n")

subprocess.run([
    "ffmpeg", "-y", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", f"{TMP}/lista.txt",
    "-c", "copy", "-movflags", "+faststart", OUT,
], check=True)
print("VIDEO FINAL:", OUT, os.path.getsize(OUT), "bytes")
