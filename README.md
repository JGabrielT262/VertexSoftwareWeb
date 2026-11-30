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

## Deploy (recomendado: Railway)

Este stack es **Flask + PostgreSQL**. Encaja mejor en **Railway** (donde ya está la BD) que en Vercel (pensado para front estático / serverless).

1. Sube este repo a GitHub.
2. En Railway: New Project → Deploy from GitHub → selecciona este repo.
3. Variables de entorno: `DATABASE_URL`, `SECRET_KEY`, `ADMIN_USER`, `ADMIN_PASS`, `SESSION_COOKIE_SECURE=true`.
4. Genera dominio público.

### ¿Y Vercel?

Puedes hospedar solo el HTML estático en Vercel, pero el login, las solicitudes y la analítica **necesitan el backend Flask**. Lo práctico: sitio + API en Railway.
