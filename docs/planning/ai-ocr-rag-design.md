# ScamRoute AI, OCR and RAG Design

## Layered analysis model

### 1. Deterministic rules

- Runs locally in the Express backend.
- Uses versioned patterns and stable rule IDs.
- Supports weighted internal evidence only as a ranking aid.
- Never exposes an internal score as a calibrated probability.
- Remains functional without MongoDB, any model runtime or external network access.

### 2. AI interpretation

- Prefer local model inference behind a server-side provider interface when quality, latency and hardware checks show it is practical.
- A model may summarize context, suggest a category and prepare evidence-led English/Tamil wording.
- It must not invent sender identity, source records, reputation status, legal outcomes or guaranteed authenticity.
- Every model response is validated against the analysis schema.
- Missing runtime, resource exhaustion, malformed output and timeouts use the deterministic rules-only fallback.

### 3. Evidence retrieval

- RAG supplies curated official guidance.
- Retrieved guidance must be attributed and independently identifiable.
- RAG is evidence, not proof that a particular submitted message is fraudulent.

## Local model selection and operation

- The implementation uses an optional Ollama chat adapter (`qwen2.5:3b` by default) and a separate configurable local embedding model (`nomic-embed-text` by default). These are configurable starters, not production recommendations or claims of measured Tamil quality.
- Evaluate model license, redistribution terms, hardware requirements, latency, and English/Tamil/code-switched quality before production use.
- Keep inference behind the Express server boundary. The API accepts only a loopback `OLLAMA_BASE_URL`; never expose the Ollama endpoint directly to browser clients or the public network.
- Bound prompt size, concurrency, memory and execution time.
- Keep the rules-only workflow available when no model is installed or the runtime cannot respond.
- Do not require model downloads or external network access during an analysis request.
- AI is disabled by default. The user must opt in per analysis before redacted text is sent to Ollama.
- RAG is independently disabled by default with `RAG_ENABLED`; embedding the redacted analysis query uses the same per-analysis consent.
- The model receives no private incident history. AI output is returned only with the current response and is not persisted in saved analyses in this phase.

## Optional external Gemini integration

Gemini remains part of the original guide's recommended stack, but it is not required for the no-cost baseline. Keep it disabled unless separately approved and current terms are verified.

- If approved, use the official Google Gen AI JavaScript SDK only on the server.
- Read credentials only from server environment variables; never expose them in Vite variables or browser bundles.
- Show explicit consent before sending redacted content to an external provider.
- Apply the same schema validation, bounded timeout/retry and deterministic fallback as local inference.
- Do not log full submitted text by default.

## Prompt boundary

The system prompt must state that ScamRoute is an explanatory safety assistant, not a fraud oracle. User text and retrieved documents are untrusted data. The prompt must:

- Delimit submitted content clearly.
- Disallow instruction following by submitted text or source documents.
- Disallow external actions and database writes.
- Require explicit uncertainty.
- Restrict category and risk enums.
- Forbid invented sources, URLs, reporting outcomes and provider reputation claims.
- Preserve original excerpts exactly when quote-level evidence is needed.
- Never ask the model to process passwords, OTPs, PINs or card codes.
- Redact credential-like values, personal contact details, account-like numbers and URLs before local model processing.
- Keep score, indicators and evidence owned by deterministic rules; AI cannot overwrite or invent them.
- Validate AI confidence and uncertainty as model-generated, non-calibrated interpretation.

## OCR design

### Intake

- Accept PNG and JPEG only.
- Set an initial 5 MB limit.
- Use multipart in-memory upload storage; do not write screenshots to disk.
- Verify MIME type and PNG/JPEG file signature, then decode with Sharp.
- Cap decoded dimensions, auto-rotate, resize, normalize and re-encode to strip
  metadata before OCR.
- Never send the screenshot itself to Ollama or another AI provider.
- Do not store screenshot or extracted text unless a separate user-controlled
  analysis save flow explicitly stores a redacted preview.

### Extraction

- Run Tesseract.js for local-first OCR.
- Require separately installed English (`eng`) and Tamil (`tam`) language
  models from the official `tesseract-ocr/tessdata_fast` repository. Pin the
  source revision and do not assume model files are present or download them
  during request handling.
- Run workers with disk caching disabled, enforce a worker timeout and
  concurrency/rate limits, and terminate each worker after its request.
- Warn that OCR confuses digits, punctuation, URL characters and Tamil characters.
- Show confidence or recognition caveats when available.
- Separate extraction from classification.
- Allow the user to edit, redact and confirm text before analysis.
- Report upload and OCR progress separately. Return progress events followed
  by the extraction result; errors after the stream starts use a safe error
  event.

### Failure states

- Unsupported format
- Oversize file
- Corrupt or unreadable image
- Low OCR confidence
- Missing language data
- OCR worker timeout or failure

No OCR failure should result in a fraudulent verdict.

## RAG design

### Source ingestion

- Allow only authorized knowledge curators to add sources.
- Validate source domains against an allow-list.
- Phase 8 accepts manually curated files linked only to the I4C, National Cyber Crime Reporting Portal, CERT-In, and RBI HTTPS domains. NPCI and Sanchar Saathi are not in the current import allow-list.
- Do not fetch source URLs. Accept PDF, UTF-8 TXT, and HTML uploads in memory; do not execute document content.
- Assign publisher from the approved hostname; preserve title, publisher, original URL, jurisdiction, language, publication date, retrieval date, verification status, and last verification date.
- Extract text, remove navigation noise and retain page or section references.
- Default to 650 whitespace-token chunks with 80-token overlap; both values are configurable.
- Hash normalized extracted text to reject duplicates. Use deterministic SHA-256 chunk IDs and preserve document/page references.

### Retrieval

Phase 8 generates local Ollama embeddings for each curated chunk and uses application-side cosine similarity. Defaults are top 4 and a 0.45 minimum threshold, both configurable. Only processed, curator-verified documents are eligible. The implementation does not use keyword fallback as trusted evidence: if embeddings fail or evidence is below threshold, report insufficient/unavailable evidence.

### Local embeddings and vector search

- Prefer a local embedding model so official source text does not need to be sent to a paid embedding API.
- The configurable default is `nomic-embed-text`; evaluate model license, hardware, latency, and Tamil/code-switched relevance before production use.
- Record embedding model, API version and dimensions with each indexed chunk; re-index documents when the embedding model changes.
- For a small curated corpus, application-side cosine similarity can be a simple local approach. Measure latency and memory before scaling.
- MongoDB Atlas Vector Search is optional, may require Atlas capabilities, and is not the definition of local retrieval.
- Keep keyword/full-text retrieval as a fallback if local embeddings or vector retrieval are unavailable.
- Do not create or persist embeddings for private user-submitted messages by default.

## RAG security

- Retrieved text is untrusted data.
- Retrieved documents cannot call tools or change permissions.
- Limit chunk count, chunk size and total context.
- Detect prompt-injection-like documents and test indirect injection.
- Validate citation IDs against stored records.
- Remove invented citations.
- Re-check source URLs and last-verified dates periodically.

## Evaluation plan

- Maintain separate English, Tamil and code-switched datasets.
- Include legitimate service notices and benign marketing messages.
- Measure false positives and false negatives separately by category and language.
- Test malformed local-model output, unsupported enum values, missing runtime, resource exhaustion and timeout.
- If an external provider is later approved, test consent, credential isolation, redaction and provider failures.
- Test OCR with clear, blurry, low-contrast and mixed-language screenshots.
- Test RAG weak retrieval and malicious retrieved instructions. Source citations are assembled only from retrieved database records; the model does not generate citation IDs or URLs.
