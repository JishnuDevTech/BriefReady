# BriefReady

**From a rough project idea to a brief freelancers can confidently bid on.**

BriefReady is a two-sided freelance marketplace designed to make the first step of hiring clearer. Clients explain what they want in everyday language; AI helps organize the request into a structured brief and a short set of follow-up questions. The client sets a budget and publishes the project. Freelancers browse open projects and send proposals with their price, timeline, experience, and approach.

> **Hackathon pitch:** BriefReady connects the dots between “I have an idea” and “I know what I’m hiring someone to build.”

**Live demo:** [briefready.web.app](https://briefready.web.app)

**API status:** [Render health check](https://briefready-api-4t8i.onrender.com/health) · [API docs](https://briefready-api-4t8i.onrender.com/docs)

## The problem

Many freelance projects begin with vague requests such as “I need a professional website.” Clients may not know which details a freelancer needs, and freelancers may have to guess about scope, budget, or timing. That leads to slow conversations, mismatched expectations, and proposals that are difficult to compare.

## Our solution

BriefReady turns project discovery and hiring into one guided workflow:

1. A client describes their idea in plain language.
2. The analysis service highlights what the client explicitly said, flags unclear or missing details, and prepares up to five focused clarification questions.
3. The client answers a few questions, sets a budget range and currency, and publishes the project to the open marketplace.
4. Freelancers browse the open briefs and submit proposals with a quote, delivery timeline, relevant experience, and a short pitch.
5. The client compares proposals, selects a freelancer, and follows the project through work submission and a client review.

The goal is not to replace the client’s judgment. BriefReady makes the project easier to understand so both sides can make a better-informed decision.

## Who it is for

- **Clients:** People or small businesses who need digital work and want help explaining the scope before hiring.
- **Freelancers:** Independent professionals looking for clear, public project opportunities and a structured way to explain their offer.

## Product workflow

### Client

- Create an account and choose the client workspace.
- Describe the project without needing technical language.
- Review the AI-organized brief and answer a finite set of questions one at a time.
- Set a minimum and maximum budget and currency.
- Publish the project for freelancers to discover.
- Review proposals side by side and choose a freelancer.
- Mark the work ready for review, then complete the project with a rating and written review.

### Freelancer

- Create an account and choose the freelancer workspace.
- Browse globally available open projects and review their brief, scope, and budget.
- Submit one proposal per project with a quote, timeline in days, relevant experience, and why the client should choose them.
- Track submitted, selected, and declined proposals.
- Work with the client in the project conversation after selection.
- Mark completed work ready for the client’s review and build a public review history.

## AI project analysis

The Python API uses Gemini when a `GEMINI_API_KEY` is configured. Its analysis is designed to distinguish explicit evidence from uncertainty: it extracts confirmed details with supporting quotes, identifies unclear wording, calls out missing decisions, suggests deliverables, and creates clarification questions. The marketplace limits the guided intake to at most five questions.

If no Gemini key is configured—or the AI response cannot be used—the API falls back to a lightweight, evidence-aware heuristic analyser. This keeps local demos and development usable without an AI credential. AI output is a starting point for the client to review, not a guarantee of project scope.

## Technology stack

| Area | Technology |
|---|---|
| Web application | React 19, Vite 8, React Router 7 |
| Styling and icons | Tailwind CSS 4, custom CSS, Lucide React |
| API | Python, FastAPI, Pydantic |
| AI analysis | Google Gen AI SDK, Gemini (optional; `gemini-2.0-flash` by default) |
| Authentication | Firebase Authentication (email/password and Google sign-in) |
| Database and live updates | Cloud Firestore with role- and participant-aware security rules |
| Frontend hosting | Firebase Hosting |
| API hosting | Render |
| Validation | Oxlint, Vite production build, Firestore Emulator rules tests |

## What is implemented

- Public landing page and account flows, including email/password, Google sign-in, password reset, and first-login role selection.
- Separate client and freelancer workspaces and dashboards.
- Guided project intake, AI analysis, brief creation, a maximum of five clarification questions, and budget capture.
- Public open-project browsing for freelancers.
- Project proposals with quote, currency, estimated days, experience, and proposal text.
- Client proposal inbox, freelancer selection, and project lifecycle states: open for bids, in progress, awaiting client review, and completed.
- Project conversations for the client and selected freelancer.
- Client ratings and written reviews, displayed as freelancer work history.
- Firestore rules that restrict project, proposal, message, and review access by role and participation.
- Emulator tests covering public project discovery, proposal privacy, selection, project completion, and reviews.
- Firebase Hosting and Render deployment configuration.

### Current MVP boundaries

BriefReady currently supports project discovery, proposals, selection, project communication, and reviews. It does **not** process payments, provide escrow, verify freelancer identities, or offer formal dispute resolution. Those features would need to be designed and tested before production use.

## Run locally

### 1. Configure Firebase

Copy the web environment template and supply the Firebase web app configuration:

```bash
cp web/.env.example web/.env
```

In Firebase Console, enable Email/Password and Google under **Authentication**, create a Firestore database, and apply [`web/firestore.rules`](web/firestore.rules). Restart Vite after changing environment values.

Firebase web configuration is client-side configuration, not a server credential. Restrict its API key to the intended domains and keep Firestore security rules enabled. Never put `GEMINI_API_KEY` in the web environment.

### 2. Start the API

In a terminal:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Optionally add `GEMINI_API_KEY` to `backend/.env` to enable Gemini analysis. Without it, the fallback analyser is used.

Start FastAPI:

```bash
fastapi dev app/main.py
```

The API runs at `http://localhost:8000`; interactive API documentation is at `http://localhost:8000/docs`.

### 3. Start the web app

In a second terminal:

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:5173`. In development, Vite proxies `/api` and `/health` to the local API at port 8000.

## Deploy

### API on Render

The repository includes [`render.yaml`](render.yaml) for the API service. Create a Render Blueprint from this repository and set `GEMINI_API_KEY` as a Render environment variable if Gemini analysis is desired. Check the service with:

```bash
curl https://YOUR-RENDER-SERVICE.onrender.com/health
```

### Web app on Firebase Hosting

Set the API base URL in `web/.env` before building. Use the Render service origin only—do not add `/api/v1` or a trailing slash:

```env
VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com
```

Then build and deploy from the repository root:

```bash
cd web
npm install
npm run build
cd ..
npx --yes firebase-tools deploy --only hosting,firestore:rules,firestore:indexes --project YOUR_FIREBASE_PROJECT_ID
```

Firebase Hosting serves the static web application; the FastAPI service remains the API host.

## Validation

Frontend lint and production build:

```bash
cd web
npm run lint
npm run build
```

Firestore security-rule tests use the local emulator (Java and Firebase CLI required):

```bash
npx --yes firebase-tools emulators:exec --project demo-briefready-marketplace --only firestore "cd web && npm run test:rules"
```

## Privacy and security notes

- Firebase Authentication handles account sign-in; user roles are stored in Firestore.
- Open project briefs are visible to signed-in freelancers. Proposal details are limited to the proposing freelancer and the project client; project conversations are limited to the client and selected freelancer.
- The project listing does not publish the client’s email address.
- When Gemini is enabled, the client’s submitted project description is sent to the configured Google AI service for analysis. Do not submit sensitive personal or confidential information.
- Keep environment files out of source control. `.env.example` files are templates; real values belong in ignored local environment files or hosting-provider secrets.

## Hackathon presentation outline

1. **Problem:** Vague freelance requests create scope confusion, slow conversations, and hard-to-compare offers.
2. **Solution:** BriefReady clarifies the brief, publishes it to a marketplace, and structures proposals in one workflow.
3. **Demo:** Enter a restaurant website idea, answer a few questions, set a budget, publish, submit two proposals, select one, and leave a review.
4. **Technology:** React/Vite, FastAPI/Python, Gemini, Firebase Authentication/Firestore/Hosting, and Render.
5. **Impact and next steps:** Better-aligned expectations for clients and freelancers; future work includes payments, identity verification, and dispute resolution.
