# ScamRoute Backend — Phase 9

The Express API connects to MongoDB before it starts listening and provides
secure authentication, deterministic text analysis, local English/Tamil
screenshot OCR, optional local Ollama explanations, curator-managed
evidence-grounded knowledge retrieval, and static URL risk analysis.
If MongoDB or required environment configuration is unavailable, startup
fails visibly.

## Local setup

Use Node.js 22 or newer and install MongoDB Community Edition locally, or
configure an existing MongoDB Atlas cluster. From this folder:

```powershell
npm install
npm run download:ocr-data
Copy-Item .env.example .env
```

The download command installs pinned English and Tamil `tessdata_fast` model
files from the official Tesseract repository into the ignored `tessdata`
directory. OCR remains unavailable until the selected model is installed;
other API features continue to work.

Edit the local `.env` only if needed. The example defaults to
`mongodb://127.0.0.1:27017/scamroute`; for Atlas, replace it with the
connection URI from your Atlas deployment. Generate a unique JWT secret with
`node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`
and set it as `JWT_SECRET`. Keep credentials private and never commit `.env`.
AI remains disabled unless `AI_ENABLED=true` is set.
Knowledge retrieval remains disabled unless `RAG_ENABLED=true` is set.

`CLIENT_URL` must exactly match the browser origin, such as
`http://localhost:5173` or `http://127.0.0.1:5173`. Then start the API:

```powershell
npm run dev
```

The server connects to MongoDB first, then listens on port 5000. Verify it:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
npm test
```

The health response reports the MongoDB dependency as `connected`; it returns
HTTP 503 if the app is used without an active database connection.

## Text analysis

`POST /api/analyze/text` accepts a JSON body with `text` (1–6000 characters),
optional `language` (`en` or `ta`), optional `inputType` (`text` or `email`),
and optional boolean `saveConsent` and `aiConsent` (both default to `false`).
It always runs local deterministic rules first. AI interpretation is requested
only when `AI_ENABLED=true` and `aiConsent=true`. Text analysis has a
30-request/15-minute limit in addition to the API-wide rate limit.

The result contains a risk score capped at 100, a `low`, `medium`, `high`, or
`critical` level, and an `inconclusive`, `suspicious`, or `high_risk`
assessment. The score is a sum of rule points, not a probability. Each
indicator includes its stable rule code, category, explanation, points, and
masked matching evidence. No-match results are explicitly inconclusive and
never claim a message is genuine.

The separate `aiInterpretation` response contains an availability status,
optional explanation, possible manipulation techniques, model-reported
confidence (not calibrated), uncertainty, and safe next steps.
`combinedExplanation` keeps the rule summary and AI text in separate fields.
AI output never changes the rule score, indicators, or evidence. AI output is
not stored in saved analysis history in this phase.

## Screenshot OCR

`POST /api/analyze/image` accepts multipart fields `image` (one PNG or JPEG,
maximum 5 MB) and `language` (`en` or `ta`, default `en`). The API enforces a
10-request/15-minute OCR limit, checks the file signature against its MIME
type, rejects corrupt images, and uses Sharp to rotate, resize, grayscale,
normalize, and re-encode in memory. Pixel dimensions are capped at 40 million.
No screenshot is written to disk or persisted in MongoDB.

The response is newline-delimited JSON (`application/x-ndjson`): progress
events are followed by a `result` containing `extractedText`, `language`,
Tesseract confidence (0–100, not a probability), an optional review warning,
and the engine name. Errors detected before streaming use the normal JSON
error response; later OCR errors are sent as an NDJSON `error` event. Missing
language data returns an actionable installation message. OCR output is
limited to 6000 characters.

The frontend previews the image, reports upload and OCR progress, and displays
editable extracted text and confidence. It requires explicit review and
confirmation before sending that text to `/api/analyze/text`. The screenshot
itself is never sent to Ollama. Any subsequent AI explanation remains covered
by the existing separate per-analysis consent.

Install or refresh the pinned official model files with:

```powershell
npm run download:ocr-data
```

`OCR_TIMEOUT_MS` defaults to `90000`. `TESSDATA_DIR` defaults to the backend
`tessdata` directory and can be set to another local directory containing
`eng.traineddata` and `tam.traineddata`.

## Optional Ollama integration

Install Ollama from [ollama.com/download](https://ollama.com/download), then
run:

```powershell
ollama pull qwen2.5:3b
```

Configure `AI_ENABLED=true`, `OLLAMA_MODEL=qwen2.5:3b`,
`OLLAMA_BASE_URL=http://127.0.0.1:11434`, and `AI_TIMEOUT_MS=30000` in the
server environment. `OLLAMA_BASE_URL` is validated as an HTTP loopback
address; it is never returned to the browser. `GET /api/ai/status` checks
whether the configured model is available without revealing the endpoint or
model name.

The server redacts credential-like values, contact details, account-like
number strings, and links before sending message content to Ollama. Prompts
treat message text as untrusted data, and AI output must match a strict schema.
AI calls have a configurable timeout and no retry; unavailable, timed-out, or
invalid AI responses fall back to rules-only output. The user must explicitly
opt in for each analysis. No incident history is sent to the model.

`qwen2.5:3b` is a configurable starter model, not a claim of validated Tamil
quality. Evaluate license, local hardware, latency, and Tamil/English quality
before production use. No external AI provider or API key is configured.

## Curated knowledge retrieval

RAG is disabled by default. Pull a local embedding model alongside the chat
model:

```powershell
ollama pull nomic-embed-text
```

Set `RAG_ENABLED=true` and `OLLAMA_EMBEDDING_MODEL=nomic-embed-text` in `.env`. Chunk
size, overlap, top-k, cosine threshold, batching, and embedding timeout are
configurable through the `RAG_*` settings in `.env.example`. Analysis requests
embed only redacted text and only after the user opts in. The model receives
retrieved excerpts as untrusted reference data; private incidents are never
included. Curator imports also require the embedding model even when query-time
retrieval is disabled.

Knowledge management routes require `knowledge_curator` or `platform_admin`.
Create a user account and assign its role directly in the trusted MongoDB
instance. The `/admin` page accepts PDF, UTF-8 TXT, and HTML files (10 MB
maximum). PDF text is parsed locally and scanned PDFs are rejected; HTML is
parsed without running scripts. Upload bytes are held in memory and discarded
after processing. Extracted chunks and vectors are stored in MongoDB.

The uploaded document must be linked to HTTPS on an exact I4C
(`i4c.mha.gov.in`), National Cyber Crime Reporting Portal
(`cybercrime.gov.in`), CERT-In (`cert-in.org.in`), or RBI (`rbi.org.in`)
hostname. The service never fetches source URLs, preventing SSRF. Publisher
names are derived from approved domains, content hashes reject duplicates,
and every new import is unverified. Curators must review the source and
document before marking it verified. Retrieval excludes unverified or
unprocessed documents and does not invent a fallback source when no result
meets the configured similarity threshold.

## URL analysis

`POST /api/analyze/url` accepts an absolute HTTP/HTTPS `url`, optional `en` or
`ta` language, and optional `aiConsent`, `reputationConsent`, and `saveConsent`
booleans. It shares the 30-request/15-minute analysis limit. The request always
uses local structural rules and never opens, resolves, downloads, follows
redirects from, or previews the submitted destination. Local/private/reserved
hosts and metadata addresses are rejected.

The score is an explainable sum of indicator weights capped at 100. HTTP,
shorteners, brand-like host labels, numerous subdomains, selected URL terms,
sensitive/redirect query names, punycode, unusual TLDs/ports, and long or
encoded addresses are evidence to review, not proof of fraud. Query values and
fragments are removed from the response preview; embedded URL credentials are
removed. Results distinguish a provider match, suspicious indicators, no
known report, and inability to verify. No-match is never presented as safety.

With per-request `aiConsent`, enabled local Ollama chat and RAG receive only a
generic URL-structure summary and recognized terms, not the domain, URL path
values, query values, fragment, credentials, page content, or incident
history. The AI explanation, deterministic evidence, reputation state, and
verified RAG citations remain separate. RAG uses the existing Phase 8 vector
retrieval; it is not duplicated.

Reputation adapters are off unless `URL_REPUTATION_ENABLED=true`. Add
`GOOGLE_SAFE_BROWSING_API_KEY` and/or `VIRUSTOTAL_API_KEY` only to the backend
`.env`; enable a provider only after reviewing its current terms and limits.
The browser must also send `reputationConsent: true`. Only the domain root is
shared with configured providers. Requests use fixed provider endpoints,
reject redirects, time out after `URL_REPUTATION_TIMEOUT_MS` (default 5000),
and cap response bodies at 64 KB. Failures are returned as provider statuses;
static analysis still works without keys.

When `saveConsent` is true, authentication is required. The existing Analysis
model and owner-scoped repository are reused; the database stores only the
sanitized URL preview, structured indicators/evidence, and retrieved source
IDs. URL credentials, query, fragment, and secret-like path segments are
removed or redacted; the raw submitted URL and AI response are not stored.

Quick local request:

```powershell
$body = @{
  url = 'https://example.com/login?next=account'
  language = 'en'
  aiConsent = $false
  reputationConsent = $false
  saveConsent = $false
} | ConvertTo-Json
Invoke-RestMethod 'http://localhost:5000/api/analyze/url' -Method Post `
  -ContentType 'application/json' -Body $body
```

Credential-like values are masked before matching. Requests are not stored by
default. To save, set `saveConsent: true` and send a valid bearer token. Only a
redacted preview and the resulting analysis are stored; the original message
is never stored. `GET /api/analyses` and `GET /api/analyses/:id` require
authentication and use owner-scoped queries.

## Authentication API

All authentication requests and responses use JSON. Registration accepts
`name`, `email`, and `password`; passwords must be 8–72 characters. Email
addresses are normalized to lowercase. Duplicate addresses return HTTP 409.

| Method | Endpoint | Behavior |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account and return a JWT plus public user profile |
| POST | `/api/auth/login` | Verify credentials and return a JWT plus public user profile |
| POST | `/api/auth/logout` | Revoke the current user's issued tokens |
| GET | `/api/auth/me` | Return the authenticated user's public profile |

Send private API requests with `Authorization: Bearer <token>`. Tokens use
HS256, expire after one hour, and are invalidated on logout using a user token
version. Logout invalidates all currently issued tokens for that account.
The frontend keeps its token in memory only, so it requires a new login after
a page refresh. User responses omit password hashes and internal token
versions. `/api/analyses`, `/api/incidents`, user-management placeholders and
admin routes require authentication; admin routes additionally enforce roles.

## Models and data safety

Mongoose models mirror the approved database design. References connect users
to saved analyses and incidents, and knowledge chunks to their source
documents. owner-scoped repository functions require the owner ID when reading
private analyses or incidents. The required `Report` model follows the
approved feedback fields. authentication, rule-based text and URL analysis, screenshot OCR, optional
Ollama explanations, owner-scoped saved-analysis reads, curator-only knowledge
ingestion, and optional local embedding retrieval are implemented. URL
reputation remains optional and disabled by default; external AI providers
and remaining database-backed CRUD APIs remain out of scope.

Raw analysis content is excluded by default. Saving `originalContent` requires
explicit `saveConsent`; the model also rejects common labeled OTP, PIN,
password and payment-credential patterns. This check is a safeguard, not a
complete secret detector, so raw content should still be redacted before any
future save. Account credentials are stored only as bcrypt password hashes;
the User model excludes hashes from normal queries and API serialization.

## Seed data

Run `npm run seed` only after checking that `.env` points at a development
database. The idempotent seed adds fictional rule patterns, five official
resource links listed in the project guide, and clearly labeled fictional
demo user/analysis/incident documents. It does not create login credentials.
Do not run the seed against a production database.

## Tests

`npm test` uses `mongodb-memory-server` to start an isolated, temporary
MongoDB test database. The first test run may download a MongoDB binary; test
data is not written to a local or Atlas database. The suite covers connection
success/failure, model validation, unique email behavior, repository
create/retrieval and owner scoping, seed idempotence, authentication, every
rule category in English, Tamil/code-switched cases, harmless and negative
controls, credential masking, analysis validation/rate limiting, private
history ownership, Ollama request/response handling, AI fallback, timeout,
prompt-injection boundaries, OCR language selection, file signatures, size and
decode failures, missing models, worker cleanup, OCR rate limiting, and API
health/safe errors. RAG tests cover PDF/TXT/HTML extraction, stable overlapping
chunks, local embedding API validation, model re-indexing, cosine thresholds,
source allow-listing, curator roles, prompt-injection boundaries, URL parsing,
SSRF-safe local/reserved-host rejection, privacy-preserving URL risk rules,
reputation provider status/timeout/size handling, and URL API ownership and
RAG integration. Live
English/Tamil image tests run when both downloaded
language models are present; otherwise those tests are skipped and mock-backed
OCR tests still run.

## Current implementation boundary

The React app can reach the API through `client/src/services/apiClient.js` by
setting `VITE_API_BASE_URL=http://localhost:5000` in a local client `.env`
file. CORS allows only the configured `CLIENT_URL`. Health, authentication,
rule-based text analysis, screenshot OCR, optional Ollama explanations, and
owner-scoped saved-analysis reads, and curated-document RAG are implemented. URL analysis,
external AI providers, saved-record deletion, and remaining CRUD routes are
out of scope.
