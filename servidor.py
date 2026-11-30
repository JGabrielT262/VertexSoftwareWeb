"""Servidor Vertex Software: sitio + API admin (solicitudes, visitas, analítica).

IMPORTANTE: la BD es compartida. Solo se crean/usan tablas con prefijo
`vertex_web_*`. Nunca DROP / TRUNCATE ni se tocan otras tablas.
"""
from __future__ import annotations

import os
import secrets
from datetime import datetime, timezone
from functools import wraps

from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory, session
import psycopg2
import psycopg2.extras

load_dotenv()

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("PORT", "5510"))
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
ADMIN_USER = os.environ.get("ADMIN_USER", "admin").strip()
ADMIN_PASS = os.environ.get("ADMIN_PASS", "").strip()
SECRET_KEY = os.environ.get("SECRET_KEY") or secrets.token_hex(32)

TABLE_SOL = "vertex_web_solicitudes"
TABLE_VIS = "vertex_web_visitas"

app = Flask(__name__, static_folder=None)
app.secret_key = SECRET_KEY
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.environ.get("SESSION_COOKIE_SECURE", "").lower() in ("1", "true", "yes"),
)


def db():
    if not DATABASE_URL:
        raise RuntimeError("Falta DATABASE_URL en .env")
    return psycopg2.connect(DATABASE_URL, connect_timeout=12)


def ensure_tables():
    """Crea SOLO nuestras tablas. No borra ni altera nada más."""
    sql = f"""
    CREATE TABLE IF NOT EXISTS {TABLE_SOL} (
      id            BIGSERIAL PRIMARY KEY,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      sistemas      TEXT NOT NULL DEFAULT '',
      necesidad     TEXT NOT NULL DEFAULT '',
      usuarios      TEXT NOT NULL DEFAULT '',
      nombre        TEXT NOT NULL DEFAULT '',
      empresa       TEXT NOT NULL DEFAULT '',
      ruc           TEXT NOT NULL DEFAULT '',
      correo        TEXT NOT NULL DEFAULT '',
      telefono      TEXT NOT NULL DEFAULT '',
      mensaje       TEXT NOT NULL DEFAULT '',
      leido         BOOLEAN NOT NULL DEFAULT FALSE,
      ip            TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS {TABLE_VIS} (
      id            BIGSERIAL PRIMARY KEY,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      path          TEXT NOT NULL DEFAULT '/',
      page          TEXT NOT NULL DEFAULT '',
      title         TEXT NOT NULL DEFAULT '',
      referrer      TEXT NOT NULL DEFAULT '',
      ua            TEXT NOT NULL DEFAULT '',
      ip            TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS vertex_web_visitas_created_idx ON {TABLE_VIS} (created_at DESC);
    CREATE INDEX IF NOT EXISTS vertex_web_visitas_path_idx ON {TABLE_VIS} (path);
    """
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute(sql)
        conn.commit()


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


@app.after_request
def no_cache(resp):
    if request.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    else:
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        resp.headers["Pragma"] = "no-cache"
    return resp


# ---------- API pública ----------
@app.post("/api/demo")
def api_demo():
    data = request.get_json(silent=True) or {}
    nombre = (data.get("nombre") or "").strip()
    correo = (data.get("correo") or "").strip()
    ruc = (data.get("ruc") or "").strip()
    if not nombre or not correo or not ruc:
        return jsonify({"ok": False, "error": "Faltan datos obligatorios"}), 400

    sistemas = data.get("sistemas") or []
    if isinstance(sistemas, list):
        sistemas = ", ".join(str(x) for x in sistemas)
    else:
        sistemas = str(sistemas)

    necesidad = (data.get("necesidad") or "").strip()
    usuarios = "" if necesidad == "soporte" else str(data.get("usuarios") or "").strip()
    empresa = (data.get("empresa") or "").strip()
    telefono = (data.get("telefono") or "").strip()
    mensaje = (data.get("mensaje") or "").strip()
    ip = (request.headers.get("X-Forwarded-For") or request.remote_addr or "").split(",")[0].strip()

    try:
        with db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"""
                    INSERT INTO {TABLE_SOL}
                      (sistemas, necesidad, usuarios, nombre, empresa, ruc, correo, telefono, mensaje, ip)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    RETURNING id
                    """,
                    (sistemas, necesidad, usuarios, nombre, empresa, ruc, correo, telefono, mensaje, ip),
                )
                new_id = cur.fetchone()[0]
            conn.commit()
        return jsonify({"ok": True, "id": new_id})
    except Exception:
        app.logger.exception("Error al guardar solicitud")
        return jsonify({"ok": False, "error": "No se pudo guardar. Intenta de nuevo."}), 500


@app.post("/api/visit")
def api_visit():
    data = request.get_json(silent=True) or {}
    path = (data.get("path") or "/").strip()[:400] or "/"
    page = (data.get("page") or "").strip()[:80]
    title = (data.get("title") or "").strip()[:200]
    referrer = (data.get("referrer") or "").strip()[:400]
    ua = (request.headers.get("User-Agent") or "")[:400]
    ip = (request.headers.get("X-Forwarded-For") or request.remote_addr or "").split(",")[0].strip()
    try:
        with db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"""
                    INSERT INTO {TABLE_VIS} (path, page, title, referrer, ua, ip)
                    VALUES (%s,%s,%s,%s,%s,%s)
                    """,
                    (path, page, title, referrer, ua, ip),
                )
            conn.commit()
        return jsonify({"ok": True})
    except Exception:
        app.logger.exception("Error al registrar visita")
        return jsonify({"ok": False}), 500


# ---------- Auth admin ----------
@app.post("/api/login")
def api_login():
    data = request.get_json(silent=True) or {}
    user = (data.get("user") or "").strip()
    password = data.get("password") or ""
    if not ADMIN_PASS:
        return jsonify({"ok": False, "error": "Admin no configurado"}), 500
    if secrets.compare_digest(user, ADMIN_USER) and secrets.compare_digest(password, ADMIN_PASS):
        session.clear()
        session["admin"] = True
        session["admin_user"] = ADMIN_USER
        return jsonify({"ok": True})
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


@app.get("/api/stats")
@require_admin
def api_stats():
    try:
        with db() as conn:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(f"SELECT COUNT(*)::int AS n FROM {TABLE_SOL}")
                sol_total = cur.fetchone()["n"]
                cur.execute(f"SELECT COUNT(*)::int AS n FROM {TABLE_SOL} WHERE leido = FALSE")
                sol_unread = cur.fetchone()["n"]
                cur.execute(
                    f"SELECT COUNT(*)::int AS n FROM {TABLE_SOL} WHERE created_at >= NOW() - INTERVAL '7 days'"
                )
                sol_week = cur.fetchone()["n"]

                cur.execute(f"SELECT COUNT(*)::int AS n FROM {TABLE_VIS}")
                vis_total = cur.fetchone()["n"]
                cur.execute(
                    f"SELECT COUNT(*)::int AS n FROM {TABLE_VIS} WHERE created_at >= DATE_TRUNC('day', NOW())"
                )
                vis_today = cur.fetchone()["n"]
                cur.execute(
                    f"SELECT COUNT(*)::int AS n FROM {TABLE_VIS} WHERE created_at >= NOW() - INTERVAL '7 days'"
                )
                vis_week = cur.fetchone()["n"]
                cur.execute(
                    f"""
                    SELECT COUNT(DISTINCT ip)::int AS n
                    FROM {TABLE_VIS}
                    WHERE created_at >= DATE_TRUNC('day', NOW()) AND ip <> ''
                    """
                )
                visitors_today = cur.fetchone()["n"]

                cur.execute(
                    f"""
                    SELECT to_char(d.day, 'YYYY-MM-DD') AS day, COALESCE(v.n, 0)::int AS visits
                    FROM generate_series(
                      (CURRENT_DATE - INTERVAL '13 days')::date,
                      CURRENT_DATE::date,
                      '1 day'::interval
                    ) AS d(day)
                    LEFT JOIN (
                      SELECT DATE(created_at) AS day, COUNT(*)::int AS n
                      FROM {TABLE_VIS}
                      WHERE created_at >= CURRENT_DATE - INTERVAL '13 days'
                      GROUP BY 1
                    ) v ON v.day = d.day::date
                    ORDER BY d.day
                    """
                )
                series = [dict(r) for r in cur.fetchall()]

                cur.execute(
                    f"""
                    SELECT COALESCE(NULLIF(page, ''), path) AS page, COUNT(*)::int AS n
                    FROM {TABLE_VIS}
                    WHERE created_at >= NOW() - INTERVAL '30 days'
                    GROUP BY 1
                    ORDER BY n DESC
                    LIMIT 10
                    """
                )
                top_pages = [dict(r) for r in cur.fetchall()]

                cur.execute(
                    f"""
                    SELECT necesidad, COUNT(*)::int AS n
                    FROM {TABLE_SOL}
                    GROUP BY necesidad
                    ORDER BY n DESC
                    """
                )
                by_need = [dict(r) for r in cur.fetchall()]

                cur.execute(
                    f"""
                    SELECT id, created_at, nombre, necesidad, correo, leido, mensaje
                    FROM {TABLE_SOL}
                    ORDER BY created_at DESC
                    LIMIT 5
                    """
                )
                recent_sol = []
                for r in cur.fetchall():
                    item = dict(r)
                    item["created_at"] = iso(item.get("created_at"))
                    recent_sol.append(item)

        return jsonify({
            "ok": True,
            "solicitudes": {"total": sol_total, "unread": sol_unread, "week": sol_week},
            "visitas": {
                "total": vis_total,
                "today": vis_today,
                "week": vis_week,
                "visitors_today": visitors_today,
            },
            "series": series,
            "top_pages": top_pages,
            "by_need": by_need,
            "recent_solicitudes": recent_sol,
        })
    except Exception:
        app.logger.exception("Error stats")
        return jsonify({"ok": False, "error": "No se pudieron cargar las estadísticas"}), 500


@app.get("/api/solicitudes")
@require_admin
def api_solicitudes():
    try:
        with db() as conn:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(
                    f"""
                    SELECT id, created_at, sistemas, necesidad, usuarios, nombre, empresa,
                           ruc, correo, telefono, mensaje, leido
                    FROM {TABLE_SOL}
                    ORDER BY created_at DESC
                    LIMIT 500
                    """
                )
                rows = cur.fetchall()
        out = []
        for r in rows:
            item = dict(r)
            item["created_at"] = iso(item.get("created_at"))
            out.append(item)
        return jsonify({"ok": True, "items": out})
    except Exception:
        app.logger.exception("Error al listar solicitudes")
        return jsonify({"ok": False, "error": "No se pudieron cargar las solicitudes"}), 500


@app.post("/api/solicitudes/<int:sid>/leido")
@require_admin
def api_marcar_leido(sid: int):
    data = request.get_json(silent=True) or {}
    leido = bool(data.get("leido", True))
    try:
        with db() as conn:
            with conn.cursor() as cur:
                cur.execute(f"UPDATE {TABLE_SOL} SET leido = %s WHERE id = %s", (leido, sid))
            conn.commit()
        return jsonify({"ok": True})
    except Exception:
        app.logger.exception("Error al marcar leído")
        return jsonify({"ok": False, "error": "No se pudo actualizar"}), 500


@app.get("/api/visitas")
@require_admin
def api_visitas():
    try:
        with db() as conn:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(
                    f"""
                    SELECT id, created_at, path, page, title, referrer, ip
                    FROM {TABLE_VIS}
                    ORDER BY created_at DESC
                    LIMIT 300
                    """
                )
                rows = cur.fetchall()
        out = []
        for r in rows:
            item = dict(r)
            item["created_at"] = iso(item.get("created_at"))
            out.append(item)
        return jsonify({"ok": True, "items": out})
    except Exception:
        app.logger.exception("Error visitas")
        return jsonify({"ok": False, "error": "No se pudieron cargar las visitas"}), 500


# ---------- Estáticos ----------
@app.get("/")
def home():
    return send_from_directory(ROOT, "index.html")


@app.get("/<path:path>")
def static_files(path: str):
    if path.startswith("api/"):
        return jsonify({"ok": False, "error": "Not found"}), 404
    full = os.path.join(ROOT, path)
    if os.path.isdir(full) or not os.path.isfile(full):
        return jsonify({"ok": False, "error": "Not found"}), 404
    return send_from_directory(ROOT, path)


_tables_ready = False

@app.before_request
def _boot_tables():
    global _tables_ready
    if _tables_ready or not DATABASE_URL:
        return
    try:
        ensure_tables()
        _tables_ready = True
    except Exception:
        app.logger.exception("No se pudieron preparar tablas vertex_web_*")


if __name__ == "__main__":
    print("Preparando tablas vertex_web_* (sin tocar el resto de la BD)…")
    try:
        ensure_tables()
        _tables_ready = True
        print("Tablas listas.")
    except Exception as e:
        print(f"AVISO: no se pudo conectar/crear tablas aún: {e}")
    print(f"Vertex Software en http://localhost:{PORT}")
    print(f"Admin: http://localhost:{PORT}/admin.html  (usuario: {ADMIN_USER})")
    app.run(host="0.0.0.0", port=PORT, debug=False, threaded=True)
