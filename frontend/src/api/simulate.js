// Simulation API calls
import client from './client'

export const simulateApi = {
  run: (params) => client.post('/simulate/', params).then((r) => r.data),
}
