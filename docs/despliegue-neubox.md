# Despliegue en Neubox — Autos y Motos de San Luis

> Guía de puesta en producción del **Core System (Fase 1)** en un VPS de Neubox.
> No contiene secretos: todas las credenciales se inyectan vía variables de entorno
> (`.env`, fuera de git) a partir de `.env.example`.

## 0. Prerrequisitos
- VPS Neubox con Ubuntu 22.04+ (2 GB RAM mínimo; 4 GB recomendado).
- Dominio(s) apuntando al VPS (`autosam.mx`, `app.autosam.mx`, `*.autosam.mx` para tenants).
- Acceso SSH con llave.
- `docker` y `docker compose` instalados en el servidor.

## 1. DNS
| Registro | Tipo | Valor | Uso |
|---|---|---|---|
| `app` | A | IP del VPS | API (backend Spring Boot) |
| `www` / raíz | A | IP del VPS | Frontend (SPA React) |
| `*` (wildcard) | A | IP del VPS | Tiendas por subdominio de cada tenant |

> El wildcard permite `agencia1.autosam.mx`, `agencia2.autosam.mx`, etc.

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
# Generar un JWT_SECRET seguro (OBLIGATORIO, >= 32 bytes):
openssl rand -base64 48
nano .env
```
> **Importante (GL-1/GL-2):** el backend **aborta el arranque en `prod`** si
> `JWT_SECRET` falta, es el placeholder o mide < 32 bytes. Y `SEED_ENABLED=false`
> desactiva el seeding demo (no se crean usuarios `admin123`/`demo123` en prod).
>
> `SPRING_PROFILES_ACTIVE=prod` activa **Flyway** + `ddl-auto=validate`.
> En el primer arranque Flyway aplica `V1__init_schema.sql` y `V2__fase1_evolution.sql`
> y Hibernate valida el esquema; si algo no coincide, el contenedor no levanta (protección).

## 4. Levantar la stack
```bash
docker compose up -d --build
docker compose ps
docker compose logs -f api | head -50   # verifica "Started AutosamApiApplication"
```
- API en `127.0.0.1:8080` (solo local; **no** expuesta al público, va detrás de Nginx - GL-3).
- PostgreSQL con volumen `pgdata` (persistente).
- Fotos en volumen `uploads` montado en `STORAGE_PATH` (persistente).

## 5. Build del frontend (SPA)
```bash
# El dominio de la API se embebe en el build vía VITE_API_URL.
# Ya está en .env.production (= https://app.autosam.mx). Si cambia el dominio, edítalo.
npm ci
npm run build          # genera dist/
ls dist                # verifica index.html + assets/
```
> Sirve `dist/` con Nginx (bloque 6b). Si `VITE_API_URL` quedara vacío, el bundle
> apuntaría a `http://localhost:8080` - por eso existe `.env.production`.

## 6. Reverse proxy + SSL (Nginx + Certbot)

### 6a. Backend (API) - `app.autosam.mx`
```nginx
# /etc/nginx/sites-available/autosam-api
server {
    listen 80;
    server_name app.autosam.mx;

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

### 6b. Frontend (SPA) - `autosam.mx`, `www` y `*.autosam.mx`
```nginx
# /etc/nginx/sites-available/autosam-web
server {
    listen 80;
    server_name autosam.mx www.autosam.mx *.autosam.mx;

    client_max_body_size 24M;
    root /var/www/autosam/dist;
    index index.html;

    location / {                       # SPA: cualquier ruta cae a index.html
        try_files $uri $uri/ /index.html;
    }
}
```
```bash
sudo mkdir -p /var/www/autosam && sudo cp -r dist /var/www/autosam/
sudo ln -s /etc/nginx/sites-available/autosam-api /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/autosam-web /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 6c. Certificados SSL
```bash
# Dominios SIN wildcard (HTTP-01) -> vale el plugin nginx:
sudo certbot --nginx -d app.autosam.mx -d autosam.mx -d www.autosam.mx
```
> **CRÍTICO:** el wildcard `*.autosam.mx` requiere **DNS-01**, NO HTTP-01.
> `certbot --nginx -d '*.autosam.mx'` **FALLA**. Usa el plugin DNS de tu proveedor
> o el modo manual:
> ```bash
> sudo certbot certonly --manual --preferred-challenges dns -d '*.autosam.mx' -d autosam.mx
> # Crea en el panel DNS de Neubox el registro TXT _acme-challenge que certbot indique.
> ```
> Con el certificado wildcard emitido, añade en los server blocks:
> `listen 443 ssl;` + `ssl_certificate` / `ssl_certificate_key` apuntando al cert.

## 7. Operación
- **Respaldos**: `docker compose exec postgres pg_dump -U $DATABASE_USER $POSTGRES_DB > backup.sql` (cron diario) y respaldo del volumen `uploads`.
- **Actualizaciones**: `git pull` -> `docker compose up -d --build` -> `npm ci && npm run build` (si cambió el frontend). Flyway aplica migraciones nuevas automáticamente; `validate` garantiza consistencia.
- **Logs**: `docker compose logs -f api`.
- **Salud**: `GET /actuator/health` responde `{"status":"UP"}`.

## 8. Checklist de go-live
- [ ] `.env` con secretos reales y **no** versionado en git.
- [ ] `JWT_SECRET` con `openssl rand -base64 48` (>= 32 bytes) y `SEED_ENABLED=false`.
- [ ] DNS (incl. wildcard) propagado.
- [ ] `docker compose ps` con `postgres` (healthy) y `api` (running).
- [ ] `flyway_schema_history` con `V1`, `V2` aplicadas.
- [ ] Frontend `dist/` servido por Nginx apuntando a `https://app.autosam.mx`.
- [ ] HTTPS activo (certbot; wildcard vía **DNS-01**) y `CORS_ORIGINS` con dominios reales.
- [ ] Healthcheck `UP` y respaldo programado.

> Verificación automática de estos puntos: `docs/verify-go-live.sh`.
