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

## Deploy web to Firebase Hosting

Set `VITE_API_URL` in `web/.env` to the public base URL of the deployed FastAPI service, for example `https://briefready-api.onrender.com` (no `/api/v1` suffix). Firebase Hosting serves static files and cannot reach a backend running on `localhost`. Then build and deploy from the repository root:

```bash
cd web && npm run build
cd ..
firebase deploy --only hosting --project YOUR_FIREBASE_PROJECT_ID
```

The Firebase project must have Hosting enabled and the Firebase CLI must be authenticated with access to that project.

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
