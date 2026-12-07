# BriefReady
AI-powered project requirement clarification platform that transforms vague client requests into structured, actionable project briefs.

## Repository

- `web/` - React + Vite web application
- `backend/` - FastAPI API with Gemini integration and evidence validation

## Run the web application

```bash
cd web
npm install
npm run dev
```

The web app is available at `http://localhost:5173`.

During development, Vite proxies `/api` and `/health` to the backend on port `8000`, so the API does not need a separate browser port. Set `VITE_API_URL` to the deployed API URL for production builds.

## Firebase authentication

The web app includes Firebase email/password and Google sign-in, password reset, and a first-login role choice for freelancers or clients. Copy `web/.env.example` to `web/.env` and add the Firebase web app configuration values. Then enable Email/Password and Google under Firebase Authentication, create a Firestore database, and apply `web/firestore.rules`. Restart Vite after changing `.env`.

Firebase web configuration is used in the browser and is not a server secret. Restrict its API key to the intended web domains and keep Firestore rules enabled. User role records are stored in Firestore; pasted project requests are not.

Without Firebase settings, the app provides an explicit, temporary preview mode so the web workflow can still be tried before configuring a Firebase project.

## Free backend deployment on Render

The root `render.yaml` defines a free Python web service. In Render, create a Blueprint from this GitHub repository and select the `free` plan. Render will provide the service's public URL, typically `https://briefready-api.onrender.com`. Free services sleep after 15 minutes without traffic; the first request after sleep can take about a minute. Render free services can be suspended if monthly free quotas are exhausted.

```bash
curl https://YOUR-RENDER-SERVICE.onrender.com/health
```

## Deploy web to Firebase Hosting

After Render has deployed the API, create `web/.env` with the API's public base URL. Do not include `/api/v1` or a trailing slash:

```env
VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com
```

Then build and deploy from the repository root. Hosting is configured to publish the `briefready` site:

```bash
cd web && npm run build
cd ..
npx --yes firebase-tools deploy --only hosting --project briefready-2b71b
```

Firebase Hosting is static; the Render URL is the API URL. Don't put `briefready.web.app` or `briefready.firebaseapp.com` in `VITE_API_URL`.

## Run the API

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
fastapi dev app/main.py
```

The API is available at `http://localhost:8000`, with documentation at `/docs`.

Add `GEMINI_API_KEY` to `.env` to enable Gemini analysis. Without a key, the API uses an evidence-aware fallback analyser so the complete workflow remains usable for development and demonstrations.

## Privacy

BriefReady sends the submitted request to Gemini only when `GEMINI_API_KEY` is configured. The MVP does not store client messages or require account creation. Use a managed database and a production data-retention policy before storing requests.
