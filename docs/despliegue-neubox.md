# Despliegue en Neubox — Autos y Motos de San Luis

> Guía de puesta en producción del **Core System** (Fase 1) en un VPS de Neubox.
> No contiene secretos: todas las credenciales se inyectan vía variables de entorno
> (`.env`, fuera de git) a partir de `.env.example`.

## 0. Prerrequisitos
- VPS Neubox con Ubuntu 22.04+ (2 GB RAM mínimo).
- Dominio(s) apuntando al VPS (p. ej. `autosam.mx`, `app.autosam.mx`, `*.autosam.mx` para tenants).
- Acceso SSH con llave.
- `docker` y `docker compose` instalados en el servidor.

## 1. DNS
| Registro | Tipo | Valor | Uso |
|---|---|---|---|
| `app` | A | IP del VPS | API + panel |
| `www` / raíz | A | IP del VPS | Sitio público |
| `*` (wildcard) | A | IP del VPS | Tiendas por subdominio de cada tenant |

> El wildcard permite `agencia1.autosam.mx`, `agencia2.autosam.mx`, etc., resueltos
> por el mismo reverse proxy.

## 2. Preparar el servidor
```bash
sudo apt update && sudo apt install -y docker.io docker-compose-plugin nginx certbot python3-certbot-nginx git
sudo systemctl enable --now docker
```

## 3. Clonar y configurar
```bash
git clone https://github.com/FivelMttz/AUTOSAM.git && cd AUTOSAM
cp .env.example .env
# Editar .env con valores reales (DATABASE_PASSWORD, JWT_SECRET, CORS_ORIGINS, STORAGE_PATH...)
# Generar un JWT_SECRET seguro:
openssl rand -base64 48
nano .env
```
> `SPRING_PROFILES_ACTIVE=prod` activa **Flyway** + `ddl-auto=validate`.
> En el primer arranque Flyway aplica `V1__init_schema.sql` y `V2__fase1_evolution.sql`
> y Hibernate valida el esquema; si algo no coincide, el contenedor no levanta (protección).

## 4. Levantar la stack
```bash
docker compose up -d --build
docker compose ps
docker compose logs -f api | head -50   # verifica "Started AutosamApiApplication"
```
- API en `http://localhost:8080` (no expuesta directo al público; va detrás de Nginx).
- PostgreSQL con volumen `pgdata` (persistente).
- Fotos en volumen `uploads` montado en `STORAGE_PATH` (persistente).

## 5. Reverse proxy + SSL (Nginx + Certbot)
```nginx
# /etc/nginx/sites-available/autosam
server {
    listen 80;
    server_name app.autosam.mx autosam.mx *.autosam.mx;

    client_max_body_size 24M;   # subida de fotos (Módulo 2.3)

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/autosam /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d app.autosam.mx -d autosam.mx -d '*.autosam.mx'
```

## 6. Frontend
```bash
npm ci && npm run build     # genera dist/
# Servir dist/ con Nginx (otro server block) o subirlo al hosting estático.
# Apuntar VITE_API_URL al dominio de la API (https://app.autosam.mx) antes del build.
```

## 7. Operación
- **Respaldos**: `docker compose exec postgres pg_dump -U $DATABASE_USER $POSTGRES_DB > backup.sql` (cron diario) y respaldo del volumen `uploads`.
- **Actualizaciones**: `git pull` → `docker compose up -d --build`. Flyway aplica migraciones nuevas automáticamente; `validate` garantiza consistencia.
- **Logs**: `docker compose logs -f api`.
- **Salud**: `GET /actuator/health` responde `{"status":"UP"}`.

## 8. Checklist de go-live
- [ ] `.env` con secretos reales y **no** versionado en git.
- [ ] DNS (incl. wildcard) propagado.
- [ ] `docker compose ps` con `postgres` (healthy) y `api` (running).
- [ ] `flyway_schema_history` con `V1`, `V2` aplicadas.
- [ ] HTTPS activo (certbot) y `CORS_ORIGINS` con el dominio real.
- [ ] Healthcheck `UP` y respaldo programado.
