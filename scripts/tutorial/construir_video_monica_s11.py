#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tutorial narrado de ORIÓN · edición Sprint 11 (voz Mónica, es_ES).

Reutiliza las 17 diapositivas originales, actualiza las cuatro de S10 con el
estado final (v14, 180 pruebas, CSP con nonce) y añade cuatro de S11 con la
ejecución operativa. Genera el MP4 y un JSON de capítulos con tiempos reales.
"""

from PIL import Image, ImageDraw, ImageFont
import ast
import json
import os
import re
import subprocess

TMP = "scripts/tutorial/work_monica_s11"
SCREENS = "scripts/tutorial/screens"
OUT = "docs/evidencia/Tutorial_ORION_Narrado_Monica_S11.mp4"
CAPITULOS = "docs/evidencia/tutorial_s11_capitulos.json"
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


def fondo(nombre, etiqueta, titulo, viñetas):
    img = Image.new("RGB", (W, H), NAVY)
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(
            int(NAVY[0] + (COBALT[0] - NAVY[0]) * t * 0.65),
            int(NAVY[1] + (COBALT[1] - NAVY[1]) * t * 0.65),
            int(NAVY[2] + (COBALT[2] - NAVY[2]) * t * 0.65),
        ))
    ancho = 210 + len(etiqueta) * 16
    d.rounded_rectangle((90, 90, ancho, 170), radius=24, fill=COBALT)
    d.text((120, 108), etiqueta, font=font(42, True), fill=WHITE)
    d.text((92, 215), titulo, font=font(62, True), fill=WHITE)
    d.line([(92, 310), (1820, 310)], fill=MUTED, width=3)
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


with open(ORIGINAL, encoding="utf-8") as f:
    codigo = f.read()
coincidencia = re.search(r"slides = (\[.*?\n\])", codigo, re.S)
if not coincidencia:
    raise SystemExit("No se pudo leer la lista de diapositivas original")
base = ast.literal_eval(coincidencia.group(1))

s10 = [
    ("s11-seguridad", "18 · Seguridad reforzada",
     "En el Sprint 10 revisamos los riesgos OWASP 2025. La política de contenido usa un nonce por petición, sin instrucciones en línea ni evaluación de código en producción. La seguridad a nivel de fila sigue activa en las veinte tablas y el segundo factor es obligatorio.",
     "CSP con nonce · sin unsafe-inline/eval · RLS 20/20 · MFA"),
    ("s11-accesibilidad", "19 · Accesibilidad verificada",
     "La accesibilidad conforme a WCAG 2.2 quedó verificada conLighthouse cien sobre cien en tres rutas, axe sin violaciones, recorrido por teclado con foco visible y adaptedición a quince, veinte y veinticinco por ciento de ancho.",
     "Lighthouse 100/100 · axe 0 violaciones · reflow 256-640 px"),
    ("s11-calidad", "20 · Calidad automatizada",
     "Los doce casos de uso tienen escenarios Gherkin. Con las nuevas pruebas de accesibilidad el total es ciento setenta y cuatro pruebas aprobadas y seis omitidas por credenciales externas. Las reglas de negocio están cubiertas al ciento por ciento en sentencias.",
     "12 features · 41 escenarios · 174 pruebas · 6 omitidas"),
    ("s11-entrega", "21 · Rendimiento y entrega",
     "La prueba de carga con ochenta y tres clientes y veintiséis concurrentes terminó con percentil noventa y cinco de novecientos setenta y tres milisegundos y cero errores. Publicamos la imagen de producción versión catorce con el marcador Sprint 10.",
     "p95 973 ms · 0 errores · orion-web:v14 · health S10"),
]

s11 = [
    ("s11-operaciones", "22 · Operaciones S11",
     "El Sprint 11 centralizó las alertas en un registro con tarea programada cada cinco minutos, cifró los respaldos y verificó una restauración aislada con recuentos idénticos a producción. También registramos las veintidós migraciones con su hash.",
     "Alertas cada 5 min · backup AES-256 · restore aislado · 22 migraciones"),
    ("s11-seguridad-entrega", "23 · Seguridad y despliegue",
     "Fijamos las variables de autenticación de doble factor y recreamos el contenedor de identidad. El contenedor de la aplicación se reconstruyó con la imagen catorce, conservando la versión trece para retroceso, con cabeceras de seguridad reforzadas.",
     "GOTRUE_MFA_TOTP_* · auth healthy · v14 · v13 para rollback"),
    ("s11-pendientes", "24 · Lo que queda pendiente",
     "Sigue pendiente el suministro de credenciales de CRM, SAB, ERP y SUNAT para ejecutar los seis escenarios omitidos. También falta la escucha con lector de pantalla, la aprobación de los documentos de gobernanza y confirmar el factor TOTP del usuario.",
     "6 escenarios por credenciales · VoiceOver/NVDA · gobernanza · TOTP"),
]

cierre = base[-1]
cierre = (cierre[0], "25 · Cierre",
          cierre[2] + " Con los avances de los sprints diez y once la plataforma queda lista para la versión uno, pendiente solo de las credenciales externas y las verificaciones humanas.",
          "Soporte y seguimiento · gracias por usar ORIÓN")
slides = base[:-1] + s10 + s11 + [cierre]

fondo("s11-seguridad", "SPRINT 10", "18 · Seguridad reforzada", [
    "CSP con nonce por petición en producción",
    "Sin unsafe-inline ni unsafe-eval en script-src",
    "RLS en 20/20 tablas · segundo factor activo",
])
fondo("s11-accesibilidad", "SPRINT 10", "19 · Accesibilidad verificada", [
    "Lighthouse 100/100 en tres rutas públicas",
    "axe, teclado y forced-colors sin violaciones",
    "Reflow correcto hasta 256 px de ancho",
])
fondo("s11-calidad", "SPRINT 10", "20 · Calidad automatizada", [
    "12 features Gherkin · 41 escenarios",
    "174 pruebas aprobadas + 6 omitidas",
    "Reglas de negocio: 100% en sentencias",
])
fondo("s11-entrega", "SPRINT 10", "21 · Rendimiento y entrega", [
    "83 clientes · 26 concurrentes · p95 973 ms",
    "Imagen orion-web:v14 desplegada",
    "Health con marcador Sprint 10",
])
fondo("s11-operaciones", "SPRINT 11", "22 · Operaciones S11", [
    "Alertas centralizadas y cron cada 5 minutos",
    "Backup cifrado y restauración aislada verificada",
    "22 migraciones registradas con SHA-256",
])
fondo("s11-seguridad-entrega", "SPRINT 11", "23 · Seguridad y despliegue", [
    "Variables MFA explícitas y auth healthy",
    "orion-web:v14 con v13 para rollback",
    "CSP con nonce sinunsafe-inline/eval",
])
fondo("s11-pendientes", "SPRINT 11", "24 · Lo que queda pendiente", [
    "Credenciales CRM, SAB, ERP y SUNAT",
    "Escucha con VoiceOver/NVDA y gobernanza",
    "Confirmación del factor TOTP del usuario",
])

os.makedirs(TMP, exist_ok=True)
segmentos = []
capitulos = []
acumulado = 0.0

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

    duracion = float(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=nw=1:nk=1", salida,
    ]).decode().strip())
    capitulos.append({
        "t": round(acumulado, 2),
        "title": titulo,
        "d": subtitulo,
    })
    acumulado += duracion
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

duracion_total = float(subprocess.check_output([
    "ffprobe", "-v", "error", "-show_entries", "format=duration",
    "-of", "default=nw=1:nk=1", OUT,
]).decode().strip())
with open(CAPITULOS, "w", encoding="utf-8") as f:
    json.dump({"duracion": round(duracion_total, 2), "capitulos": capitulos}, f, ensure_ascii=False, indent=2)

print("VIDEO FINAL:", OUT, os.path.getsize(OUT), "bytes")
print("DURACION:", round(duracion_total, 2), "s")
