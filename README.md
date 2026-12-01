# GoPratle

Four-step event requirement posting: basics → category details → logistics → review and save. JavaScript, Next.js App Router, plain CSS, Express and MongoDB/Mongoose.

**Live:** [GoPratle](https://gopratle-kappa.vercel.app) · [API health](https://gopratle-api-9izp.onrender.com/api/health)

## Run

Requires Node.js 24 (`nvm use`) and a local MongoDB server or Atlas URI.

```sh
npm ci
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local
# Configure MONGODB_URI in backend/.env, then:
npm run dev
```

Frontend: `http://localhost:3000`. API: `http://localhost:4000/api/health`.

```sh
npm test                  # validation and API failure cases
npm run test:integration  # real temporary MongoDB; downloads mongod on first run
npm run build             # Next.js production build
```

## Structure

```text
frontend/
  app/          # page.js (client), layout, plain CSS
  components/   # fields, icons, category fields, review
backend/
  src/          # Express app, Mongoose models, startup
  test/         # API tests
  integration/  # real MongoDB persistence tests
shared/         # category fields and validation used by both apps
render.yaml     # Render API configuration
```

`POST /api/requirements` saves typed planner, performer or crew documents in the `requirements` collection. Validation runs on both sides; retries use a unique submission ID. Drafts stay in the browser until posting. One category per brief; budgets are total INR amounts; category-specific fields are reasonable assumptions because the brief does not prescribe them.

## Deployment

- **Vercel:** root directory `frontend`, Node.js 24.x, include source files outside the root directory. Set `NEXT_PUBLIC_API_URL` to the Render API origin before building.
- **Render:** use `render.yaml`. Configure private `MONGODB_URI` and set `FRONTEND_ORIGIN` to the exact frontend origin. Allow Render's outbound IP ranges in Atlas.
- Database: `gopratle`; collection: `requirements`. Render's free API may take time to wake after inactivity.

Authentication and provider matching are outside the current scope.

