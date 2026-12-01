"""Vertex Global — API del sitio: solicitudes, analítica real y panel admin.

Funciona igual en local (python servidor.py) y en Vercel (función serverless /api/*).

IMPORTANTE: la BD es compartida. Solo se crean/usan tablas con prefijo
`vertex_web_*`. Nunca DROP / TRUNCATE ni se tocan otras tablas.
"""
from __future__ import annotations

import hashlib
import os
import re
import secrets
import time
from datetime import datetime, timedelta, timezone
from functools import wraps
import json
from urllib.parse import unquote, urlparse, quote
from urllib.request import Request, urlopen

from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory, session
import psycopg2
import psycopg2.extras
import psycopg2.pool
from contextlib import contextmanager

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(ROOT, ".env"))

ON_VERCEL = bool(os.environ.get("VERCEL"))
PORT = int(os.environ.get("PORT", "5510"))
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
ADMIN_USER = os.environ.get("ADMIN_USER", "admin").strip()
ADMIN_PASS = os.environ.get("ADMIN_PASS", "").strip()
SITE_URL = (os.environ.get("SITE_URL") or "https://www.vertexglobal.site").strip().rstrip("/")
# En serverless cada instancia necesita la MISMA clave para leer la cookie de sesión.
# Si no se define SECRET_KEY, se deriva de forma estable de los secretos del entorno.
SECRET_KEY = os.environ.get("SECRET_KEY") or hashlib.sha256(
    f"vertex-global|{ADMIN_USER}|{ADMIN_PASS}|{DATABASE_URL}".encode()
).hexdigest()

TABLE_SOL = "vertex_web_solicitudes"
TABLE_VIS = "vertex_web_visitas"
LIMA = "America/Lima"

app = Flask(__name__, static_folder=None)
app.secret_key = SECRET_KEY
app.config.update(
    SESSION_COOKIE_NAME="vx_admin",
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=ON_VERCEL or os.environ.get("SESSION_COOKIE_SECURE", "").lower() in ("1", "true", "yes"),
    PERMANENT_SESSION_LIFETIME=timedelta(days=7),
)


_pool = None


def _connect():
    if not DATABASE_URL:
        raise RuntimeError("Falta DATABASE_URL")
    return psycopg2.connect(
        DATABASE_URL,
        connect_timeout=5,
        options="-c statement_timeout=8000",
        keepalives=1,
        keepalives_idle=30,
        keepalives_interval=10,
        keepalives_count=3,
    )


def _get_pool():
    """Pool solo en local. En Vercel el pool retiene conexiones entre invocaciones y se cuelga."""
    global _pool
    if _pool is None:
        _pool = psycopg2.pool.ThreadedConnectionPool(1, 4, DATABASE_URL, connect_timeout=5,
                                                     keepalives=1, keepalives_idle=30)
    return _pool


@contextmanager
def db():
    """Conexión corta. En Vercel: 1 connect/close por request (evita pool zombie)."""
    if ON_VERCEL:
        conn = _connect()
        try:
            with conn:
                yield conn
        finally:
            try:
                conn.close()
            except Exception:
                pass
        return
    pool = _get_pool()
    conn = pool.getconn()
    broken = False
    try:
        if conn.closed:
            pool.putconn(conn, close=True)
            conn = pool.getconn()
        with conn:
            yield conn
    except (psycopg2.OperationalError, psycopg2.InterfaceError):
        broken = True
        raise
    finally:
        pool.putconn(conn, close=broken or bool(conn.closed))


def ensure_tables():
    """Crea / amplía SOLO nuestras tablas. No borra ni altera nada más."""
    sql = f"""
    CREATE TABLE IF NOT EXISTS {TABLE_SOL} (
      id BIGSERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      sistemas TEXT NOT NULL DEFAULT '', necesidad TEXT NOT NULL DEFAULT '', usuarios TEXT NOT NULL DEFAULT '',
      nombre TEXT NOT NULL DEFAULT '', empresa TEXT NOT NULL DEFAULT '', ruc TEXT NOT NULL DEFAULT '',
      correo TEXT NOT NULL DEFAULT '', telefono TEXT NOT NULL DEFAULT '', mensaje TEXT NOT NULL DEFAULT '',
      leido BOOLEAN NOT NULL DEFAULT FALSE, ip TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS {TABLE_VIS} (
      id BIGSERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      path TEXT NOT NULL DEFAULT '/', page TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '',
      referrer TEXT NOT NULL DEFAULT '', ua TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT ''
    );
    ALTER TABLE {TABLE_SOL} ADD COLUMN IF NOT EXISTS ciudad TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_SOL} ADD COLUMN IF NOT EXISTS pais TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_SOL} ADD COLUMN IF NOT EXISTS tipo TEXT NOT NULL DEFAULT 'renta';
    ALTER TABLE {TABLE_SOL} ADD COLUMN IF NOT EXISTS servicios TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_SOL} ADD COLUMN IF NOT EXISTS presupuesto TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_SOL} ADD COLUMN IF NOT EXISTS plazo TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS vid TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS sid TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS utm_medium TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS utm_campaign TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS country TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS region TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS device TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS browser TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS os TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS lang TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS tz TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS screen TEXT NOT NULL DEFAULT '';
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS duration_s INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS scroll_pct INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE {TABLE_VIS} ADD COLUMN IF NOT EXISTS last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW();
    CREATE INDEX IF NOT EXISTS vertex_web_visitas_created_idx ON {TABLE_VIS} (created_at DESC);
    CREATE INDEX IF NOT EXISTS vertex_web_visitas_path_idx ON {TABLE_VIS} (path);
    CREATE INDEX IF NOT EXISTS vertex_web_visitas_seen_idx ON {TABLE_VIS} (last_seen DESC);
    CREATE INDEX IF NOT EXISTS vertex_web_visitas_vid_idx ON {TABLE_VIS} (vid);
    """
    with db() as conn:
        with conn.cursor() as cur:
            # No crear índices compuestos aquí: en el primer request de Vercel bloquean la API.
            cur.execute(sql)
        conn.commit()


_tables_ready = False


@app.before_request
def _boot_tables():
    global _tables_ready
    if _tables_ready or not DATABASE_URL or not request.path.startswith("/api/"):
        return
    try:
        ensure_tables()
        _tables_ready = True
    except Exception:
        app.logger.exception("No se pudieron preparar tablas vertex_web_*")


@app.after_request
def no_cache(resp):
    if request.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    elif not ON_VERCEL:
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        resp.headers["Pragma"] = "no-cache"
    return resp


def require_admin(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("admin"):
            return jsonify({"ok": False, "error": "No autorizado"}), 401
        return fn(*args, **kwargs)
    return wrapper


def iso(dt):
    if isinstance(dt, datetime):
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.isoformat()
    return dt


def client_ip() -> str:
    h = request.headers
    return (h.get("X-Forwarded-For") or h.get("X-Real-IP") or request.remote_addr or "").split(",")[0].strip()


# ISO 3166-2:PE → nombre (Vercel a menudo manda solo el código, p. ej. LAL)
PE_REGIONS = {
    "AMA": "Amazonas", "ANC": "Áncash", "APU": "Apurímac", "ARE": "Arequipa", "AYA": "Ayacucho",
    "CAJ": "Cajamarca", "CAL": "Callao", "CUS": "Cusco", "HUV": "Huancavelica", "HUC": "Huánuco",
    "ICA": "Ica", "JUN": "Junín", "LAL": "La Libertad", "LAM": "Lambayeque", "LIM": "Lima",
    "LOR": "Loreto", "MDD": "Madre de Dios", "MOQ": "Moquegua", "PAS": "Pasco", "PIU": "Piura",
    "PUN": "Puno", "SAM": "San Martín", "TAC": "Tacna", "TUM": "Tumbes", "UCA": "Ucayali",
}
_PE_REGION_NAMES = {v.lower() for v in PE_REGIONS.values()} | {"la libertad", "ancash", "apurimac", "huanuco", "junin", "san martin"}
_geo_cache: dict[str, tuple[float, str, str, str]] = {}


def _private_ip(ip: str) -> bool:
    if not ip or ip in ("127.0.0.1", "::1", "localhost"):
        return True
    return bool(re.match(r"^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|fc|fd|fe80)", ip, re.I))


def _norm_region(country: str, region: str) -> str:
    r = (region or "").strip()
    if not r:
        return ""
    if country == "PE" and len(r) <= 3:
        return PE_REGIONS.get(r.upper(), r)
    return r[:80]


def _lookup_ip_geo(ip: str) -> tuple[str, str, str]:
    """Enriquece ciudad/distrito vía ip-api (mejor detalle en provincias del Perú)."""
    now = time.time()
    hit = _geo_cache.get(ip)
    if hit and now - hit[0] < 86400:
        return hit[1], hit[2], hit[3]
    try:
        url = f"http://ip-api.com/json/{quote(ip)}?fields=status,countryCode,regionName,city,district&lang=es"
        req = Request(url, headers={"User-Agent": "VertexGlobal/1.0"})
        with urlopen(req, timeout=0.7) as resp:
            data = json.loads(resp.read().decode("utf-8", "ignore") or "{}")
        if data.get("status") != "success":
            return "", "", ""
        country = (data.get("countryCode") or "").strip().upper()[:2]
        region = (data.get("regionName") or "").strip()[:80]
        city = (data.get("city") or "").strip()[:120]
        district = (data.get("district") or "").strip()[:120]
        # Preferir distrito/provincia cuando aporta más detalle (p. ej. Pataz)
        if district and district.lower() not in {city.lower(), region.lower()}:
            if not city or city.lower() == region.lower():
                city = district
            elif district.lower() not in city.lower():
                city = f"{district}"[:120]
        out = (country, region, city)
        _geo_cache[ip] = (now, *out)
        if len(_geo_cache) > 2000:
            for k in list(_geo_cache.keys())[:500]:
                _geo_cache.pop(k, None)
        return out
    except Exception:
        return "", "", ""


def client_geo() -> tuple[str, str, str]:
    """País, región/departamento, ciudad/distrito lo más detallado posible."""
    h = request.headers
    country = (h.get("X-Vercel-IP-Country") or h.get("CF-IPCountry") or "").strip().upper()[:2]
    region = _norm_region(country, unquote(h.get("X-Vercel-IP-Country-Region") or "").strip())
    city = unquote(h.get("X-Vercel-IP-City") or "").strip()[:120]

    # A veces Vercel pone el departamento en "city" (p. ej. "La Libertad")
    if city and city.lower() in _PE_REGION_NAMES:
        if not region:
            region = city
        city = ""

    ip = client_ip()
    need_lookup = (not _private_ip(ip)) and (not city or not region or not country)
    if need_lookup:
        c2, r2, city2 = _lookup_ip_geo(ip)
        if not country and c2:
            country = c2
        if r2:
            region = _norm_region(country or c2, r2) or region
        if city2 and city2.lower() not in _PE_REGION_NAMES:
            city = city2
        elif city2 and not city:
            # Solo departamento como city en la API externa: úsalo como región
            if not region:
                region = city2

    if country == "PE":
        region = _norm_region("PE", region)

    return country, (region or "")[:80], (city or "")[:120]


BOT_RE = re.compile(
    r"bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python-|"
    r"go-http|axios|node-fetch|facebookexternalhit|embedly|vercel-screenshot",
    re.I,
)


def parse_ua(ua: str) -> tuple[str, str, str]:
    u = ua or ""
    if re.search(r"iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))", u):
        device = "Tablet"
    elif re.search(r"Mobi|iPhone|iPod|Android.*Mobile|Windows Phone", u):
        device = "Móvil"
    else:
        device = "Escritorio"
    if re.search(r"Edg/", u):
        browser = "Edge"
    elif re.search(r"OPR/|Opera", u):
        browser = "Opera"
    elif re.search(r"SamsungBrowser", u):
        browser = "Samsung Internet"
    elif re.search(r"Firefox/|FxiOS", u):
        browser = "Firefox"
    elif re.search(r"Chrome/|CriOS", u):
        browser = "Chrome"
    elif re.search(r"Safari/", u):
        browser = "Safari"
    else:
        browser = "Otro"
    if re.search(r"iPhone|iPad|iPod", u):
        os_ = "iOS"
    elif re.search(r"Android", u):
        os_ = "Android"
    elif re.search(r"Windows", u):
        os_ = "Windows"
    elif re.search(r"Mac OS X|Macintosh", u):
        os_ = "macOS"
    elif re.search(r"CrOS", u):
        os_ = "ChromeOS"
    elif re.search(r"Linux", u):
        os_ = "Linux"
    else:
        os_ = "Otro"
    return device, browser, os_


SOURCES = [
    (r"google\.", "Google"), (r"bing\.", "Bing"), (r"yahoo\.", "Yahoo"), (r"duckduckgo\.", "DuckDuckGo"),
    (r"facebook\.|fb\.|fb\.me", "Facebook"), (r"instagram\.", "Instagram"), (r"(^|\.)t\.co$|twitter\.|(^|\.)x\.com", "X / Twitter"),
    (r"linkedin\.|lnkd\.in", "LinkedIn"), (r"whatsapp\.|wa\.me|l\.wl\.co", "WhatsApp"), (r"tiktok\.", "TikTok"),
    (r"youtube\.|youtu\.be", "YouTube"), (r"chatgpt\.|openai\.", "ChatGPT"), (r"github\.", "GitHub"),
]


def classify_source(referrer: str, utm_source: str) -> str:
    if utm_source:
        return utm_source.strip()[:60].capitalize()
    if not referrer:
        return "Directo"
    host = (urlparse(referrer).hostname or "").lower()
    if host.startswith("www."):
        host = host[4:]
    own = {(request.host or "").split(":")[0].lower().removeprefix("www."), urlparse(SITE_URL).hostname.removeprefix("www.")}
    if host in own or host in ("localhost", "127.0.0.1"):
        return "Interno"
    for pat, name in SOURCES:
        if re.search(pat, host):
            return name
    return host[:60] or "Directo"


# ---------- API pública ----------
@app.post("/api/demo")
def api_demo():
    data = request.get_json(silent=True) or {}
    nombre = (data.get("nombre") or "").strip()[:160]
    correo = (data.get("correo") or "").strip()[:160]
    ruc = (data.get("ruc") or "").strip()[:20]
    if not nombre or not correo or not ruc:
        return jsonify({"ok": False, "error": "Faltan datos obligatorios"}), 400
    def as_list(v):
        return ", ".join(str(x) for x in v)[:300] if isinstance(v, list) else str(v or "")[:300]
    tipo = "desarrollo" if data.get("tipo") == "desarrollo" else "renta"
    sistemas = as_list(data.get("sistemas") or [])
    servicios = as_list(data.get("servicios") or []) if tipo == "desarrollo" else ""
    presupuesto = (data.get("presupuesto") or "").strip()[:40] if tipo == "desarrollo" else ""
    plazo = (data.get("plazo") or "").strip()[:40] if tipo == "desarrollo" else ""
    necesidad = "proyecto" if tipo == "desarrollo" else (data.get("necesidad") or "").strip()[:40]
    usuarios = "" if necesidad in ("soporte", "proyecto") else str(data.get("usuarios") or "").strip()[:10]
    country, _region, city = client_geo()
    try:
        with db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"""INSERT INTO {TABLE_SOL}
                      (sistemas, necesidad, usuarios, nombre, empresa, ruc, correo, telefono, mensaje, ip, ciudad, pais,
                       tipo, servicios, presupuesto, plazo)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id""",
                    (sistemas, necesidad, usuarios, nombre, (data.get("empresa") or "").strip()[:160], ruc, correo,
                     (data.get("telefono") or "").strip()[:40], (data.get("mensaje") or "").strip()[:4000],
                     client_ip(), city, country, tipo, servicios, presupuesto, plazo),
                )
                new_id = cur.fetchone()[0]
            conn.commit()
        return jsonify({"ok": True, "id": new_id})
    except Exception:
        app.logger.exception("Error al guardar solicitud")
        return jsonify({"ok": False, "error": "No se pudo guardar. Intenta de nuevo."}), 500


@app.post("/api/visit")
def api_visit():
    ua = (request.headers.get("User-Agent") or "")[:400]
    data = request.get_json(silent=True) or {}
    path = (data.get("path") or "/").strip()[:400] or "/"
    if BOT_RE.search(ua) or path.startswith("/admin"):
        return jsonify({"ok": True, "skip": True})
    referrer = (data.get("referrer") or "").strip()[:400]
    utm_source = (data.get("utm_source") or "").strip()[:80]
    device, browser, os_ = parse_ua(ua)
    country, region, city = client_geo()
    try:
        with db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"""INSERT INTO {TABLE_VIS}
                      (path, page, title, referrer, ua, ip, vid, sid, source, utm_medium, utm_campaign,
                       country, region, city, device, browser, os, lang, tz, screen)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id""",
                    (path, (data.get("page") or "")[:80], (data.get("title") or "")[:200], referrer, ua, client_ip(),
                     (data.get("vid") or "")[:64], (data.get("sid") or "")[:64], classify_source(referrer, utm_source),
                     (data.get("utm_medium") or "")[:80], (data.get("utm_campaign") or "")[:120],
                     country, region, city, device, browser, os_,
                     (data.get("lang") or "")[:20], (data.get("tz") or "")[:60], (data.get("screen") or "")[:20]),
                )
                new_id = cur.fetchone()[0]
            conn.commit()
        return jsonify({"ok": True, "id": new_id})
    except Exception:
        app.logger.exception("Error al registrar visita")
        return jsonify({"ok": False}), 500


@app.post("/api/visit/ping")
def api_visit_ping():
    data = request.get_json(force=True, silent=True) or {}
    try:
        vid_ = int(data.get("id") or 0)
        dur = max(0, min(int(data.get("dur") or 0), 4 * 3600))
        scroll = max(0, min(int(data.get("scroll") or 0), 100))
    except (TypeError, ValueError):
        return jsonify({"ok": False}), 400
    visitor = (data.get("vid") or "")[:64]
    if not vid_ or not visitor:
        return jsonify({"ok": False}), 400
    try:
        with db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"""UPDATE {TABLE_VIS}
                        SET duration_s = GREATEST(duration_s, %s), scroll_pct = GREATEST(scroll_pct, %s), last_seen = NOW()
                        WHERE id = %s AND vid = %s AND created_at > NOW() - INTERVAL '1 day'""",
                    (dur, scroll, vid_, visitor),
                )
            conn.commit()
        return jsonify({"ok": True})
    except Exception:
        app.logger.exception("Error ping visita")
        return jsonify({"ok": False}), 500


# ---------- Auth admin ----------
@app.post("/api/login")
def api_login():
    data = request.get_json(silent=True) or {}
    user = (data.get("user") or "").strip()
    password = data.get("password") or ""
    if not ADMIN_PASS:
        return jsonify({"ok": False, "error": "El acceso admin no está configurado (falta ADMIN_PASS)."}), 500
    if secrets.compare_digest(user.lower(), ADMIN_USER.lower()) and secrets.compare_digest(password, ADMIN_PASS):
        session.clear()
        session.permanent = True
        session["admin"] = True
        session["admin_user"] = ADMIN_USER
        return jsonify({"ok": True, "user": ADMIN_USER})
    time.sleep(0.6)
    return jsonify({"ok": False, "error": "Usuario o contraseña incorrectos"}), 401


@app.post("/api/logout")
def api_logout():
    session.clear()
    return jsonify({"ok": True})


@app.get("/api/me")
def api_me():
    if session.get("admin"):
        return jsonify({"ok": True, "admin": True, "user": session.get("admin_user")})
    return jsonify({"ok": True, "admin": False})


# ---------- Analítica ----------
def _range(days: int):
    """Devuelve (inicio, fin, inicio_anterior) en UTC. days=1 → hoy (hora de Lima)."""
    now = datetime.now(timezone.utc)
    lima = timezone(timedelta(hours=-5))
    if days <= 1:
        start = datetime.now(lima).replace(hour=0, minute=0, second=0, microsecond=0).astimezone(timezone.utc)
        length = now - start
    else:
        length = timedelta(days=days)
        start = now - length
    return start, now, start - length


KEY_V = "COALESCE(NULLIF(vid, ''), ip)"
KEY_S = "COALESCE(NULLIF(sid, ''), 'v' || id::text)"
PATH = "CASE WHEN split_part(path, '?', 1) IN ('', '/index.html') THEN '/' ELSE split_part(path, '?', 1) END"


def _sum_sql(src, ses):
    return f"""json_build_object(
      'pageviews', (SELECT COUNT(*) FROM {src})::int,
      'visitors', (SELECT COUNT(DISTINCT kv) FROM {src})::int,
      'sessions', (SELECT COUNT(*) FROM {ses})::int,
      'avg_session', COALESCE((SELECT ROUND(AVG(dur)) FROM {ses}), 0)::int,
      'avg_page', COALESCE((SELECT ROUND(AVG(duration_s)) FROM {src} WHERE duration_s > 0), 0)::int,
      'bounce', COALESCE((SELECT ROUND(100.0 * AVG(CASE WHEN pages = 1 THEN 1 ELSE 0 END)) FROM {ses}), 0)::int,
      'scroll', COALESCE((SELECT ROUND(AVG(scroll_pct)) FROM {src} WHERE scroll_pct > 0), 0)::int)"""


def _top(expr, limit, where="TRUE"):
    return f"""COALESCE((SELECT json_agg(t) FROM (
      SELECT {expr} AS k, COUNT(DISTINCT kv)::int AS n FROM v WHERE {where}
      GROUP BY 1 ORDER BY n DESC LIMIT {int(limit)}) t), '[]'::json)"""


@app.get("/api/stats")
@require_admin
def api_stats():
    try:
        days = int(request.args.get("days", 7))
    except ValueError:
        days = 7
    days = days if days in (1, 7, 30, 90) else 7
    a, b, prev = _range(days)
    # Solo columnas usadas (menos I/O). kv/ks calculados una vez.
    cols = f"""created_at, path, referrer, source, country, region, city, device, browser, os,
               duration_s, scroll_pct, {KEY_V} AS kv, {KEY_S} AS ks, {PATH} AS pth"""
    if days <= 1:
        series = f"""SELECT h AS slot, lpad(h::text, 2, '0') || 'h' AS label, COALESCE(x.pv, 0)::int AS pageviews, COALESCE(x.uv, 0)::int AS visitors
            FROM generate_series(0, 23) h LEFT JOIN (
              SELECT EXTRACT(HOUR FROM created_at AT TIME ZONE '{LIMA}')::int AS hh, COUNT(*) AS pv, COUNT(DISTINCT kv) AS uv FROM v GROUP BY 1
            ) x ON x.hh = h ORDER BY h"""
    else:
        series = f"""SELECT to_char(d, 'YYYY-MM-DD') AS label, COALESCE(x.pv, 0)::int AS pageviews, COALESCE(x.uv, 0)::int AS visitors
            FROM generate_series((NOW() AT TIME ZONE '{LIMA}')::date - {days} + 1, (NOW() AT TIME ZONE '{LIMA}')::date, '1 day') d
            LEFT JOIN (SELECT (created_at AT TIME ZONE '{LIMA}')::date AS dd, COUNT(*) AS pv, COUNT(DISTINCT kv) AS uv FROM v GROUP BY 1) x
            ON x.dd = d::date ORDER BY d"""
    sql = f"""
    WITH v AS (SELECT {cols} FROM {TABLE_VIS} WHERE created_at >= %(a)s AND created_at < %(b)s),
    pv AS (SELECT {KEY_V} AS kv, {KEY_S} AS ks, duration_s, scroll_pct FROM {TABLE_VIS} WHERE created_at >= %(p)s AND created_at < %(a)s),
    s AS (SELECT ks, COUNT(*) AS pages, SUM(duration_s) AS dur FROM v GROUP BY ks),
    ps AS (SELECT ks, COUNT(*) AS pages, SUM(duration_s) AS dur FROM pv GROUP BY ks),
    lv AS (SELECT {KEY_V} AS kv, {PATH} AS pth, country, region, city, device, browser, source, duration_s, last_seen, created_at
           FROM {TABLE_VIS} WHERE last_seen >= NOW() - INTERVAL '90 seconds')
    SELECT json_build_object(
      'summary', {_sum_sql("v", "s")},
      'previous', {_sum_sql("pv", "ps")},
      'live_n', (SELECT COUNT(DISTINCT kv) FROM lv)::int,
      'live', COALESCE((SELECT json_agg(t) FROM (
          SELECT DISTINCT ON (kv) pth AS path, country, region, city, device, browser, source, duration_s, last_seen, created_at
          FROM lv ORDER BY kv, last_seen DESC LIMIT 30) t), '[]'::json),
      'series', COALESCE((SELECT json_agg(t) FROM ({series}) t), '[]'::json),
      'hours', (SELECT json_agg(COALESCE(x.n, 0) ORDER BY h) FROM generate_series(0, 23) h LEFT JOIN (
          SELECT EXTRACT(HOUR FROM created_at AT TIME ZONE '{LIMA}')::int AS hh, COUNT(*)::int AS n FROM v GROUP BY 1) x ON x.hh = h),
      'pages', COALESCE((SELECT json_agg(t) FROM (
          SELECT pth AS path, COUNT(*)::int AS views, COUNT(DISTINCT kv)::int AS visitors,
                 COALESCE(ROUND(AVG(NULLIF(duration_s, 0))), 0)::int AS avg_s, COALESCE(ROUND(AVG(NULLIF(scroll_pct, 0))), 0)::int AS scroll
          FROM v GROUP BY 1 ORDER BY views DESC LIMIT 12) t), '[]'::json),
      'sources', COALESCE((SELECT json_agg(t) FROM (
          SELECT COALESCE(NULLIF(source,''), CASE WHEN referrer = '' THEN 'Directo' ELSE 'Otro' END) AS k, COUNT(*)::int AS n
          FROM v WHERE COALESCE(NULLIF(source,''), '') <> 'Interno'
          GROUP BY 1 ORDER BY n DESC LIMIT 10) t), '[]'::json),
      'countries', {_top("NULLIF(country, '')", 10)},
      'cities', {_top("CONCAT_WS(', ', NULLIF(city,''), CASE WHEN region <> '' AND region IS DISTINCT FROM city THEN region END) || '|' || country", 12, "city <> '' OR region <> ''")},
      'devices', {_top("NULLIF(device, '')", 4)},
      'browsers', {_top("NULLIF(browser, '')", 6)},
      'systems', {_top("NULLIF(os, '')", 6)},
      'sol', (SELECT json_build_object('total', COUNT(*)::int, 'unread', COUNT(*) FILTER (WHERE leido = FALSE)::int,
                                       'period', COUNT(*) FILTER (WHERE created_at >= %(a)s)::int) FROM {TABLE_SOL}),
      'by_need', COALESCE((SELECT json_agg(t) FROM (SELECT necesidad AS k, COUNT(*)::int AS n FROM {TABLE_SOL} GROUP BY 1 ORDER BY n DESC) t), '[]'::json),
      'recent', COALESCE((SELECT json_agg(t) FROM (
          SELECT id, created_at, nombre, empresa, necesidad, sistemas, servicios, tipo, leido, mensaje
          FROM {TABLE_SOL} ORDER BY created_at DESC LIMIT 6) t), '[]'::json)
    ) AS data
    """
    try:
        with db() as conn:
            with conn.cursor() as cur:
                cur.execute("SET LOCAL statement_timeout = '8000'")
                cur.execute(sql, {"a": a, "b": b, "p": prev})
                d = cur.fetchone()[0]
        cur_sum, sol = d["summary"], d["sol"]
        conversion = round(100.0 * sol["period"] / cur_sum["visitors"], 1) if cur_sum["visitors"] else 0
        return jsonify({
            "ok": True, "days": days, "summary": cur_sum, "previous": d["previous"],
            "live": {"n": d["live_n"], "items": d["live"]}, "series": d["series"], "hours": d["hours"],
            "pages": d["pages"], "sources": d["sources"], "countries": d["countries"], "cities": d["cities"],
            "devices": d["devices"], "browsers": d["browsers"], "systems": d["systems"],
            "solicitudes": {**sol, "conversion": conversion, "by_need": d["by_need"], "recent": d["recent"]},
        })
    except Exception:
        app.logger.exception("Error stats")
        return jsonify({"ok": False, "error": "No se pudieron cargar las estadísticas"}), 500


@app.get("/api/visitas")
@require_admin
def api_visitas():
    try:
        days = int(request.args.get("days", 7))
    except ValueError:
        days = 7
    days = days if days in (1, 7, 30, 90) else 7
    a, b, _ = _range(days)
    try:
        with db() as conn:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(
                    f"""SELECT id, created_at, last_seen, {PATH} AS path, title, referrer, source, country, region, city,
                               device, browser, os, lang, screen, duration_s, scroll_pct, ip,
                               {KEY_V} AS visitor, {KEY_S} AS session
                        FROM {TABLE_VIS} WHERE created_at >= %(a)s AND created_at < %(b)s
                        ORDER BY created_at DESC LIMIT 2000""",
                    {"a": a, "b": b},
                )
                rows = cur.fetchall()
        out = [{**dict(r), "created_at": iso(r["created_at"]), "last_seen": iso(r["last_seen"])} for r in rows]
        return jsonify({"ok": True, "items": out})
    except Exception:
        app.logger.exception("Error visitas")
        return jsonify({"ok": False, "error": "No se pudieron cargar las visitas"}), 500


# ---------- Solicitudes ----------
@app.get("/api/solicitudes")
@require_admin
def api_solicitudes():
    try:
        with db() as conn:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(
                    f"""SELECT id, created_at, sistemas, necesidad, usuarios, nombre, empresa,
                               ruc, correo, telefono, mensaje, leido, ciudad, pais, tipo, servicios, presupuesto, plazo
                        FROM {TABLE_SOL} ORDER BY created_at DESC LIMIT 1000"""
                )
                rows = cur.fetchall()
        return jsonify({"ok": True, "items": [{**dict(r), "created_at": iso(r["created_at"])} for r in rows]})
    except Exception:
        app.logger.exception("Error al listar solicitudes")
        return jsonify({"ok": False, "error": "No se pudieron cargar las solicitudes"}), 500


@app.post("/api/solicitudes/<int:sid>/leido")
@require_admin
def api_marcar_leido(sid: int):
    data = request.get_json(silent=True) or {}
    try:
        with db() as conn:
            with conn.cursor() as cur:
                cur.execute(f"UPDATE {TABLE_SOL} SET leido = %s WHERE id = %s", (bool(data.get("leido", True)), sid))
            conn.commit()
        return jsonify({"ok": True})
    except Exception:
        app.logger.exception("Error al marcar leído")
        return jsonify({"ok": False, "error": "No se pudo actualizar"}), 500


@app.get("/api/health")
def api_health():
    ok_db = False
    if DATABASE_URL:
        try:
            with db() as conn:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1")
            ok_db = True
        except Exception:
            ok_db = False
    return jsonify({"ok": True, "db": ok_db, "admin_configured": bool(ADMIN_PASS), "vercel": ON_VERCEL})


# ---------- Estáticos (solo en local; en Vercel los sirve su CDN) ----------
@app.get("/")
def home():
    return send_from_directory(ROOT, "index.html")


@app.get("/<path:path>")
def static_files(path: str):
    if path.startswith("api/"):
        return jsonify({"ok": False, "error": "Not found"}), 404
    full = os.path.join(ROOT, path)
    if os.path.isdir(full) or not os.path.isfile(full) or path.startswith((".env", "api/", ".git")) or path.endswith(".py"):
        return jsonify({"ok": False, "error": "Not found"}), 404
    return send_from_directory(ROOT, path)
