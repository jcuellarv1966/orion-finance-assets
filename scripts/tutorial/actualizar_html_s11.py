#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Genera el HTML interactivo de la edición S11 a partir del de S10."""

import json
import re

FUENTE = "../_Documentos_Sistema/Tutorial_ORION_S10_Interactivo.html"
CAPITULOS = "docs/evidencia/tutorial_s11_capitulos.json"
SALIDA = "docs/evidencia/Tutorial_ORION_S11_Interactivo.html"

with open(CAPITULOS, encoding="utf-8") as f:
    datos = json.load(f)
caps = datos["capitulos"]
dur = datos["duracion"]


def fmt(segundos):
    return f"{int(segundos)//60}:{int(segundos)%60:02d}"


mmss = fmt(dur)


def esc(s):
    return s.replace("\\", "\\\\").replace("'", "\\'")


lineas = []
for c in caps:
    lineas.append(f"  {{t:{c['t']},title:'{esc(c['title'])}',d:'{esc(c['d'])}'}},")
bloque = "const capitulos = [\n" + "\n".join(lineas) + "\n];"

with open(FUENTE, encoding="utf-8") as f:
    html = f.read()

html = html.replace("<title>ORIÓN · Tutorial interactivo Sprint 10</title>",
                    "<title>ORIÓN · Tutorial interactivo Sprint 11</title>")
html = html.replace("Video tutorial narrado (22 capítulos, 4:05)",
                    f"Video tutorial narrado ({len(caps)} capítulos, {mmss})")
html = html.replace("src=\"Tutorial_ORION_Narrado_Monica_S10.mp4\"",
                    "src=\"Tutorial_ORION_Narrado_Monica_S11.mp4\"")
html = html.replace("poster=\"Tutorial_ORION_S10_poster.png\"",
                    "poster=\"Tutorial_ORION_S11_poster.png\"")
html = html.replace('id="irS10" type="button">Ver bloque S10 (desde 2:52)"',
                    f'id="irS11" type="button">Ver bloque S11 (desde {fmt(caps[21]["t"])})"')
html = html.replace("irS10", "irS11")
html = html.replace("0:00 / 4:05", f"0:00 / {mmss}")
html = html.replace(f"t / 245.26", f"t / {dur}")
html = html.replace("` / 4:05`", f"` / {mmss}`")
html = html.replace(".capitulo.s10 .t::after{content:\" S10\"", ".capitulo.s11 .t::after{content:\" S11\"")
html = html.replace("i >= 17 && i <= 20 ? ' s10'", "i >= 17 && i <= 23 ? ' s11'")

html = re.sub(r"const capitulos = \[.*?\];", bloque, html, count=1, flags=re.S)

t17, t18, t19, t20, t21, t24 = (caps[i]["t"] for i in (17, 18, 19, 20, 21, 24))
fase = (
    f"const fase = t < {t17} ? -1 : t < {t18} ? 0 : t < {t19} ? 1 : "
    f"t < {t20} ? 2 : t < {t21} ? 3 : t < {t24} ? 4 : 5;"
)
html = re.sub(r"const fase = [^\n]+", fase, html, count=1)
html = re.sub(
    r"document\.getElementById\('irS11'\)\.addEventListener\('click', \(\) => \{\s*video\.currentTime = [0-9.]+; video\.play\(\)\.catch\(\(\)=>\{\}\);\s*\}\);",
    "document.getElementById('irS11').addEventListener('click', () => {\n  video.currentTime = capitulos[21].t; video.play().catch(()=>{});\n});",
    html,
    count=1,
)

for viejo, nuevo in [
    ("data-paso=\"0\">Seguridad", "data-paso=\"0\">CSP nonce"),
    ("data-paso=\"1\">RLS", "data-paso=\"1\">Accesibilidad"),
    ("data-paso=\"2\">Gherkin", "data-paso=\"2\">Gherkin"),
    ("data-paso=\"3\">Accesibilidad", "data-paso=\"3\">Carga"),
    ("data-paso=\"4\">Carga", "data-paso=\"4\">S11 operaciones"),
    ("data-paso=\"5\">Entrega v13", "data-paso=\"5\">Entrega v14"),
]:
    html = html.replace(viejo, nuevo)

html = re.sub(
    r'<div class="pie">.*?</div>',
    '<div class="pie">\n'
    '  <a href="Informe_de_Ejecucion_del_Sprint_10.md">Informe de ejecución S10</a>\n'
    '  <a href="../_Aplicacion_ORION/docs/S11_Ejecucion.md">Ejecución S11</a>\n'
    '  <a href="../_Aplicacion_ORION/docs/S11_Plan_Ejecucion.md">Plan S11</a>\n'
    '  <a href="../_Aplicacion_ORION/docs/S10_Seguridad_OWASP.md">Revisión OWASP y CSP</a>\n'
    '  <a href="../_Aplicacion_ORION/docs/S10_Accesibilidad.md">Accesibilidad</a>\n'
    '  <a href="../_Aplicacion_ORION/docs/S10_Gherkin_E2E.md">Gherkin y E2E</a>\n'
    '</div>',
    html,
    count=1,
    flags=re.S,
)

with open(SALIDA, "w", encoding="utf-8") as f:
    f.write(html)

print("HTML:", SALIDA, "capítulos:", len(caps), "duración:", mmss)
