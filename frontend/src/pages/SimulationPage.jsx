import React, { useState } from 'react'
import Navbar from '../components/layout/Navbar'
import Sidebar from '../components/layout/Sidebar'
import ParameterPanel from '../components/simulation/ParameterPanel'
import WatershedCanvas from '../components/charts/WatershedCanvas'
import ResultsPanel from '../components/results/ResultsPanel'
import { useSimulation } from '../hooks/useSimulation'
import { sessionsApi } from '../api/sessions'

export default function SimulationPage() {
  const { runSimulation, isLoading, error, result } = useSimulation()
  const [apiErrors, setApiErrors] = useState(null)

  const handleRun = async (params) => {
    setApiErrors(null)
    try {
      await runSimulation(params)
    } catch (err) {
      setApiErrors(err?.response?.data || 'Simulation failed')
    }
  }

  const handleSaveDraft = async (params) => {
    try {
      await sessionsApi.create({ name: params.session_name || 'Draft', status: 'pending', parameters: params })
    } catch (err) {
      console.error('Save draft failed', err)
    }
  }

  const results = result?.results

  return (
    <div className="min-h-screen" style={{ background: '#0a1628' }}>
      <Sidebar />
      <Navbar />
      <main className="lg:ml-56 pt-14 p-6">
        <h1 className="font-display text-2xl font-bold text-white mb-6">New Simulation</h1>
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left: Parameter Panel */}
          <div className="lg:w-2/5 rounded-xl overflow-hidden" style={{ background: 'rgba(17,34,64,0.8)', border: '1px solid rgba(0,191,165,0.2)', minHeight: 600 }}>
            <ParameterPanel
              onRun={handleRun}
              onSaveDraft={handleSaveDraft}
              isRunning={isLoading}
              apiErrors={apiErrors}
            />
          </div>

          {/* Right: Canvas + Results */}
          <div className="lg:w-3/5 flex flex-col gap-4">
            <WatershedCanvas results={results} isRunning={isLoading} />
            {results && (
              <div className="rounded-xl p-4" style={{ background: 'rgba(17,34,64,0.8)', border: '1px solid rgba(0,191,165,0.2)' }}>
                <ResultsPanel
                  results={results}
                  sessionId={result?.session_id}
                  executionMs={results?.total_execution_ms}
                />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
