import axios from 'axios'

const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ||
  'http://localhost:5000/api'

const client = axios.create({
  baseURL: apiBaseUrl,
  timeout: 5000,
  validateStatus: (status) => status < 600,
})

export async function getHealth() {
  const response = await client.get('/health')

  return {
    httpStatus: response.status,
    data: response.data,
  }
}

export { apiBaseUrl }
