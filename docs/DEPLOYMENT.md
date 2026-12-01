# Deploy with Atlas, Render and Vercel

Run the checks locally first: `npm test`, `npm run test:integration`, `npm run build`.

## 1. MongoDB Atlas

- Create a free cluster and a database user limited to the `gopratle` database.
- Obtain the driver connection string, with `/gopratle` as the database name. URL-encode password characters when required.
- Keep the URI in Render's secret environment settings. Never put it in Git or a `NEXT_PUBLIC_` variable.
- Add the Render service's outbound IP ranges to the Atlas network access list after creating the service. Use the ranges shown in the Render dashboard.

## 2. Render API

- Create a Blueprint from this repository using `render.yaml` (repository root).
- Set `MONGODB_URI` and `FRONTEND_ORIGIN` (the exact Vercel production origin, without a trailing slash). The first deploy may need a redeploy once Atlas permits Render's IPs.
- Confirm `https://YOUR-API.onrender.com/api/health` returns HTTP 200 and `{"status":"ok","database":"connected"}`.
- The free service may sleep when idle. Wake it using the health endpoint before a demo; the UI keeps the brief when a request times out.

## 3. Vercel frontend

- Import this repository. Choose **Next.js**, root directory **frontend**, and Node.js **24.x**.
- Enable inclusion of source files outside the root directory so the `shared` workspace is available. Keep the npm workspace/lockfile install detected by Vercel.
- Set `NEXT_PUBLIC_API_URL=https://YOUR-API.onrender.com` before building. This is a public API base URL, not a secret.
- Deploy. Put the returned production origin into Render's `FRONTEND_ORIGIN` and redeploy the API. Preview domains need their own explicit allowed origin; comma-separated origins are supported.
- If the API URL changes, update the Vercel variable and redeploy the frontend because `NEXT_PUBLIC_` values are embedded at build time.

## Final check

Submit one brief for each category. In Atlas, inspect `gopratle.requirements` and filter on `{ category: "planner" }`, `{ category: "performer" }`, or `{ category: "crew" }`. Verify `details`, numeric `budget`, timestamps, and the reference `_id` against the browser receipt.

No deployment is claimed until the production health check and a real submission succeed. Authentication, provider matching and an admin dashboard are intentionally beyond this assignment.

Provider references: [Vercel monorepo setup](https://vercel.com/docs/monorepos/monorepo-faq), [Render outbound IP ranges](https://render.com/docs/outbound-ip-addresses), [Render free service behavior](https://render.com/docs/free), [Atlas network access](https://www.mongodb.com/docs/atlas/security/ip-access-list/).
