#!/bin/sh
# Arranca la API en local con H2 persistente (perfil dev)
cd "$(dirname "$0")"
pkill -9 -f autosam-api.jar 2>/dev/null
exec java -jar target/autosam-api-1.0.0.jar --spring.profiles.active=dev
