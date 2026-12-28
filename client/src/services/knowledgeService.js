import { apiRequest } from './apiClient.js'

export function getKnowledgeDocuments() {
  return apiRequest('/api/admin/knowledge')
}

export function importKnowledgeDocument(body) {
  return apiRequest('/api/admin/knowledge', {
    method: 'POST',
    body,
  })
}

export function updateKnowledgeVerification(id, verificationStatus) {
  return apiRequest(`/api/admin/knowledge/${id}/verification`, {
    method: 'PATCH',
    body: JSON.stringify({ verificationStatus }),
  })
}

export function reindexKnowledgeDocument(id) {
  return apiRequest(`/api/admin/knowledge/${id}/reindex`, {
    method: 'POST',
  })
}
