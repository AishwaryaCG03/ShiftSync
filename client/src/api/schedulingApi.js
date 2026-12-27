import { apiClient } from './httpClient'

export async function getShifts(params = {}) {
  const { data } = await apiClient.get('/shifts', { params })
  return data
}

export async function createShift(payload) { const { data } = await apiClient.post('/shifts', payload); return data }
export async function updateShift(id, payload) { const { data } = await apiClient.patch(`/shifts/${id}`, payload); return data }
export async function cancelShift(id) { const { data } = await apiClient.patch(`/shifts/${id}/cancel`); return data }
export async function getReplacementApprovals(params = {}) { const { data } = await apiClient.get('/replacement-requests', { params }); return data }
export async function decideReplacementRequest(id, payload) { const { data } = await apiClient.patch(`/replacement-requests/${id}/decision`, payload); return data }
export async function getManagerDashboard(params = {}) { const { data } = await apiClient.get('/dashboard/manager', { params }); return data }
export async function getActivity() { const { data } = await apiClient.get('/activity'); return data }

export async function getAvailability(params = {}) {
  const { data } = await apiClient.get('/availability', { params })
  return data
}

export async function createAvailability(payload) {
  const { data } = await apiClient.post('/availability', payload)
  return data
}

export async function updateAvailability(id, payload) {
  const { data } = await apiClient.patch(`/availability/${id}`, payload)
  return data
}

export async function deleteAvailability(id) {
  await apiClient.delete(`/availability/${id}`)
}

export async function getEmployeeDashboard() {
  const { data } = await apiClient.get('/dashboard/employee')
  return data
}

export async function getMyReplacementRequests() {
  const { data } = await apiClient.get('/replacement-requests/mine')
  return data
}

export async function getIncomingReplacementRequests() {
  const { data } = await apiClient.get('/replacement-requests/incoming')
  return data
}

export async function createReplacementRequest(payload) {
  const { data } = await apiClient.post('/replacement-requests', payload)
  return data
}

export async function respondToReplacementRequest(id, response) {
  const { data } = await apiClient.post(`/replacement-requests/${id}/respond`, { response })
  return data
}

export async function cancelReplacementRequest(id) {
  const { data } = await apiClient.patch(`/replacement-requests/${id}/cancel`)
  return data
}

export async function getNotifications(params = {}) {
  const { data } = await apiClient.get('/notifications', { params })
  return data
}

export async function markNotificationRead(id) {
  const { data } = await apiClient.patch(`/notifications/${id}/read`)
  return data
}

export async function markAllNotificationsRead() {
  const { data } = await apiClient.patch('/notifications/read-all')
  return data
}
