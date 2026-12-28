// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAccessToken } from '../services/authToken.js'

vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:5000')
const { default: CreateIncidentCard } = await import('./CreateIncidentCard.jsx')

let requests

function jsonResponse(data) {
  return {
    ok: true,
    status: 201,
    headers: { get: () => 'application/json' },
    json: async () => data,
  }
}

function ResponseRoute() {
  const { id } = useParams()
  return <h2>Incident {id}</h2>
}

beforeEach(() => {
  requests = []
  vi.stubGlobal('fetch', vi.fn(async (input, options) => {
    requests.push({
      path: new URL(input.toString()).pathname,
      body: JSON.parse(options.body),
    })
    return jsonResponse({ incident: { id: 'incident-123' } })
  }))
})

afterEach(() => {
  cleanup()
  clearAccessToken()
  vi.unstubAllGlobals()
})

describe('incident creation workflow', () => {
  it('submits only the saved analysis reference, action category, and language', async () => {
    render(
      <MemoryRouter initialEntries={['/analysis']}>
        <Routes>
          <Route
            element={<CreateIncidentCard analysisId="analysis-123" language="ta" />}
            path="/analysis"
          />
          <Route element={<ResponseRoute />} path="/response/:id" />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Choose what happened'), {
      target: { value: 'shared_otp_pin' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save incident and view steps' }))

    expect(await screen.findByRole('heading', { name: 'Incident incident-123' })).toBeTruthy()
    expect(requests).toEqual([{
      path: '/api/incidents',
      body: {
        analysisId: 'analysis-123',
        exposureState: 'shared_otp_pin',
        language: 'ta',
      },
    }])
  })

  it('does not offer incident submission without a saved analysis', () => {
    render(
      <MemoryRouter>
        <CreateIncidentCard language="en" />
      </MemoryRouter>,
    )
    expect(screen.getByText(/Save an analysis to create an incident/i)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Save incident and view steps' })).toBeNull()
  })
})
