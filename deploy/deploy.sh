#!/usr/bin/env bash
# Despliegue/actualización en el VPS. Ejecutar desde /var/www/vacacionesencadiz
set -euo pipefail

echo "→ Actualizando código…"
git pull

echo "→ Dependencias e inicialización de la API…"
cd api
npm ci --omit=dev
npm run seed          # no hace nada si ya hay un viaje; usa seed:reset para recargar
cd ..

echo "→ Compilando el frontend…"
cd web
npm ci
npm run build
cd ..

echo "→ Reiniciando el servicio…"
sudo systemctl restart vacaciones

echo "✅ Desplegado. https://cadiz.duarteborras.com"
