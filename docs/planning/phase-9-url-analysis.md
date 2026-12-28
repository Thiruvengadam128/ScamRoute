# Phase 9 — URL Analysis and Website Risk Intelligence

## Architecture

The feature extends the existing `/api/analyze/url` placeholder and React
analysis workspace. It reuses the existing Express validation, rate limiting,
`Analysis` model/repository, local Ollama AI service, and Phase 8 RAG
retrieval. It adds a modular URL rules service and optional Google Safe
Browsing and VirusTotal adapters. No URL-specific database collection or
second RAG implementation is added.

The browser sends the URL only to ScamRoute's API. The backend parses it and
never resolves DNS for, visits, downloads, follows redirects from, or previews
the submitted destination. Local, private, reserved, link-local, and internal
hosts are rejected. This static approach avoids introducing target-fetch SSRF
paths, redirects, DNS rebinding, or arbitrary response handling.

## API workflow

`POST /api/analyze/url` accepts:

```json
{
  "url": "https://example.com/login?next=account",
  "language": "en",
  "aiConsent": false,
  "reputationConsent": false,
  "saveConsent": false
}
```

The route validates absolute HTTP/HTTPS syntax and body size, applies the
shared analysis rate limit, and requires authentication only when
`saveConsent` is true. It then runs local URL rules, optional reputation
lookups, consent-gated AI and RAG, and returns separate structured fields for
URL rules, reputation, AI interpretation, retrieved sources, actions, and
limitations.

The response contains the sanitized URL preview, domain, risk points/level,
verdict code, indicators with evidence/severity/points, rule-only score,
assessment, AI status, `knowledgeBase.status` and cited sources, provider
statuses, recommended actions, and uncertainty. It does not claim that a
website is safe.

## URL rules and risk scoring

Each detected rule contributes the points below; the sum is capped at 100.
Severity describes the rule signal, not certainty about fraud.

| Indicator | Points | Severity |
| --- | ---: | --- |
| HTTP instead of HTTPS | 5 | Low |
| Public IP literal | 20 | Medium |
| Known URL shortener | 15 | Medium |
| Brand-like or one-edit lookalike host | 25 | High |
| More than four hostname labels | 15 | Medium |
| Two or more action-oriented terms | 12 | Medium |
| Sensitive or redirect-style query key | 15 | Medium |
| Selected unusual TLD | 10 | Low |
| Percent-encoded path/query characters | 5 | Low |
| URL longer than 150 characters | 8 | Low |
| Path longer than 80 characters | 5 | Low |
| Many punctuation characters | 5 | Low |
| Embedded URL user-info | 20 | High |
| Punycode hostname | 10 | Medium |
| Non-standard HTTP/HTTPS port | 5 | Low |
| Reputation provider malicious match | 70 | Critical |
| Reputation provider suspicious report | 35 | High |

Risk bands: Low `0–14`, Medium `15–34`, High `35–59`, Critical `60–100`.
HTTP, shorteners, unfamiliar domains, and unusual TLDs are not fraud verdicts.
Verdicts distinguish suspicious indicators, malicious/suspicious provider
matches, no known provider match, and unable to verify. Even no known match is
not proof of safety.

Rules use the parsed host/path and query **names** only. The client response
redacts all query values and fragments, removes embedded credentials, and
redacts secret-like path segments. Saved previews omit the query and fragment
and preserve only the sanitized URL; raw URL content is not stored.

## Reputation and SSRF boundary

Reputation is off by default. It requires server environment configuration and
a separate `reputationConsent: true` for each request. When configured, only
the domain root is sent to Google Safe Browsing and/or VirusTotal; URL paths,
query values, fragments, and embedded credentials are excluded. API keys stay
server-side. Provider requests use fixed HTTPS endpoints, reject redirects,
have bounded timeouts, and cap response bodies at 64 KB. Rate limits, timeouts,
unavailable providers, no report, and provider matches are returned as
different statuses. Provider terms and limits still apply; unlimited free
access is not promised.

The API makes no target-network request, so DNS resolution, redirect-chain
validation, destination pinning, response-size handling for a website, and DNS
rebinding are not applicable to user URLs in this implementation. Domain age,
DNS records, certificate validity, and live page content are not collected;
the response lists these as analysis limitations.

## AI and RAG

AI and RAG reuse existing services and require the existing per-analysis local
AI consent. They receive only generic URL structure, recognized path terms,
safe query-key names, rule indicators, and verified public RAG excerpts. The
user-supplied domain and URL values are not included in the AI/RAG summary.
Retrieved text remains untrusted reference data. AI output is schema-validated,
cannot change rule findings or provider reports, and falls back to a safe
status when unavailable. Source links and metadata come from verified
knowledge records rather than model-generated citations.

## Database and frontend

Saved results reuse the existing `Analysis` model, `inputType: "url"`,
indicator/evidence fields, source references, and owner-scoped repository.
Saving requires explicit consent and authentication; AI output and raw URL
values are not persisted.

The URL tab, a dashboard shortcut, and `/analyze/url` route provide URL input,
English/Tamil selection, optional local-AI/RAG consent, optional external
reputation consent, labeled test examples, a never-open warning, score,
indicators/evidence, AI status/explanation, provider statuses, verified
citations, actions, and limitations. The UI never opens submitted links.

## Environment and setup

Existing API variables remain in `server/.env`. URL reputation settings:

- `URL_REPUTATION_ENABLED=false` by default
- `GOOGLE_SAFE_BROWSING_API_KEY` (optional, server only)
- `VIRUSTOTAL_API_KEY` (optional, server only)
- `URL_REPUTATION_TIMEOUT_MS=5000`

The local embedding default is `nomic-embed-text`; local AI uses the
configurable `OLLAMA_MODEL` (default `qwen2.5:3b`). No backend runtime
dependency was added for URL parsing or outbound provider calls. Frontend
component tests use Vitest, jsdom, and Testing Library.

## Verification results

- Backend `npm test`: **82 passed, 0 failed**.
- Frontend `npm test`: **3 passed, 0 failed**.
- Frontend `npm run lint`: passed.
- Frontend `npm run build`: passed.
- Backend `npm audit --omit=dev`: **0 vulnerabilities**.
- Frontend `npm audit`: **0 vulnerabilities**.
- Live API smoke test: `/api/health` reported MongoDB connected; a URL request
  returned the expected sanitized URL, explainable risk score/indicator,
  rule-only fallback, disabled reputation status, and limitations.
- Browser smoke test: selected and submitted a URL through the React UI, then
  verified the result page displayed its score, evidence, reputation state,
  limitations, and safe next actions without navigating to the submitted site.
- Mock-backed endpoint test verified AI and verified RAG citation integration.
  Provider adapters were tested for no-match, malicious/suspicious results,
  timeout, rate limit, redirect rejection, and oversized responses.

Live Ollama inference and actual Google Safe Browsing/VirusTotal requests were
not run. The API reported AI disabled in the local environment, and no
real-provider reputation lookup was requested. Mocks verify request/response
handling, not live model quality, provider coverage, availability, pricing, or
current provider terms.
