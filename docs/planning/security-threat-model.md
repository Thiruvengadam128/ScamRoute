# ScamRoute Security Threat Model

## Scope

This model covers the React client, Express API, MongoDB data, uploaded images, local model inference, optional external AI calls, OCR, local embeddings/RAG, URL handling, authentication and administrative functions.

## Assets

- Submitted scam messages and OCR text
- User account identities and credentials
- Private saved analyses and incident records
- Knowledge documents and curator sources
- Optional external AI credentials
- Local model weights, runtime and private inference endpoint
- Database and session credentials
- Audit logs
- Aggregated trend data

## Principal threats

### 1. Prompt injection

**Risk:** Submitted text or retrieved documents may instruct the model to reveal secrets, ignore safety rules or fabricate sources.

**Controls:**

- Delimit user and retrieved content as untrusted data.
- Do not attach privileged tools or database-write functions to the model.
- Constrain structured output with runtime validation.
- Require explicit per-analysis consent and redact credentials, contact details, account-like numbers and URLs before local inference.
- Keep rule score, indicators and evidence separate from generated interpretation.
- Reject unsupported categories, risk levels and citation IDs.
- Test direct and indirect prompt injection in English, Tamil and code-switched text.

### 2. Server-side request forgery

**Risk:** A URL endpoint could later fetch arbitrary hosts or internal network services.

**Controls:**

- The analyzer never resolves, visits, downloads, follows redirects from, or previews user-submitted destinations.
- Reject unsupported schemes and local, private, reserved, link-local, and metadata hosts.
- Optional reputation requests use hard-coded provider endpoints only, explicit per-request consent, fixed timeouts, bounded responses, and `redirect: error`; no submitted host is used as a request destination.
- Share only the domain root with configured providers; omit URL path, query, fragment, and embedded credentials.
- Keep reputation providers disabled by default and API keys in server environment variables only.
- Test javascript:, data:, file:, malformed URLs, localhost/private IP ranges, metadata addresses, provider timeouts, rate limits, oversized responses, and query-value redaction.

### 3. Malicious uploads

**Risk:** Signature spoofing, malformed/polyglot files, oversized images or image-parser vulnerabilities can compromise processing.

**Controls:**

- Allow PNG and JPEG only for the initial OCR implementation.
- Verify both MIME type and file signature.
- Enforce a 5 MB size limit.
- Process in memory; do not create temporary screenshot files.
- Decode, cap image dimensions, and remove metadata by re-encoding.
- Terminate OCR workers after each request and disable disk cache.
- Rate-limit OCR operations.
- Never send screenshots to an AI provider.

### 4. Privacy leakage

**Risk:** Raw submissions, OTPs or personal identifiers may appear in logs, databases or model prompts.

**Controls:**

- Redact sensitive values before AI processing.
- Do not log raw submissions or secrets.
- Save only redacted previews unless explicitly opted in.
- Do not cache private content.
- Add owner-scoped database queries and API tests.
- Separate public knowledge data from private incident data.

### 5. Authentication and authorization bypass

**Risk:** Unauthenticated users or users with lower roles could read private records or use curator/admin operations.

**Controls:**

- Hash passwords with bcrypt or Argon2.
- Use short-lived signed bearer tokens with server-side revocation, or secure
  HttpOnly session cookies with CSRF protection.
- Enforce server-side role middleware.
- Enforce owner checks for all private resources.
- Add CSRF protection when cookies are used.
- Use generic login errors and brute-force rate limits.

### 6. Cross-site scripting

**Risk:** AI output or submitted text could be rendered as executable HTML.

**Controls:**

- Render text as escaped React content.
- Do not allow raw HTML or model-generated links.
- Use restrictive CSP and sanitization.
- Validate model output length and allowed fields.

### 7. Secret exposure

**Risk:** Optional external AI or database credentials can reach client bundles or source control, or a local inference endpoint can be exposed unintentionally.

**Controls:**

- Never prefix server secrets with `VITE_`.
- Commit only `.env.example`.
- Use host secret managers for deployment.
- Restrict the configured Ollama endpoint to loopback and keep it out of client configuration and responses.
- Scan Git changes for secret patterns.
- Document API key rotation.

### 8. Local model/runtime supply-chain risk

**Risk:** An untrusted model artifact, runtime package or exposed local inference endpoint could execute harmful code, leak data or allow unauthorized model use.

**Controls:**

- Select model artifacts and runtime from trusted sources; verify integrity where available.
- Review model license and redistribution terms.
- Keep inference endpoints private and restrict local network access.
- Do not execute user-provided model files or plugins.
- Bound prompt size, concurrency, memory and execution time.
- Keep deterministic rules available if model execution fails.

### 9. Knowledge-base poisoning or citation fabrication

**Risk:** Untrusted source documents or model output could change guidance or invent citations.

**Controls:**

- Restrict ingestion to curated official domains.
- Treat chunks as untrusted data.
- Validate every citation against stored source records.
- Reject invented source IDs.
- Reverify stale documents.

### 10. Abuse and denial of service

**Risk:** Expensive OCR and AI calls can be triggered repeatedly.

**Controls:**

- Apply IP/account rate limits.
- Bound upload and text size.
- Set local inference, optional external provider and OCR timeouts.
- Limit AI, OCR and RAG retries.
- Limit local inference concurrency to protect CPU, GPU and memory.
- Use queue or job limits if background processing is added later.

## Abuse and security assumptions

- Submitted text is untrusted.
- AI output is untrusted until schema validation succeeds.
- Local model output, model files and embedding results are not inherently trustworthy.
- Retrieved documents are untrusted.
- User URLs are strings, not resources to fetch.
- External reputation providers receive only the domain root after explicit consent; their reports are not proof of site safety.
- A valid message match is only an indicator, not a verdict.
- Curator and administrator access is audited.

## Security acceptance tests

- Unauthorized private-record access and IDOR attempts
- Cross-account read/delete attempts
- Role bypass attempts
- Prompt injection in text and source documents
- Malicious upload MIME/signature combinations
- Oversized and corrupt image uploads
- XSS payload rendering
- Unsafe URL parsing and private-network strings
- Secret scanning of source and client bundles
- Model artifact provenance and private inference endpoint checks
- Login brute-force and rate-limit behavior
- CSRF behavior if cookie sessions are used

## Operational response

If private history exposure or a secret leak is suspected:

1. Stop or restrict the affected deployment.
2. Preserve the minimum audit evidence needed for diagnosis.
3. Revoke and rotate credentials.
4. Identify and remove exposed records.
5. Correct owner-scoped queries or authorization middleware.
6. Review access logs and document remediation.
7. Notify affected users only through an approved incident process and retain proportionate evidence.
