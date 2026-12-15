#!/usr/bin/env bash
# ============================================================
# verify-go-live.sh — Verificación automática de go-live (GL-7)
# ------------------------------------------------------------
# Ejecuta comprobaciones del estado de producción en el VPS.
# NO contiene secretos: solo verifica presencia/estado.
#
# Uso:  bash docs/verify-go-live.sh https://app.autosam.mx
# ============================================================
set -u

API_URL="${1:-https://app.autosam.mx}"
fail=0
ok()   { printf '  [OK]   %s\n' "$1"; }
warn() { printf '  [WARN] %s\n' "$1"; }
err()  { printf '  [FAIL] %s\n' "$1"; fail=$((fail+1)); }

echo "== 1) Variables de entorno (.env) =="
if [ -f .env ]; then
  ok ".env existe"
  for v in DATABASE_PASSWORD JWT_SECRET CORS_ORIGINS STORAGE_PATH SPRING_PROFILES_ACTIVE SEED_ENABLED; do
    if grep -q "^${v}=" .env 2>/dev/null; then ok "$v definido"; else err "$v ausente en .env"; fi
  done
  if grep -q "^SEED_ENABLED=false" .env 2>/dev/null; then ok "SEED_ENABLED=false"; else warn "SEED_ENABLED no es 'false' (riesgo de datos demo)"; fi
  if grep -q "^SPRING_PROFILES_ACTIVE=prod" .env 2>/dev/null; then ok "SPRING_PROFILES_ACTIVE=prod"; else warn "perfil no es 'prod'"; fi
  js=$(grep "^JWT_SECRET=" .env 2>/dev/null | cut -d= -f2-)
  if [ -n "${js:-}" ] && [ "${#js}" -ge 32 ]; then ok "JWT_SECRET longitud >= 32"; else warn "JWT_SECRET corto (<32): el backend fallará en prod"; fi
else
  err ".env no existe (copia .env.example a .env)"
fi

echo "== 2) Contenedores =="
if command -v docker >/dev/null 2>&1; then
  if docker compose ps --format '{{.Service}} {{.State}}' 2>/dev/null | grep -q "postgres running"; then
    ok "postgres running"
  else
    err "postgres no está running"
  fi
  if docker compose ps --format '{{.Service}} {{.State}}' 2>/dev/null | grep -qE "api (running|Up)"; then
    ok "api running"
  else
    err "api no está running"
  fi
else
  warn "docker no disponible en este host"
fi

echo "== 3) Health de la API =="
if command -v curl >/dev/null 2>&1; then
  code=$(curl -s -o /dev/null -w '%{http_code}' "${API_URL}/actuator/health" 2>/dev/null || echo 000)
  if [ "$code" = "200" ]; then ok "GET /actuator/health -> 200"; else err "GET /actuator/health -> ${code}"; fi
else
  warn "curl no disponible"
fi

echo
if [ "$fail" -eq 0 ]; then
  echo "=== RESULTADO: TODO OK ==="
  exit 0
else
  echo "=== RESULTADO: ${fail} fallo(s) — revisar antes del go-live ==="
  exit 1
fi
