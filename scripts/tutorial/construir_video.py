from PIL import Image, ImageDraw, ImageFont
import subprocess, os, math

TMP = "scripts/tutorial/work"
SCREENS = "scripts/tutorial/screens"
OUT = "../_Documentos_Sistema/Tutorial_ORION_Interactivo.mp4"
W, H = 1920, 1080
NAVY = (11, 31, 58)
COBALT = (0, 71, 171)
WHITE = (255, 255, 255)
MUTED = (180, 195, 215)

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
  ("public-inicio", "1 · Portada institucional", "Bienvenido a ORIÓN. Desde la portada pública puedes conocer la institución y acceder a la biblioteca educativa, el aviso legal y la agenda de seminarios."),
  ("public-seminarios", "2 · Registro a seminarios", "En la agenda de seminarios puedes inscribirte con tu nombre, correo y consentimiento. El botón se activa solo al aceptar, y nunca se solicitan datos patrimoniales."),
  ("login", "3 · Acceso institucional", "Para entrar a las zonas privadas, pulsa Iniciar sesión y completa el acceso con Google. La verificación de identidad se realiza en el servidor con OAuth dos y PKCE."),
  ("intranet-panel", "4 · Panel de intranet", "El panel de operaciones resume clientes, AUM y rendimiento, muestra los expedientes pendientes y da acceso a Cumplimiento, Operaciones y Documentos."),
  ("intranet-cumplimiento", "5 · Cumplimiento y KYC", "En Cumplimiento registras el expediente KYC con el patrimonio declarado y la fecha. Luego verificas las listas GAFI y OFAC y apruebas o rechazas con un aprobador distinto."),
  ("intranet-operaciones", "6 · Operaciones y conciliación", "En Operaciones importas el extracto SAB en CSV. La carga es idempotente y la tabla compara el PMS contra el custodio, marcando las diferencias críticas."),
  ("intranet-documentos", "7 · Gestor documental", "El gestor documental controla versiones, aprobación por roles internos y descargas mediante enlaces firmados temporales. Cada cambio queda registrado en auditoría."),
  ("extranet-inicio", "8 · Extranet del cliente", "La extranet es el autoservicio del cliente. Muestra únicamente la información de su titularidad, protegida por RLS sobre el client_id y por sesión con MFA."),
  ("extranet-cartera", "9 · Mi cartera", "En Mi cartera el cliente consulta su AUM, el rendimiento compuesto TWR y la distribución de posiciones por instrumento, sin ver datos de otros clientes."),
  ("extranet-estados", "10 · Estados de cuenta", "Los estados de cuenta mensuales aprobados se descargan en PDF con marca de agua del titular. Cada descarga queda registrada con usuario y fecha."),
  ("extranet-pagares", "11 · Mis pagarés", "La pantalla de pagarés muestra principal, interés, retención automática del cinco por ciento PDT cero seis uno siete y fecha de vencimiento. No hay botón de pago: la liquidación es bancaria."),
  ("extranet-soporte", "12 · Soporte", "Si necesitas ayuda, el módulo de soporte permite reportar una incidencia. El ticket queda registrado y un ejecutivo se contacta contigo."),
]

os.makedirs(TMP, exist_ok=True)
segmentos = []

for indice, (imagen, titulo, narracion) in enumerate(slides, 1):
    ruta_img = f"{SCREENS}/{imagen}.png"
    if not os.path.exists(ruta_img):
        print("falta", ruta_img); continue
    # Audio
    audio = f"{TMP}/audio{indice:02d}.aiff"
    texto = f"{TMP}/narr{indice:02d}.txt"
    with open(texto, "w", encoding="utf-8") as f: f.write(narracion)
    subprocess.run(["say", "-v", "Paulina", "-r", "150", "-o", audio, "-f", texto], check=True)
    # Procesar audio: ecualización suave, compresión y normalización a -15 LUFS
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

    # Overlay con título y texto
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.rectangle([0, H - 250, W, H], fill=(*NAVY, 235))
    d.rectangle([0, H - 254, W, H - 250], fill=(*COBALT, 255))
    d.text((70, H - 222), titulo, font=font(42, True), fill=WHITE)
    yy = H - 160
    for linea in wrap(d, narracion, font(30), W - 140)[:3]:
        d.text((70, yy), linea, font=font(30), fill=MUTED)
        yy += 42
    ruta_overlay = f"{TMP}/overlay{indice:02d}.png"
    overlay.save(ruta_overlay)

    salida = f"{TMP}/seg{indice:02d}.mp4"
    filtro = (
        "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,"
        "zoompan=z='min(zoom+0.00018,1.045)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':"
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

with open(f"{TMP}/lista.txt", "w") as f:
    for s in segmentos: f.write(f"file '{os.path.abspath(s)}'\n")

subprocess.run([
    "ffmpeg", "-y", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", f"{TMP}/lista.txt",
    "-c", "copy", "-movflags", "+faststart", OUT,
], check=True)
print("VIDEO FINAL:", OUT, os.path.getsize(OUT), "bytes")
