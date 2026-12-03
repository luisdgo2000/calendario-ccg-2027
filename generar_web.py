#!/usr/bin/env python3
"""Genera web/src/datos.json (los datos del calendario web) desde PROGRAMACION_CCG_2027.md.

Reutiliza el lector y las validaciones de generar_script.py, así la web y el
Apps Script salen siempre de la misma fuente. Además:
  - asigna una categoría a cada evento (reglas de abajo, la primera que calza gana);
  - lee el versículo de cada mes;
  - cambia los guiones largos de los títulos por « · » (solo para mostrar).

Uso:  python3 generar_web.py        (solo stdlib, Python 3.9+)
"""
import datetime as dt
import json
import pathlib
import re
import sys
import urllib.parse

import generar_script as gs

SALIDA = gs.RAIZ / "web" / "src" / "datos.json"

CATEGORIAS = [
    # id, nombre visible, regla (regex sobre el título)
    ("especial", "Fechas especiales",
     r"^Feriado|oficina|Ágape|Navidad|Celebración Día|Día del Amor|Día del Niño|Semana Santa|Semana de la Familia"),
    ("oracion", "Oración y ayuno", r"Oración|Ayuno|Vigilia"),
    ("culto", "Cultos", r"^Culto|Cena del Señor|Cosecha|Operación Hormiga|Misiones|Bautismos"),
    ("amt", "AMT y zona", r"AMT|ACMG|Pastores de Zona|Concilio"),
    ("formacion", "Formación",
     r"Esc\.|Escuela|Maestros|Capacitación|Taller|Curso|Seminario|Graduación|Enseñanza"),
    ("liderazgo", "Liderazgo",
     r"Líderes|Ancianos|Diáconos|Directores|Supervisores|Encerrona|Rey y sus Colaboradores"),
    ("ministerios", "Ministerios", r"."),
]

VISION = ("Ser una iglesia que adora y sirve a Dios, y se proyecta a la sociedad "
          "de una manera integral.")
MISION = ("Llevar el mensaje de Jesucristo a todo ser humano, para que lleguen al "
          "conocimiento de Él, sean salvos e imitadores suyos.")

RE_VERSICULO = re.compile(r"^>\s*«(.+?)»\.?\s*(.+)$")


def categoria(titulo):
    for cid, _, regla in CATEGORIAS:
        if re.search(regla, titulo):
            return cid
    return "ministerios"


def mostrar(titulo):
    """Título para la web: sin guiones largos (« — » y « – » pasan a « · »)."""
    return re.sub(r"\s+[—–]\s+", " · ", titulo).strip()


def tipo_periodo(titulo):
    if titulo.startswith("Semana libre"):
        return "libre"
    if "Ayuno" in titulo:
        return "ayuno"
    if titulo.startswith("Semana"):
        return "semana"
    return "actividad"


def versiculos():
    """{mes: {texto, cita}} leyendo la línea «> …» que sigue a cada encabezado de mes."""
    out, mes = {}, None
    for linea in gs.MD.read_text(encoding="utf-8").splitlines():
        m = gs.RE_MES.match(linea)
        if m:
            mes = gs.MESES.index(m.group(1)) + 1
            continue
        if mes and linea.startswith(">"):
            v = RE_VERSICULO.match(linea)
            if v:
                out[mes] = {"texto": v.group(1).strip(), "cita": v.group(2).strip()}
            mes = None
    return out


def suscripcion(cid):
    """Direcciones para suscribirse al calendario público de Google. Rechaza la dirección secreta."""
    cid = cid.strip()
    if "private-" in cid or "/" in cid or ":" in cid:
        raise SystemExit("GOOGLE_CALENDAR_ID debe ser solo el ID del calendario (sin la «dirección secreta»).")
    if not re.match(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}$", cid):
        raise SystemExit("GOOGLE_CALENDAR_ID no parece un ID de calendario: %r" % cid)
    enc = urllib.parse.quote(cid, safe="")
    ics = "https://calendar.google.com/calendar/ical/%s/public/basic.ics" % enc
    # «render?cid=» conserva el calendario también en Android (el formato «u/0?cid=» lo pierde al
    # redirigir a la versión móvil de Google Calendar, que no permite agregar calendarios).
    google = "https://calendar.google.com/calendar/render?cid=" + enc
    q = lambda u: urllib.parse.quote(u, safe="")
    play_icsx5 = "https://play.google.com/store/apps/details?id=at.bitfire.icsdroid"
    return {
        "ics": ics,                                    # Outlook, Mac y otras apps
        "webcal": "webcal://" + ics[len("https://"):],   # iPhone: abre el diálogo de suscripción
        "google": google,                              # computadora
        # Android: abre en Chrome (no dentro de WhatsApp ni en la app de Calendar, que no puede agregar).
        "android": "intent://%s#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=%s;end" % (google[len("https://"):], q(google)),
        # Android sin cuenta de Google: abre ICSx⁵ con la dirección puesta (o su página en Google Play).
        "icsx5": "intent://%s#Intent;scheme=webcal;package=at.bitfire.icsdroid;S.browser_fallback_url=%s;end" % (ics[len("https://"):], q(play_icsx5)),
    }


def main():
    config, rangos, dias, encargados = gs.leer()
    gs.validar(config, rangos, dias, encargados)
    if gs.errores:
        print("No se generaron los datos web. Corrige el Markdown:")
        for e in gs.errores:
            print("  -", e)
        sys.exit(1)

    anio = int(config["YEAR"])
    vers = versiculos()
    faltan = sorted(set(range(1, 13)) - set(vers))
    if faltan:
        print("Falta el versículo de los meses:", faltan)
        sys.exit(1)

    eventos = []
    for d in dias:
        f = d["fecha"].isoformat()
        for i, it in enumerate(d["items"], 1):
            crudo = it if isinstance(it, str) else it["t"]
            ev = {"id": "%s-%d" % (f, i), "f": f, "t": mostrar(crudo), "c": categoria(crudo)}
            if isinstance(it, dict) and it.get("todoElDia"):
                ev["todo"] = True
            if isinstance(it, dict) and it.get("hora"):
                ev["h"] = it["hora"]
            eventos.append(ev)

    periodos = []
    for i, r in enumerate(sorted(rangos, key=lambda r: (r["inicio"], r["fin"])), 1):
        periodos.append({
            "id": "p%d" % i, "ini": r["inicio"].isoformat(), "fin": r["fin"].isoformat(),
            "t": mostrar(r["t"]), "c": categoria(r["t"]) if tipo_periodo(r["t"]) != "libre" else "libre",
            "tipo": tipo_periodo(r["t"]),
        })

    datos = {
        "anio": anio,
        "generado": dt.date.today().isoformat(),
        "zona": config["TIMEZONE"],
        "categorias": [{"id": c, "nombre": n} for c, n, _ in CATEGORIAS],
        "meses": [{"n": m, "nombre": gs.MESES[m - 1], "encargados": encargados[m],
                   "versiculo": vers[m]} for m in range(1, 13)],
        "eventos": eventos,
        "periodos": periodos,
        "suscripcion": suscripcion(config["GOOGLE_CALENDAR_ID"]),
        "vision": VISION,
        "mision": MISION,
    }
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    por_cat = {}
    for e in eventos:
        por_cat[e["c"]] = por_cat.get(e["c"], 0) + 1
    print("OK → %s (%.1f KB)" % (SALIDA.relative_to(gs.RAIZ), SALIDA.stat().st_size / 1024))
    print("  eventos por día: %d · periodos: %d · total: %d" % (len(eventos), len(periodos), len(eventos) + len(periodos)))
    print("  por categoría:", ", ".join("%s %d" % (c, por_cat.get(c, 0)) for c, _, _ in CATEGORIAS))


if __name__ == "__main__":
    main()
