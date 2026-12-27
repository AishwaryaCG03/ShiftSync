import { apiBaseUrl, apiClient } from './httpClient'

export async function getHealth() {
  const response = await apiClient.get('/health', {
    validateStatus: (status) => status < 600,
  })

  return {
    httpStatus: response.status,
    data: response.data,
  }
}

export { apiBaseUrl }
