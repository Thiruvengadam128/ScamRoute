// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AnalysisResultPage from './AnalysisResultPage.jsx'

afterEach(cleanup)

const riskCases = [
  { riskLevel: 'low', assessment: 'inconclusive', score: 0, label: 'Low risk' },
  { riskLevel: 'medium', assessment: 'suspicious', score: 20, label: 'Medium risk' },
  { riskLevel: 'high', assessment: 'high_risk', score: 50, label: 'High risk' },
  { riskLevel: 'critical', assessment: 'high_risk', score: 70, label: 'Critical risk' },
]

describe('analysis risk classification display', () => {
  it.each(riskCases)(
    'shows $label separately from the assessment description',
    ({ riskLevel, assessment, score, label }) => {
      const result = {
        analysisType: 'text',
        riskLevel,
        assessment,
        riskScore: score,
        category: 'Test category',
        summary: 'A cautious test summary.',
        indicators: [],
        evidence: [],
        safeNextSteps: [],
        uncertainty: ['This is a test result.'],
        language: 'en',
      }

      render(
        <MemoryRouter
          initialEntries={[{
            pathname: '/analysis/latest',
            state: { result },
          }]}
        >
          <Routes>
            <Route path="/analysis/:id" element={<AnalysisResultPage />} />
          </Routes>
        </MemoryRouter>,
      )

      expect(screen.getByText(label)).toBeTruthy()
      if (assessment === 'high_risk') {
        expect(screen.getByText('Take extra care')).toBeTruthy()
      } else {
        expect(screen.getByText(
          assessment === 'inconclusive'
            ? 'Inconclusive'
            : 'Suspicious — verify independently',
        )).toBeTruthy()
      }
    },
  )

  it('states that no evidence was retrieved when the source list is empty', () => {
    const result = {
      analysisType: 'text',
      riskLevel: 'low',
      assessment: 'inconclusive',
      riskScore: 0,
      category: 'Test category',
      summary: 'A cautious test summary.',
      indicators: [],
      evidence: [],
      safeNextSteps: [],
      uncertainty: ['This is a test result.'],
      language: 'en',
      knowledgeBase: { status: 'insufficient_evidence', sources: [] },
    }

    render(
      <MemoryRouter
        initialEntries={[{
          pathname: '/analysis/latest',
          state: { result },
        }]}
      >
        <Routes>
          <Route path="/analysis/:id" element={<AnalysisResultPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('No reliable source evidence was found')).toBeTruthy()
    expect(screen.getByText(/No verified knowledge-base excerpt met the relevance threshold/i)).toBeTruthy()
  })
})
