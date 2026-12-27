import axios from 'axios'

export const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ||
  'http://localhost:5000/api'

let csrfToken = null
let unauthorizedHandler = null

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
  withCredentials: true,
})

apiClient.interceptors.request.use((config) => {
  const method = config.method?.toLowerCase()

  if (csrfToken && ['post', 'put', 'patch', 'delete'].includes(method)) {
    config.headers ||= {}

    if (typeof config.headers.set === 'function') {
      config.headers.set('X-CSRF-Token', csrfToken)
    } else {
      config.headers['X-CSRF-Token'] = csrfToken
    }
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => {
    const method = response.config.method?.toLowerCase()
    if (['post', 'patch', 'put', 'delete'].includes(method)) {
      window.dispatchEvent(new Event('shiftsync:notifications-changed'))
    }
    return response
  },
  (error) => {
    if (error.response?.status === 401 && !error.config?.skipUnauthorizedHandling) {
      unauthorizedHandler?.()
    }

    return Promise.reject(error)
  },
)

export function setCsrfToken(token) {
  csrfToken = token || null
}

export function clearCsrfToken() {
  csrfToken = null
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler

  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null
    }
  }
}

export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  return error.response?.data || {
    code: 'NETWORK_ERROR',
    message: fallback,
  }
}
