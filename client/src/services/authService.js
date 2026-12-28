import { apiRequest } from './apiClient.js'
import {
  clearAccessToken,
  setAccessToken,
} from './authToken.js'

async function authenticate(path, credentials) {
  const response = await apiRequest(path, {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
  setAccessToken(response.token)
  return response
}

export function login(credentials) {
  return authenticate('/api/auth/login', credentials)
}

export function register(details) {
  return authenticate('/api/auth/register', details)
}

export function getCurrentUser() {
  return apiRequest('/api/auth/me')
}

export async function logout() {
  try {
    return await apiRequest('/api/auth/logout', { method: 'POST' })
  } finally {
    clearAccessToken()
  }
}
