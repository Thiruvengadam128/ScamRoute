# ScamRoute Folder Structure

The project should remain a small monorepo with independent client and server deployments. This structure is a target for implementation and should be adjusted only when a concrete build requirement requires it.

```text
ScamRoute/
  client/
    public/
    src/
      components/
        common/
        analysis/
        history/
        admin/
      pages/
      layouts/
      routes/
      services/
      context/
      hooks/
      utils/
      i18n/
        en/
        ta/
      styles/
    index.html
    package.json

  server/
    src/
      config/
      controllers/
      middleware/
      models/
      routes/
      validators/
      services/
        analysis/
        ai/
          providers/
        ocr/
        rag/
          embeddings/
          retrieval/
        url/
        privacy/
      jobs/
      utils/
    tests/
      unit/
      integration/
      fixtures/
    package.json

  docs/
    ScamRoute_Complete_Antigravity_Development_Guide.md
    planning/
      requirements.md
      architecture.md
      folder-structure.md
      database-design.md
      api-documentation.md
      ai-ocr-rag-design.md
      security-threat-model.md
      development-roadmap.md

  scripts/
  .env.example
  .gitignore
  README.md
  PROJECT_RULES.md
```

## Client responsibilities

- `components/`: reusable, accessible UI blocks
- `pages/`: route-level page implementations
- `layouts/`: public, protected and admin shells
- `routes/`: route declarations and route guards
- `services/`: centralized API calls
- `context/`: authenticated user and language state
- `i18n/`: English and Tamil strings
- `utils/`: URL display, formatting and safe rendering helpers

The client must not receive database URLs, JWT secrets or external AI provider keys. Local model service addresses must not be exposed to untrusted clients.

## Server responsibilities

- `config/`: environment and application configuration
- `controllers/`: HTTP input/output mapping
- `middleware/`: authentication, authorization, validation, rate limits and request IDs
- `models/`: Mongoose schemas
- `routes/`: Express route declarations
- `validators/`: runtime request and output schemas
- `services/analysis/`: deterministic rule engine
- `services/ai/`: provider interface, local model adapter and optional separately approved external provider adapter
- `services/ocr/`: Tesseract.js and temporary upload handling
- `services/rag/`: source ingestion, local embeddings and retrieval
- `services/url/`: SSRF-safe URL parsing
- `services/privacy/`: redaction and retention helpers
- `jobs/`: source verification and cleanup tasks
- `utils/`: safe logging, errors and shared helpers

## Test locations

- Rule catalog and edge cases: `server/tests/unit/`
- Express validation and authorization: `server/tests/integration/`
- Fictional multilingual fixtures: `server/tests/fixtures/`
- Browser journeys: an optional `client/tests/e2e/` or Playwright test folder

## Documentation location

Implementation documentation should live in `docs/` rather than beside generated application code. Step 0 planning files belong in `docs/planning/`.
