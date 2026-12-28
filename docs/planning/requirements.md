# ScamRoute Requirements

## Purpose

ScamRoute is a software-only, responsive digital-safety web application for people in Tamil Nadu and, later, across India. It explains suspicious communication indicators and helps users choose safer next steps. It must never claim to prove that a message is genuine or fraudulent.

## Product identity

- Name: ScamRoute – AI-Powered Digital Scam Understanding and Response Platform
- Tagline: Understand the message. Spot the warning signs. Take safer next steps.
- Stack: React, Vite, JavaScript, Tailwind CSS, Node.js, Express.js, MongoDB/Mongoose, local AI where practical, Tesseract.js, RAG and Git/GitHub.
- Languages: English and Tamil, with code-switched and transliterated Tamil test coverage.

## Target users and roles

| Role | Requirements |
| --- | --- |
| Guest visitor | Run a limited analysis; use learning and official resources; save no private history unless registered. |
| Registered user | Run analyses; choose opt-in saving; view/export/delete own records and account data. |
| Knowledge curator | Add, review, update and archive approved public guidance; cannot browse private raw user messages by default. |
| Platform administrator | Manage roles, abuse controls and aggregate metrics; privileged actions are audited. |

## Functional requirements

### Analysis inputs

- Accept pasted text, screenshot, email content and URL strings.
- Show a warning not to enter passwords, card numbers, OTPs or PINs.
- Review and edit OCR output before analysis.
- Run the deterministic rule engine independently of any AI model or provider.
- Prefer a local AI model for optional explanation when quality, hardware, latency and licensing checks show it is practical.
- The Phase 6 Ollama integration is disabled by default and requires per-analysis opt-in; a configurable starter model is not a production quality claim.
- AI output is schema-validated, labeled as generated, and returned separately from rule score, indicators, and evidence; AI failure leaves rule analysis available.
- The public AI status route must not disclose the local inference endpoint or configured secrets.
- Keep any external Gemini integration optional, disabled by default and out of scope unless separately approved; do not use paid API integrations.
- Use local embeddings and vector retrieval for curated RAG documents where practical; keyword retrieval remains a useful baseline and fallback.
- Return a bounded rules-point score (0–100; never a probability) with a Low, Medium, High, or Critical level and a separate inconclusive, suspicious, or high-risk assessment.
- Return stable indicator IDs, human-readable reasons, uncertainty and safe next steps.
- Never return a calibrated fraud probability or a definitive genuine/fraud verdict.

### Supported routes

- `/` — landing page and limitations
- `/analyze` — text, screenshot, email and URL workspace
- `/analysis/:id` — result details
- `/response/:id` — situation-aware response centre
- `/login` and `/register`
- `/history`
- `/learn`
- `/resources`
- `/settings`
- `/admin/knowledge`
- `/admin/overview`
- `/privacy` and `/terms`

### Required result content

- Short category and cautious risk summary
- Matched indicator cards with exact reasons
- Redacted evidence excerpts only when safe
- Explicit uncertainty and missing evidence
- Real retrieved official citations with title, publisher, date and URL
- Situation-aware next action
- Controls to save, delete temporary data or report a false positive

### Scenario guidance

The Response Centre must adapt for: received only, clicked a link, entered personal information, shared OTP/PIN, paid or transferred money, installed an app/APK, and unsure.

For suspected Indian financial cyber fraud, it must present official routes to the relevant bank/payment provider, 1930 and https://www.cybercrime.gov.in/, without claiming ScamRoute files a complaint.

## Detector requirements

1. Start with versioned deterministic rules for:
   - OTP/PIN/credential requests
   - urgency and threats
   - payment pressure
   - bank/KYC/account suspension impersonation
   - remote app/APK installation
   - suspicious links and shorteners
   - job/task/investment promises
   - prize claims
   - impersonation language
2. Detect each scam category separately and preserve indicator-level evidence.
3. Include English, Tamil and code-switched test patterns.
4. Include benign control cases and false-positive notes.
5. If no strong indicator is found, show “No strong warning signs found in this limited check,” never “safe” or “genuine.”
6. AI and rules disagreement must remain visible as uncertainty.

## OCR requirements

- Support PNG and JPEG only for the initial OCR implementation.
- Cap uploads at 5 MB for the MVP.
- Verify MIME type and file signature and decode before OCR.
- Process screenshots in memory and do not write temporary image files.
- Use Tesseract.js locally where feasible.
- Require separately installed English and Tamil language data.
- Display OCR uncertainty and allow text correction.
- Require user confirmation before analysis; do not store screenshot evidence.

## RAG and official-source requirements

- Begin with curated keyword/full-text retrieval.
- Start with cybercrime.gov.in, cert-in.org.in, rbi.org.in and npci.org.in.
- Validate curator-added domains through an allow-list.
- Store source metadata and chunk references.
- Retrieve only 3–5 relevant chunks initially.
- Treat retrieved text as untrusted reference data.
- Return only citations that map to retrieved, stored source records.
- State insufficient evidence when retrieval is weak.

## URL requirements

- Parse URL strings only; do not fetch pages, follow redirects or create previews.
- Accept HTTP and HTTPS only.
- Identify hostnames, punycode, misleading subdomains, shorteners, IP literals and unusual ports.
- Reputation providers are disabled unless separately configured and disclosed.
- URL analysis is never a live-site guarantee.

## Privacy and security requirements

- Saving raw message or screenshot content is opt-in and off by default.
- Redact likely sensitive values before external AI processing.
- Never log raw submissions or secrets.
- Keep any approved external AI credentials only in server environment variables; the baseline must not require an API key.
- Use HTTPS, secure headers, restrictive CORS, body limits and rate limits.
- Use password hashing and server-authorized role checks.
- Owner-scoped queries are mandatory for private analyses and incidents.
- Implement account and individual-record deletion.
- Add audit logs for privileged actions.
- Retain only the minimum data required.

## Non-goals

- Guaranteed scam verdict or calibrated probability
- Police complaints, bank blocking or payment reversal
- Arbitrary backend URL crawling or fetching
- Private bank, telecom or law-enforcement database access
- Malware detection guarantees
- Foundation-model fine-tuning as an MVP requirement
- Guaranteed delivery of reports or emergency alerts

## Quality and acceptance

- All core endpoints and analysis flows have tests.
- Multilingual test corpora cover English, Tamil, code-switching and transliteration.
- False positives and false negatives are evaluated by language and category.
- AI output has runtime schema validation and deterministic fallback.
- OCR caveats are visible and URL checks prove that no fetch occurs.
- Public resources have real links and freshness metadata.
- The application does not expose secrets or private history.
- The AI/embedding model, runtime, license, Tamil quality and hardware requirements are documented before selection.
- Core analysis works without a network connection to an AI provider.
