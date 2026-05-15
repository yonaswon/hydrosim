// useSimulation hook — wraps simulate API call with loading/error state
// Implemented in Task 13
import { useState } from 'react'
import { simulateApi } from '../api/simulate'

export function useSimulation() {
  const [result, setResult] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  const runSimulation = async (params) => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await simulateApi.run(params)
      setResult(data)
      return data
    } catch (err) {
      setError(err.response?.data || { detail: 'Simulation failed' })
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  return { result, isLoading, error, runSimulation }
}
