// Presets API calls
import client from './client'

export const presetsApi = {
  list: () => client.get('/presets/').then((r) => r.data),
  get: (id) => client.get(`/presets/${id}/`).then((r) => r.data),
}
