import { apiClient, clearCsrfToken, setCsrfToken } from './httpClient'

export async function refreshCsrfToken() {
  const response = await apiClient.get('/auth/csrf', {
    skipUnauthorizedHandling: true,
  })

  setCsrfToken(response.data.csrfToken)
  return response.data.csrfToken
}

export async function login(credentials) {
  const response = await apiClient.post('/auth/login', credentials)

  setCsrfToken(response.data.csrfToken)
  return response.data
}

export async function getCurrentUser() {
  const response = await apiClient.get('/auth/me', {
    skipUnauthorizedHandling: true,
  })

  return response.data
}

export async function logout() {
  await apiClient.post('/auth/logout')
  clearCsrfToken()
}

export async function changePassword(credentials) {
  const response = await apiClient.patch('/users/me/password', credentials)

  setCsrfToken(response.data.csrfToken)
  return response.data
}
