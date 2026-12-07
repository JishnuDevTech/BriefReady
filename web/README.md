# BriefReady web

## Development

Start the API in one terminal:

```bash
cd backend
fastapi dev app/main.py
```

Then start the web app:

```bash
cd web
npm install
npm run dev
```

The Vite server proxies `/api` and `/health` to `http://127.0.0.1:8000`, so browser requests work from local and forwarded Codespaces URLs without exposing a separate API port.

For Firebase Hosting, set `VITE_API_URL` to the public URL of the deployed FastAPI service before building. The Hosting domains are not the API host.

## Firebase

Copy `.env.example` to `.env`, add the Firebase web app values, and restart Vite. Enable Email/Password and Google providers in Firebase Authentication and apply [`firestore.rules`](./firestore.rules) to the Firestore database. See the repository [README](../README.md) for setup details.

Firebase configuration is public client configuration, not a secret. Restrict its API key and keep Firestore rules active.
