# ScamRoute Architecture

## Architectural goals

- Build the deterministic analysis core before AI, OCR and RAG.
- Keep React presentation separate from server-side business and security logic.
- Make external providers optional and replaceable.
- Preserve explainability and cautious uncertainty.
- Prevent untrusted message text, OCR text and retrieved documents from becoming trusted instructions.

## Technology choices

| Layer | Technology |
| --- | --- |
| Client | React, Vite, JavaScript, Tailwind CSS |
| Routing | React Router |
| Charts | Recharts only when aggregate dashboard functionality is implemented |
| API | Node.js 22+, Express.js |
| Database | MongoDB Atlas or MongoDB with Mongoose |
| Authentication | Secure server-side sessions or cookies; bcrypt password hashing |
| AI | Local model behind a server-side provider interface where practical; optional external Gemini adapter only after approval |
| OCR | Tesseract.js |
| RAG | Curated local documents, local embeddings and local vector retrieval where practical; keyword/full-text fallback |
| Testing | Vitest, Supertest and optional Playwright |
| Deployment | Vercel-compatible frontend and a compatible Node backend host |

## High-level request flow

```text
React client
  | HTTPS
  v
Express API
  | validation, consent, rate limits, auth
  +--> deterministic rule engine
  +--> OCR service
  +--> URL parser
  |
  v
Redaction/privacy filter
  |
  +--> local model service (optional, preferred)
  +--> optional external AI provider (disabled unless approved)
  +--> local RAG retrieval and citations
  |
  v
Output schema and citation validation
  |
  v
Response Centre or opt-in saved history
  |
  v
MongoDB
```

## Core modules

### Rule engine

The rule engine is a standalone versioned service. It consumes normalized text and returns indicator IDs, category evidence, qualitative risk and uncertainty. Rules remain available even when MongoDB, any model runtime or external network is unavailable.

### AI service

The server creates provider prompts and consumes structured JSON through a
server-only Ollama adapter. Ollama is optional, disabled by default, and
restricted to a loopback endpoint. The current configurable starter model is
`qwen2.5:3b`; its English/Tamil quality and hardware suitability have not been
validated for production. The AI service must:

- Keep inference behind the server boundary; local model endpoints must not be publicly exposed.
- Keep any external provider credentials server-side and do not configure an external provider by default.
- Require per-analysis opt-in before sending redacted message content to the local model.
- Delimit submitted text as untrusted data.
- Request only approved manipulation-technique enums.
- Reject malformed or unsupported output.
- Fall back to deterministic rules on model absence, resource exhaustion, malformed output or timeout.
- Never create database writes, messages, reports or financial actions.
- Keep AI interpretation and confidence separate from the deterministic score, indicators and evidence.

Before production use, check the selected model's license, distribution
terms, memory/CPU/GPU needs, latency and measured English/Tamil quality.

### Privacy service

The privacy service performs:

- OTP/PIN/password and personal identifier redaction
- Sensitive log suppression
- Save-consent enforcement
- temporary-data cleanup
- owner and role authorization support

### OCR service

OCR validates the uploaded file, extracts text locally, reports confidence/caveats and returns editable text. Uploaded images are temporary unless the user explicitly saves evidence.

### RAG service

The source-ingestion pipeline allows curated official URLs or approved public documents. It validates source domains, extracts and cleans text, creates chunks and stores metadata. Prefer local embeddings and local vector similarity for the curated corpus when practical. Keep keyword/full-text retrieval as a simple baseline and fallback.

Record embedding model/version metadata so vectors can be regenerated after a model change. Retrieved text is untrusted context. The application validates citations against stored source IDs and omits invented or weak sources.

### URL service

The URL service uses a standard parser and performs no request to a
user-submitted destination: no DNS resolution, page fetch, redirect following,
download, or preview. It checks observable URL structure and rejects local,
private, reserved, and link-local hosts. Optional Google Safe Browsing and
VirusTotal adapters use fixed provider endpoints, bounded timeouts and response
sizes, reject redirects, and are disabled unless configured and separately
consented to per request. They submit only a domain root, never the user URL's
path, query, fragment, or embedded credentials. External results, AI
interpretation, verified RAG citations, and deterministic URL indicators remain
separate fields.

## API architecture

Use an Express controller/service/router structure:

- Routes perform URL and method routing.
- Middleware enforces auth, consent, validation and rate limits.
- Controllers shape HTTP requests and responses.
- Validators enforce schemas and enum values.
- Services implement rule, AI, OCR, RAG and URL logic.
- Models isolate Mongoose persistence.

All API errors use consistent, redacted JSON responses and request IDs. Stack traces must not reach public clients.

## Authentication and authorization

This phase uses one-hour HS256 bearer tokens, checked against a per-user token
version and kept in frontend memory rather than persistent browser storage.
Logout increments the version to revoke issued tokens. Because authentication
uses an explicit Authorization header rather than ambient cookies, browser
requests omit credentials; CORS still restricts the allowed frontend origin.
Passwords use bcrypt or Argon2 maintained by a supported library.

Server middleware must enforce:

- Guest and registered-user access
- Curator-only knowledge management
- Administrator-only role and system management
- Owner checks for every private record

## Data separation

- Raw messages and screenshots are not stored by default.
- Saved analyses store redacted previews and metadata.
- Knowledge sources, chunks and retrieval metadata are separate from private incidents.
- Audit events contain actor, action, target and redacted request metadata.
- Aggregate trends contain no message text or individual identifiers.

## Reliability

- Rules-only fallback must always return useful output.
- A local model may be unavailable due to hardware or runtime limits; fail safely to deterministic rules.
- AI is disabled unless enabled by server configuration and separately opted in for an analysis.
- External AI and optional reputation providers are off by default and are not required for core use.
- Static URL analysis remains available without reputation keys or Ollama.
- OCR and RAG failure states must remain understandable.
- MongoDB configuration failure must not expose credentials.
- External provider calls require timeouts and bounded retries.

## Free-first deployment

The React build may be hosted on Vercel Hobby or a compatible static host. The Express API requires a Node host that supports environment variables and MongoDB connections. Local model inference may need a separate host with sufficient memory/CPU/GPU; do not expose its endpoint publicly. No paid services or API keys are required for planning or initial local development.

Gemini, MongoDB Atlas and hosting remain subject to live free-tier and provider terms. Verify current limits before use. A local model avoids per-request API fees but still has hardware, energy, maintenance and license constraints.
