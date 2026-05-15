// Authentication API calls
import client from './client'
import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

export const authApi = {
  register: (data) => client.post('/auth/register/', data),

  login: async (credentials) => {
    const response = await axios.post(`${BASE_URL}/auth/token/`, credentials)
    const { access, refresh } = response.data
    localStorage.setItem('access_token', access)
    localStorage.setItem('refresh_token', refresh)
    return response.data
  },

  refresh: (refreshToken) =>
    axios.post(`${BASE_URL}/auth/token/refresh/`, { refresh: refreshToken }),

  logout: () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  },
}
