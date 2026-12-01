# Deployment

Live frontend: [GoPratle](https://gopratle-kappa.vercel.app) · [API health](https://gopratle-api-9izp.onrender.com/api/health)

## Frontend — Vercel

- Framework: Next.js; Node.js: 24.x; root directory: `frontend`.
- Include source files outside the root directory for the `shared` workspace.
- Set `NEXT_PUBLIC_API_URL` to the Render API origin before building.
- Deploy through the Vercel CLI or a connected GitHub repository. Rebuild after changing the API URL.

## Backend — Render

- `render.yaml` defines a reproducible free Node.js service.
- Set `MONGODB_URI` privately and `FRONTEND_ORIGIN` to the exact frontend origin.
- The existing service loads its MongoDB configuration from `/etc/secrets/backend.env`; its start command is `node --env-file=/etc/secrets/backend.env backend/src/server.js`.
- Allow Render's outbound IP ranges in Atlas. Database: `gopratle`; collection: `requirements`.
- `/api/health` returns HTTP 200 when MongoDB is connected.

Render's free service may sleep after inactivity. The form retains the brief if a request times out.
