// Sessions API calls
import client from './client'

export const sessionsApi = {
  list: ({ search = '', status = '', page = 1 } = {}) =>
    client
      .get('/sessions/', { params: { search, status, page, page_size: 20 } })
      .then((r) => r.data),

  get: (id) => client.get(`/sessions/${id}/`).then((r) => r.data),

  create: (data) => client.post('/sessions/', data).then((r) => r.data),

  update: (id, data) => client.patch(`/sessions/${id}/`, data).then((r) => r.data),

  delete: (id) => client.delete(`/sessions/${id}/`),

  exportCsv: (id) =>
    client.get(`/sessions/${id}/export/`, { params: { format: 'csv' }, responseType: 'blob' }),

  exportJson: (id) =>
    client.get(`/sessions/${id}/export/`, { params: { format: 'json' } }).then((r) => r.data),
}
