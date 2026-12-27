import { apiClient } from './httpClient'

export async function getEmployees(parameters = {}) {
  const response = await apiClient.get('/users', { params: parameters })

  return response.data
}

export async function createEmployee(payload) {
  const response = await apiClient.post('/users', payload)

  return response.data
}

export async function updateEmployee(id, payload) {
  const response = await apiClient.patch(`/users/${id}`, payload)

  return response.data
}

export async function updateEmployeeStatus(id, status) {
  const response = await apiClient.patch(`/users/${id}/status`, { status })

  return response.data
}
