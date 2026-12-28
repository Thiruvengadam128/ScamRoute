# ScamRoute

ScamRoute is an informational digital-safety platform that helps people
understand suspicious messages, spot warning signs, and choose safer next
steps. It does not provide guaranteed scam verdicts.

## Current implementation

- React and Vite frontend
- Express API with MongoDB/Mongoose
- Phase 4 account registration, login, logout, and profile API
- Bcrypt password hashing and versioned, one-hour JWT bearer tokens
- Versioned, explainable English/Tamil scam rules with redacted evidence
- Explainable text analysis and local Tesseract English/Tamil screenshot OCR
- Opt-in redacted saving and owner-scoped saved reads
- Owner-scoped incidents with localized guidance, private history, and status
  updates
- Optional, opt-in local Ollama explanations with validated structured output
- Curator-only official-document ingestion, local Ollama embeddings, and
  evidence-grounded knowledge retrieval
- Static URL risk analysis with optional consent-gated domain reputation
- URL analysis reuses local Ollama and verified knowledge retrieval
- External AI providers and saved-analysis deletion are not implemented

## Requirements

- Node.js 22 or newer
- MongoDB Community Server running locally, or a MongoDB Atlas URI

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Unique secret of at least 32 characters for JWT signing |
| `PORT` | No | API port; defaults to `5000` |
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `CLIENT_URL` | No | Allowed frontend origin; defaults to `http://localhost:5173` |
| `AI_ENABLED` | No | Set to `true` to enable optional Ollama inference; defaults to `false` |
| `OLLAMA_BASE_URL` | No | Ollama loopback address; defaults to `http://127.0.0.1:11434` |
| `OLLAMA_MODEL` | No | Ollama model tag; defaults to `qwen2.5:3b` |
| `AI_TIMEOUT_MS` | No | Inference timeout in milliseconds; defaults to `120000` |
| `RAG_ENABLED` | No | Enables optional local knowledge retrieval; defaults to `false` |
| `OLLAMA_EMBEDDING_MODEL` | No | Local Ollama embedding model; defaults to `nomic-embed-text:latest` |
| `RAG_EMBEDDING_TIMEOUT_MS` | No | Embedding timeout in milliseconds; defaults to `120000` |
| `RAG_CHUNK_SIZE` | No | Whitespace-token chunk size; defaults to `650` |
| `RAG_CHUNK_OVERLAP` | No | Overlap between document chunks; defaults to `80` |
| `RAG_TOP_K` | No | Maximum retrieved chunks; defaults to `4` |
| `RAG_SIMILARITY_THRESHOLD` | No | Minimum cosine similarity from `0` to `1`; defaults to `0.45` |
| `RAG_EMBEDDING_BATCH_SIZE` | No | Chunks per embedding request; defaults to `8` |
| `URL_REPUTATION_ENABLED` | No | Enables optional domain-only provider lookups; defaults to `false` |
| `GOOGLE_SAFE_BROWSING_API_KEY` | No | Optional server-only Google Safe Browsing key |
| `VIRUSTOTAL_API_KEY` | No | Optional server-only VirusTotal key |
| `URL_REPUTATION_TIMEOUT_MS` | No | Provider request timeout; defaults to `5000` |
| `OCR_TIMEOUT_MS` | No | OCR worker timeout in milliseconds; defaults to `90000` |
| `TESSDATA_DIR` | No | Local directory containing `eng.traineddata` and `tam.traineddata`; defaults to `server/tessdata` |

## Start the backend

```powershell
Set-Location server
npm install
npm run download:ocr-data
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The download command fetches pinned English and Tamil models from the official
Tesseract `tessdata_fast` repository. Language data is required for OCR and is
ignored by Git; it is not downloaded during API requests.

Put the generated value in `server/.env` as `JWT_SECRET`. Configure
`MONGODB_URI` if MongoDB is not using the local default, then run:

```powershell
npm test
```

Start the backend in its own terminal:

```powershell
npm run dev
```

The API listens on `http://localhost:5000`; check
`http://localhost:5000/api/health`.

## Start the frontend

In a separate terminal:

```powershell
Set-Location client
npm install
Copy-Item .env.example .env
```

The example configures the local backend URL. For a hosted frontend, set
`VITE_API_BASE_URL` to the public HTTPS API origin before building:

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

Then run `npm run dev` and open the Vite URL. The frontend keeps the returned
JWT in memory only; refreshing the page signs the user out locally.

## Authentication endpoints

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Bearer token |
| GET | `/api/auth/me` | Bearer token |

Registration JSON uses `name`, `email`, and `password`. Login uses `email`
and `password`. Successful registration and login return `{ user, token }`.
Protected requests use `Authorization: Bearer <token>`. Logout increments the
account token version, invalidating previously issued access tokens.

## Text analysis

`POST /api/analyze/text` accepts `{ "text": "...", "language": "en" }`.
`saveConsent` defaults to `false`; setting it to `true` requires a bearer
token and saves only a redacted preview and analysis. The original message is
never stored. The rules-only result includes a capped 0–100 heuristic point
score, Low/Medium/High/Critical level, an inconclusive/suspicious/high-risk
assessment, matched indicators, evidence, uncertainty, and safe next steps.
The score is not a fraud probability. Analysis requests are limited to 30 per
15 minutes, in addition to the API-wide limit.

Score bands are Low 0–14, Medium 15–34, High 35–59, and Critical 60–100.
No matched rules yields an inconclusive result; matched rules below 60 are
suspicious; 60 or above is high-risk. The 0–100 value is summed rule points,
capped at 100, not a calibrated probability.

The text, screenshot, email, and URL tabs are enabled. Optional RAG uses only
curator-imported, verified documents; user URLs are never fetched during
analysis.

## Screenshot OCR

The screenshot workflow accepts PNG and JPEG images up to 5 MB. The API
validates MIME type and file signature, decodes and preprocesses the image
with Sharp, and runs local Tesseract OCR with English (`eng`) or Tamil (`tam`)
language data. Upload and OCR progress are reported separately. Screenshots
are held in memory only, are not saved, and are never sent to Ollama. OCR
output is shown in an editable field; the frontend sends text to the analysis
endpoint only after the user reviews and confirms it.

OCR is limited to 10 uploads per 15 minutes. If language files are missing,
install them from the backend folder:

```powershell
Set-Location server
npm run download:ocr-data
```

For a manual API check, start the backend and run from the project root:

```powershell
$baseUrl = 'http://localhost:5000'
curl.exe --silent --show-error `
  -F "image=@.\server\tests\fixtures\ocr-english.png;type=image/png" `
  -F "language=en" "$baseUrl/api/analyze/image"
```

The endpoint returns newline-delimited JSON progress events followed by an
editable `extractedText` result. In Postman, send a `POST` request to
`http://localhost:5000/api/analyze/image` as **form-data** with an `image`
file and `language` text field (`en` or `ta`). To analyze corrected text,
review it first, then send the confirmed text to `POST /api/analyze/text`;
OCR itself never creates a saved analysis.

## Optional local AI

The rule engine always runs first and works without Ollama. Install Ollama
from [ollama.com/download](https://ollama.com/download), then pull the
configurable starter model from PowerShell:

```powershell
ollama pull qwen2.5:3b
```

Set `AI_ENABLED=true` in `server/.env`; keep `OLLAMA_BASE_URL` on a loopback
address and choose an installed `OLLAMA_MODEL` tag. Restart the API and check
`GET http://localhost:5000/api/ai/status`. The API status response does not
expose the local endpoint or model configuration. AI remains off for each
analysis unless the user explicitly selects the optional AI checkbox. Only
redacted text and rule indicators are sent to Ollama. AI explanations are
validated, labeled, temporary to the response, and cannot alter rule scores,
indicators, or evidence. Timeout, unavailable model, and invalid output all
leave the rule-based result intact.

The `qwen2.5:3b` value is a configurable starter, not a claim of validated
Tamil quality. Before production use, evaluate the selected model's license,
hardware and latency needs, and English/Tamil quality for the intended use.

## Curated knowledge retrieval (RAG)

RAG is optional and disabled by default. Install Ollama and pull both the chat
and embedding models from the backend project:

```powershell
Set-Location server
ollama pull qwen2.5:3b
ollama pull nomic-embed-text
```

Set `AI_ENABLED=true` and `RAG_ENABLED=true` in `server/.env`, choose the
installed tags with `OLLAMA_MODEL` and `OLLAMA_EMBEDDING_MODEL`, then restart
the API. Ollama must remain on the server's loopback address. The analysis
form's local-AI consent also controls embedding the redacted message for
retrieval. Private incident history is not sent. The deterministic rule score
and indicators remain separate and unchanged; weak or missing retrieval is
reported as insufficient evidence, never as proof of safety.
Curator imports also require the embedding model to be available, even if
query-time retrieval is disabled.

Only knowledge curators and platform administrators can import documents.
Create an account, then grant its role directly in the trusted local MongoDB
instance (replace the example address with the account you registered):

```powershell
mongosh 'mongodb://127.0.0.1:27017/scamroute' `
  --eval 'db.users.updateOne({email:"curator@example.invalid"},{$set:{role:"knowledge_curator"}})'
```

Sign in with that account and open `/admin`. Imports accept PDF, TXT, and HTML
files up to 10 MB from the manually curated I4C, National Cyber Crime Reporting
Portal, CERT-In, and RBI domains. Source URLs must be HTTPS on the exact
allowlist; ScamRoute never fetches them. PDF text is extracted locally (scanned
PDFs are not OCRed in this phase), scripts/styles are removed from HTML, and
uploads remain in memory. Extracted chunks and vectors are stored in MongoDB;
each import starts unverified. Review the document and its official source link
before selecting **Verify**. Only verified documents are retrieved. If the
embedding model changes, use **Re-index** for each document to regenerate its
vectors.

The result page shows retrieved document titles, organisations, page/section
references, excerpts, relevance scores, and official links separately from the
AI-generated explanation. Retrieval defaults to 650 whitespace tokens per
chunk, 80 tokens overlap, top 4 chunks, and a 0.45 cosine threshold. Tune these
settings only after evaluating relevance on representative English, Tamil,
and code-switched queries. A result with no reliable source is labeled
insufficient; rule-based analysis still works.

Example safe test queries:

- English: `A message says my bank account will be restricted unless I update KYC today.`
- Tamil: `உங்கள் வங்கி கணக்கு முடக்கப்படும் என்று கூறி இன்று KYC புதுப்பிக்கச் சொல்கிறது.`

Do not use real OTPs, passwords, PINs, or payment credentials in tests.

To import by API, sign in as a curator and upload one file as `document` with
multipart fields `title`, `sourceUrl`, `language` (`en` or `ta`), and optional
ISO `publicationDate` to `POST /api/admin/knowledge`. The response leaves the
document unverified; review it with
`PATCH /api/admin/knowledge/:id/verification` and body
`{"verificationStatus":"verified"}`. `GET /api/admin/knowledge` lists records,
and `POST /api/admin/knowledge/:id/reindex` rebuilds a document's vectors.

## URL analysis

The analysis workspace and dashboard link support `POST /api/analyze/url`.
The deterministic service inspects URL syntax, protocol, host, IP literals,
known shorteners, possible brand lookalikes, subdomain depth, URL terms,
query-parameter names, encoding, URL/path lengths, and unusual ports. Scores
are explainable heuristic points, not probability or a verdict. The endpoint
never resolves DNS or opens, downloads, follows redirects from, or previews
the submitted site. Local/private/reserved destinations are rejected.

AI and curated RAG reuse the existing server-side Ollama services and require
the per-analysis AI consent. They receive only generic URL structure,
recognized terms, safe query-key names, and rule indicators, not raw host or
URL values, query values, fragments, credentials, page content, or private
incident history. Verified knowledge citations are returned separately from
the AI explanation and URL rules.

Google Safe Browsing and VirusTotal adapters are optional. Keep
`URL_REPUTATION_ENABLED=false` for local-only use. If configured, place API
keys only in `server/.env`; never add them to a `VITE_` variable. The browser
requires a separate reputation-consent checkbox for each request. Only the
domain root is sent to the configured provider, not the URL path, query,
fragment, or embedded credentials. Provider use is subject to their current
terms, availability, and rate limits; do not assume unlimited free access.
Without keys, the feature falls back to static URL analysis.

Saved URL analysis reuses the existing Analysis collection and owner checks.
After explicit save consent it stores a sanitized URL preview and structured
result; credentials, query, fragment, and secret-like path segments are
removed or redacted. Source document IDs use the existing knowledge references.

Manual local check from PowerShell:

```powershell
$baseUrl = 'http://localhost:5000'
$urlBody = @{
  url = 'https://example.com/login?next=account'
  language = 'en'
  aiConsent = $false
  reputationConsent = $false
  saveConsent = $false
} | ConvertTo-Json
Invoke-RestMethod "$baseUrl/api/analyze/url" -Method Post `
  -ContentType 'application/json' -Body $urlBody
```

In the UI, select **Suspicious URL** or use **Check a suspicious URL without
opening it** on the dashboard. Test examples are illustrative only. Never
open a suspicious link to test it.

Manual analysis check with Ollama and RAG enabled:

```powershell
$baseUrl = 'http://localhost:5000'
$analysisBody = @{
  text = 'A message says my bank account will be restricted unless I update KYC today.'
  language = 'en'
  aiConsent = $true
} | ConvertTo-Json
Invoke-RestMethod "$baseUrl/api/analyze/text" -Method Post `
  -ContentType 'application/json' -Body $analysisBody
```

The response contains `knowledgeBase.status` and only retrieved verified
sources. `insufficient_evidence`, `disabled`, provider errors, and
`not_requested` are explicit states; no source or AI output can change the
rule-based score or indicators.

For a saved analysis, `GET /api/analyses` lists only the current user's saved
records and `GET /api/analyses/:id` returns a record only to its owner.

## Incident management

Incidents can be created only from a saved analysis owned by the signed-in
user. The API records a selected situation category, localized safe-response
checklist, status, timestamps, and a link to the analysis; it does not accept
free-form incident notes or credential values.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/incidents` | Create from `analysisId`, `exposureState`, and optional `language` (`en`/`ta`) |
| GET | `/api/incidents` | List the signed-in user's incidents and linked analysis summaries |
| GET | `/api/incidents/:id` | Read one owned incident |
| PATCH | `/api/incidents/:id` | Set status to `open`, `in_progress`, or `resolved` |

Supported `exposureState` values: `received_only`, `clicked_link`,
`entered_details`, `shared_otp_pin`, `transferred_money`, `installed_app`, and
`unsure`. The category `shared_otp_pin` records only that an exposure was
reported; never submit the actual code or PIN. Creating or updating incidents
is limited to 20 write requests per 15 minutes per client.

Manual incident flow: sign in, submit a message or URL with **Save a redacted
preview and analysis** selected, then use **Record what happened** on the
result. The resulting page shows the checklist and lets you update its status;
the record appears in **Incident history**. Refreshing logs you out locally,
so sign in again before opening owner-only records.

## Deployment notes

- Use Node.js 22+, MongoDB with authentication enabled, and a private network
  connection. Set `MONGODB_URI`, a unique 32+ character `JWT_SECRET`,
  `CLIENT_URL`, and `NODE_ENV=production` in the API host's secret manager.
- Build the frontend with its production `VITE_API_BASE_URL`; configure
  `CLIENT_URL` to the exact HTTPS frontend origin and terminate TLS at the
  hosting platform or reverse proxy.
- Ollama is optional. When enabled, install the chosen chat and embedding
  models on a private host reachable only by the API; do not expose Ollama
  publicly. Keep AI and reputation provider keys on the server.
- Configure MongoDB backups, access controls, monitoring, and retention for
  user-approved saved records before accepting real users. The app does not
  currently provide account deletion or saved-analysis deletion.
- GitHub Actions runs backend tests (including OCR with downloaded language
  data), frontend tests, lint, and production build. Docker is not included;
  deploy the API and static frontend separately using the host's supported
  Node.js and static-site runtimes.

Example rule cases include:

- Suspicious: `Send your OTP to verify this account using https://bit.ly/example.`
- Inconclusive: `Your bank statement is available in the official mobile app.`
- Tamil: `உங்கள் OTP-ஐ பகிரவும்.` (detected; do not use a real code)

With the API running, send text from PowerShell:

```powershell
$baseUrl = 'http://localhost:5000'
$analysisBody = @{
  text = 'Your bank account will be blocked unless KYC is updated today.'
  language = 'en'
  aiConsent = $false # Set true only after enabling Ollama and opting in.
} | ConvertTo-Json
Invoke-RestMethod "$baseUrl/api/analyze/text" -Method Post `
  -ContentType 'application/json' -Body $analysisBody
```

Check AI availability with:

```powershell
Invoke-RestMethod "$baseUrl/api/ai/status"
```

To exercise AI from PowerShell, set `aiConsent = $true` in the analysis body
after configuring the local model. The web form provides a separate optional
checkbox for the same per-analysis consent.

## Project validation commands

Run the backend suite from `server/` and the UI tests, lint, and production
build from `client/`:

```powershell
Set-Location server
npm test
Set-Location ..\client
npm test
npm run lint
npm run build
```

The client tests use Vitest, jsdom, and Testing Library. Production dependency
audits can be run with `npm audit --omit=dev` in `server/` and `npm audit` in
`client/`.

To save, add `saveConsent = $true` to the body and pass the bearer token in
`-Headers $headers`. Get a token by logging in:

```powershell
$loginBody = @{
  email = 'test.user@example.invalid'
  password = 'fictional-test-password'
} | ConvertTo-Json
$login = Invoke-RestMethod "$baseUrl/api/auth/login" -Method Post `
  -ContentType 'application/json' -Body $loginBody
$headers = @{ Authorization = "Bearer $($login.token)" }
$saveBody = @{
  text = 'A fictional message asking to share an OTP.'
  saveConsent = $true
} | ConvertTo-Json
Invoke-RestMethod "$baseUrl/api/analyze/text" -Method Post -Headers $headers `
  -ContentType 'application/json' -Body $saveBody
```

Without a valid token, save requests return HTTP 401.

## Manual authentication check (PowerShell)

With MongoDB and the API running, create a test account and inspect its
profile:

```powershell
$baseUrl = 'http://localhost:5000'
$body = @{
  name = 'Fictional Test User'
  email = 'test.user@example.invalid'
  password = 'fictional-test-password'
} | ConvertTo-Json
$account = Invoke-RestMethod "$baseUrl/api/auth/register" -Method Post `
  -ContentType 'application/json' -Body $body
$headers = @{ Authorization = "Bearer $($account.token)" }
Invoke-RestMethod "$baseUrl/api/auth/me" -Headers $headers
```

Repeat registration with the same email to verify HTTP 409, or post an
incorrect password to `/api/auth/login` to verify HTTP 401. To check logout,
run:

```powershell
Invoke-RestMethod "$baseUrl/api/auth/logout" -Method Post -Headers $headers
```

Requests to `/api/auth/me` with no token, a malformed token, or the logged-out
token return HTTP 401. In Postman, use the same JSON bodies and set the
Authorization type to **Bearer Token** for profile and logout requests.

See [server/README.md](./server/README.md) for backend configuration and
[docs/planning/api-documentation.md](./docs/planning/api-documentation.md) for
the API contract.
