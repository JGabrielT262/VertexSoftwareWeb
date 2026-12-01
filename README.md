# Vertex Software — Sitio web oficial

Sitio de marketing + panel admin (solicitudes, visitas y analítica).

## Local

```bash
pip install -r requirements.txt
cp .env.example .env   # completa DATABASE_URL y credenciales admin
python servidor.py
```

Abre http://localhost:5510 — Admin: `/admin.html`

## Base de datos

La BD puede ser compartida. Este proyecto **solo** crea/usa:

- `vertex_web_solicitudes`
- `vertex_web_visitas`

No hace DROP ni modifica otras tablas.

## Producción: GitHub → Vercel → www.vertexglobal.site

El sitio estático lo sirve la CDN de Vercel y la API (login, solicitudes, analítica)
corre como función Python en `api/index.py` (ver `vercel.json`).

1. Sube el repo a GitHub y en Vercel: **Add New → Project → Import** (Framework Preset: **Other**, sin build).
2. En **Settings → Environment Variables** agrega:
   - `DATABASE_URL` — la URL **pública** de PostgreSQL (en Railway: *Connect → Public Network*; la interna `*.railway.internal` no funciona desde Vercel).
   - `ADMIN_USER` y `ADMIN_PASS` — tu acceso al panel.
   - `SECRET_KEY` — una clave larga y aleatoria (firma la cookie de sesión del panel).
   - `SITE_URL` = `https://www.vertexglobal.site`
3. **Settings → Domains**: agrega `www.vertexglobal.site` y `vertexglobal.site` (redirigiendo a `www`).
4. Vuelve a desplegar (Redeploy) después de cambiar variables.
5. Comprueba `https://www.vertexglobal.site/api/health` → debe responder `"db": true, "admin_configured": true`.
6. Panel: `https://www.vertexglobal.site/admin.html`

### Analítica propia
Cada página registra visitante, sesión, página, fuente (Google, WhatsApp, Facebook…), país y ciudad
(cabeceras de geolocalización de Vercel), dispositivo, navegador, tiempo real en la página y scroll.
Los bots se descartan. En local la ubicación aparece como "Desconocido" porque esas cabeceras solo existen en Vercel.

### Google
`robots.txt` y `sitemap.xml` ya apuntan a `https://www.vertexglobal.site`. Registra el dominio en
Google Search Console y envía el sitemap.
