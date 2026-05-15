// useSessions hook — wraps sessions API calls
// Implemented in Task 13
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { sessionsApi } from '../api/sessions'

export function useSessions({ search = '', status = '', page = 1 } = {}) {
  return useQuery({
    queryKey: ['sessions', { search, status, page }],
    queryFn: () => sessionsApi.list({ search, status, page }),
  })
}

export function useSession(id) {
  return useQuery({
    queryKey: ['sessions', id],
    queryFn: () => sessionsApi.get(id),
    enabled: !!id,
  })
}

export function useDeleteSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => sessionsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] })
    },
  })
}
