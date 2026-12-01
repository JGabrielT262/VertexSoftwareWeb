"""Servidor local de Vertex Global: sitio + API admin.

La aplicación vive en api/index.py (la misma que usa Vercel en producción).
Uso local:  python servidor.py  →  http://localhost:5510
"""
from api.index import ADMIN_USER, PORT, app, ensure_tables
import api.index as core

if __name__ == "__main__":
    print("Preparando tablas vertex_web_* (sin tocar el resto de la BD)…")
    try:
        ensure_tables()
        core._tables_ready = True
        print("Tablas listas.")
    except Exception as e:
        print(f"AVISO: no se pudo conectar/crear tablas aún: {e}")
    print(f"Vertex Global en http://localhost:{PORT}")
    print(f"Admin: http://localhost:{PORT}/admin.html  (usuario: {ADMIN_USER})")
    app.run(host="0.0.0.0", port=PORT, debug=False, threaded=True)
