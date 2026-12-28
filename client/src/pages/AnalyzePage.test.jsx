// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider } from '../context/LanguageContext.jsx'

vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:5000')
const { default: AnalyzePage } = await import('./AnalyzePage.jsx')
const { default: AnalysisResultPage } = await import('./AnalysisResultPage.jsx')

const responseData = {
  analysisType: 'url',
  category: 'URL risk assessment',
  url: 'https://example.com/login?next=[REDACTED]',
  domain: 'example.com',
  riskScore: 25,
  ruleBasedRiskScore: 25,
  riskLevel: 'medium',
  assessment: 'suspicious',
  verdict: 'suspicious_indicators_detected',
  summary: 'The URL has patterns that deserve independent review.',
  indicators: [{
    code: 'LOOKALIKE',
    category: 'url_structure',
    label: 'Possible brand-name impersonation',
    reason: 'A brand-like label appears on a different domain.',
    points: 25,
    severity: 'high',
    matchedEvidence: ['Host contains a brand-like label outside its known domain'],
  }],
  ruleBasedIndicators: [],
  evidence: [{ type: 'LOOKALIKE', description: 'A brand-like label is present.' }],
  reputation: { status: 'disabled', providers: [], submittedScope: null },
  aiInterpretation: {
    status: 'disabled',
    explanation: null,
    techniques: [],
    confidence: null,
    uncertainty: 'AI is disabled.',
    safeNextSteps: [],
  },
  knowledgeBase: {
    status: 'available',
    sources: [{
      chunkId: 'chunk-1',
      title: 'RBI online safety guidance',
      publisher: 'Reserve Bank of India',
      sourceUrl: 'https://www.rbi.org.in/guidance',
      pageOrSection: 'Online safety',
      excerpt: 'Verify financial requests through official channels.',
      relevance: 0.81,
      retrievedAt: '2026-12-28T00:00:00.000Z',
    }],
  },
  safeNextSteps: ['Do not open the link to test it.'],
  limitations: ['This check inspects the URL text only.'],
  uncertainty: ['This check inspects the URL text only.'],
  saved: false,
  language: 'en',
}

let requests
let failTextAnalysis

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => data,
  }
}

function renderUrlWorkflow() {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={['/analyze/url']}>
        <Routes>
          <Route path="/analyze/url" element={<AnalyzePage />} />
          <Route path="/analysis/:id" element={<AnalysisResultPage />} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>,
  )
}

beforeEach(() => {
  requests = []
  failTextAnalysis = false
  vi.stubGlobal('fetch', vi.fn(async (input, options = {}) => {
    const url = new URL(input.toString())
    if (url.pathname === '/api/analyze/text' && failTextAnalysis) {
      throw new TypeError('The API is unavailable.')
    }
    if (url.pathname === '/api/ai/status') {
      return jsonResponse({ enabled: false, available: false, status: 'disabled' })
    }
    if (url.pathname === '/api/analyze/url') {
      requests.push(JSON.parse(options.body))
      return jsonResponse(responseData)
    }
    if (url.pathname === '/api/analyze/text') {
      requests.push(JSON.parse(options.body))
      return jsonResponse({ ...responseData, analysisType: 'email' })
    }
    throw new Error(`Unexpected API request: ${url.pathname}`)
  }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('URL analysis workflow', () => {
  it('shows URL-only safety guidance and labels examples as non-live', async () => {
    renderUrlWorkflow()

    expect(await screen.findByRole('heading', { name: 'Review a suspicious web address' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Suspicious URL' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText(/never opens the website/i)).toBeTruthy()
    expect(screen.getByText(/Test examples · not live evaluations/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Example shortened link' })).toBeTruthy()
  })

  it('submits the URL with selected language and reputation consent, then renders evidence and citations', async () => {
    renderUrlWorkflow()

    fireEvent.change(screen.getByRole('textbox', { name: 'Suspicious web address' }), {
      target: { value: 'https://example.com/login?token=fictional-private-token' },
    })
    fireEvent.change(screen.getByLabelText('Explanation language'), {
      target: { value: 'ta' },
    })
    fireEvent.click(screen.getByRole('checkbox', {
      name: 'Request optional external domain reputation checks',
    }))
    fireEvent.click(screen.getByRole('button', { name: 'Analyze URL' }))

    expect(await screen.findByText('Possible brand-name impersonation')).toBeTruthy()
    expect(screen.getByText(/the website was not opened/i)).toBeTruthy()
    expect(screen.getByText('A brand-like label is present.')).toBeTruthy()
    expect(screen.getByText('Do not open the link to test it.')).toBeTruthy()
    expect(screen.getByText('RBI online safety guidance')).toBeTruthy()
    expect(screen.getByText(/Disabled by server configuration/i)).toBeTruthy()
    expect(requests).toHaveLength(1)
    expect(requests[0]).toEqual({
      url: 'https://example.com/login?token=fictional-private-token',
      language: 'ta',
      saveConsent: false,
      aiConsent: false,
      reputationConsent: true,
    })
  })

  it('blocks empty input locally without sending an analysis request', async () => {
    renderUrlWorkflow()
    fireEvent.click(screen.getByRole('button', { name: 'Analyze URL' }))

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Enter a complete web address, such as https://example.com.',
    )
    await waitFor(() => {
      expect(requests).toHaveLength(0)
    })
  })

  it('submits email content through the existing text analysis API as email input', async () => {
    renderUrlWorkflow()
    fireEvent.click(screen.getByRole('tab', { name: 'Email content' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Paste email content' }), {
      target: { value: 'Subject: Account review. Please verify your bank details.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Analyze email' }))

    expect(await screen.findByText('Possible brand-name impersonation')).toBeTruthy()
    expect(requests).toEqual([{
      text: 'Subject: Account review. Please verify your bank details.',
      language: 'en',
      inputType: 'email',
      saveConsent: false,
      aiConsent: false,
    }])
  })

  it('shows a useful connection error when the API cannot be reached', async () => {
    failTextAnalysis = true
    renderUrlWorkflow()
    fireEvent.click(screen.getByRole('tab', { name: 'Text message' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Paste the message' }), {
      target: { value: 'A fictional message for a connectivity check.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Analyze message' }))

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not reach the ScamRoute API at http://localhost:5000.',
    )
  })
})
