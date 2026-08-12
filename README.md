# 🏴‍☠️ Cazadores del Tesoro en Cádiz

App web (PWA) para gamificar unas vacaciones familiares. El niño (**Iago**) completa retos por la
ciudad, gana **doblones** y los canjea por premios; **papá y mamá** aprueban los retos y editan el plan
desde un panel propio.

> Plan técnico completo: ver [`../PLAN.md`](../PLAN.md).

- **URL:** https://cadiz.duarteborras.com
- **Stack:** React + Vite (PWA) · Node + Fastify · SQLite
- **Reutilizable:** todo cuelga de un "viaje"; para otro viaje solo se cambian los datos de `data/`.

## Estructura

```
vacacionesencadiz/
├── data/datos-actividades.json   # semilla del viaje (editable)
├── api/                          # backend Node + Fastify + SQLite
├── web/                          # frontend React + Vite (PWA)
└── deploy/                       # Nginx, systemd, script de despliegue
```

## Puesta en marcha (local)

```bash
# 1) Backend
cd api
npm install
npm run seed          # crea la base de datos y carga el viaje
npm run dev           # API en http://localhost:3001

# 2) Frontend (en otra terminal)
cd web
npm install
npm run dev           # app en http://localhost:5173
```

El PIN inicial de padres es **1234** (cámbialo en `api/.env` antes de desplegar, variable `PARENT_PIN`).

## Despliegue

Ver [`deploy/`](deploy/) y la sección 7 de `PLAN.md`.
