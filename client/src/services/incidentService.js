import { apiRequest } from './apiClient.js'

export function createIncident({ analysisId, exposureState, language }) {
  return apiRequest('/api/incidents', {
    method: 'POST',
    body: JSON.stringify({ analysisId, exposureState, language }),
  })
}

export function listIncidents() {
  return apiRequest('/api/incidents')
}

export function getIncident(id) {
  return apiRequest(`/api/incidents/${encodeURIComponent(id)}`)
}

export function updateIncidentStatus(id, status) {
  return apiRequest(`/api/incidents/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}
