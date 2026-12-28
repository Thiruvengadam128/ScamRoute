# ScamRoute Development Roadmap

This roadmap implements one verified phase at a time. Step 0 is complete only after the planning documents and project rules are reviewed.

## Step 0 – Project planning

Create and review:

- requirements
- architecture
- folder structure
- database design
- API documentation
- AI/OCR/RAG design
- threat model
- development roadmap

No application code or dependency installation is required in this step.

## Step 1 – Project foundation

- Scaffold React/Vite/JavaScript and Express.
- Add Tailwind CSS and shared configuration.
- Add package scripts, linting, formatting and `.env.example`.
- Create health endpoint and root documentation.
- Do not add real keys or paid services.

## Step 2 – Routes and UI skeleton

- Implement all public, protected and admin routes.
- Add English/Tamil navigation structure.
- Create the landing and analysis workspace states.
- Use temporary stubs that clearly show no result is generated.

## Step 3 – MongoDB and API foundation

- Add Mongoose models and indexes.
- Add centralized validation and error handling.
- Add request IDs, rate limits and secure headers.
- Add owner-scoped query helpers.
- Add fictional seed data only.

## Step 4 – Authentication and privacy controls

- Implement register, login, logout and current-user routes.
- Hash passwords and enforce roles.
- Protect private and admin APIs.
- Add deletion and account controls.

## Step 5 – Deterministic rule engine

- Build and test the versioned rule catalog.
- Support English, Tamil and code-switched indicators.
- Add benign controls and false-positive notes.
- Publish the validated analysis contract.

## Step 6 – Local AI and optional provider integration

- Implemented an optional server-only Ollama adapter with a configurable loopback URL, model tag and timeout.
- Keep AI disabled by default and require per-analysis consent; no external or paid provider is configured.
- Send only redacted message text and rule indicators; validate structured output and retain deterministic fallback.
- Test model availability, connection failure, malformed output, prompt injection, language output and timeout.
- Evaluate model license, hardware needs, latency and English/Tamil quality before production selection.

## Step 7 – OCR

- Implement secure image upload.
- Verify MIME/signature and 5 MB limit.
- Use Tesseract.js and editable extraction.
- Delete temporary images.

## Step 8 – RAG

- Add the allow-listed source model and curator workflow.
- Chunk and index official documents.
- Establish keyword/full-text retrieval as a baseline.
- Add local embeddings and local vector retrieval where practical; compare quality and resource use against the baseline.
- Validate citations and test prompt injection.

## Step 9 – Safe URL analysis (implemented)

- Implemented URL parsing, explainable risk points, bilingual explanations, and safety recommendations without opening user URLs.
- Reject unsupported schemes and local/private/reserved/link-local destinations; URL matching does not perform DNS lookups.
- Reuse local Ollama and verified-document RAG with sanitized URL summaries and separate output fields.
- Add opt-in Google Safe Browsing and VirusTotal adapters using fixed provider endpoints; share only the domain root after user consent.
- Save domain-only previews and results through the existing owner-scoped Analysis model.
- Test URL rules, privacy redaction, reputation status handling, API authentication/ownership, and RAG/AI integration.
- Known boundary: domain age, DNS records, TLS certificates, and live page content are not collected.

## Step 10 – Response and history

- Build exposure-state response paths.
- Add opt-in private history and deletion.
- Build learn, resources, privacy and terms pages.

## Step 11 – Admin and aggregate reporting

- Protect curator/admin routes.
- Add source lifecycle and audit controls.
- Publish only sufficiently anonymous aggregate metrics.

## Step 12 – Testing and security review

- Run unit, integration and end-to-end tests.
- Evaluate multilingual false-positive and false-negative behavior.
- Test prompt injection, SSRF, upload bypass and secret exposure.
- Produce test-plan and known-limitations documents.

## Step 13 – Deployment and handoff

- Configure production environment variables outside source control.
- Confirm whether the deployment host can run the selected local model; otherwise retain rules-only behavior unless another provider is separately approved.
- Add CI build and test checks.
- Document database retention and key rotation.
- Deploy frontend and backend only after security checks.

## Step 14 – Optional PWA

- Add installability after the core workflow is stable.
- Cache only public shell and learning content.
- Never cache private analysis or history data.
- Keep offline analysis explicitly unsent or pending.

## Verification policy

No phase proceeds until:

- Relevant tests pass.
- A build check passes.
- Acceptance conditions are inspected.
- No secret or private data appears in changes or logs.
- Git status and the relevant diff are reviewed.
