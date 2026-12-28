# ScamRoute Frontend

ScamRoute is an informational digital-safety tool that helps people review
warning signs and find safer next steps. This phase contains a React/Vite
frontend only. Dashboard metrics, history, and the example analysis are
illustrative; there is no authentication or analysis backend connected.

## Start the frontend

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Useful commands

```sh
npm run lint
npm run build
npm run preview
```

## Frontend/API boundary

API calls are isolated under `src/services/`. To connect a future backend,
configure `VITE_API_BASE_URL` in a local `.env` file with the API origin.
Never place database credentials, session secrets, or AI provider keys in
`VITE_` variables; those belong only on the server.

Without an API origin, the analysis and authentication forms show an explicit
message and do not send or save the entered information. No OCR engine, AI
model, RAG service, or database is included in this frontend phase.
