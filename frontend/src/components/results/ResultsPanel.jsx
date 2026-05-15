import React, { useState } from 'react'
import { Download, Copy, CheckCircle } from 'lucide-react'
import RunoffChart from '../charts/RunoffChart'
import InfiltrationChart from '../charts/InfiltrationChart'
import SoilMoistureChart from '../charts/SoilMoistureChart'
import HydrographChart from '../charts/HydrographChart'
import { downloadCSV, downloadJSON, formatForExport } from '../../utils/export'

const TABS = ['Runoff', 'Infiltration', 'Channel Flow', 'Water Balance', 'All Charts']

function StatCard({ label, value, unit }) {
  return (
    <div className="rounded-xl p-4 text-center" style={{ background: 'rgba(17,34,64,0.8)', border: '1px solid rgba(0,191,165,0.2)' }}>
      <p className="text-xs mb-1" style={{ color: '#90A4AE' }}>{label}</p>
      <p className="text-xl font-mono font-bold" style={{ color: '#00BFA5' }}>
        {value ?? '—'}
        {unit && <span className="text-xs font-normal ml-1" style={{ color: '#90A4AE' }}>{unit}</span>}
      </p>
    </div>
  )
}

export default function ResultsPanel({ results, sessionId, executionMs }) {
  const [activeTab, setActiveTab] = useState(0)
  const [copied, setCopied] = useState(false)

  if (!results) return null

  const scs = results.scs_cn
  const ga = results.green_ampt
  const mn = results.mannings
  const wb = results.water_balance

  const peakRunoff = scs?.Q?.toFixed(2)
  const totalInfil = ga?.time_series?.length
    ? ga.time_series[ga.time_series.length - 1]?.cumulative_infiltration_mm?.toFixed(1)
    : null
  const velocity = mn?.V?.toFixed(3)
  const finalMoisture = wb?.time_series?.length
    ? wb.time_series[wb.time_series.length - 1]?.soil_moisture_pct?.toFixed(1)
    : null

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleExportCSV = () => {
    const rows = formatForExport(results)
    downloadCSV(rows, `session_${sessionId || 'results'}.csv`)
  }

  const handleExportJSON = () => {
    downloadJSON(results, `session_${sessionId || 'results'}.json`)
  }

  const tabStyle = (i) => ({
    padding: '6px 14px',
    borderRadius: '6px 6px 0 0',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    border: 'none',
    background: activeTab === i ? 'rgba(0,191,165,0.15)' : 'transparent',
    color: activeTab === i ? '#00BFA5' : '#90A4AE',
    borderBottom: activeTab === i ? '2px solid #00BFA5' : '2px solid transparent',
  })

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <CheckCircle size={18} style={{ color: '#66BB6A' }} />
          <span className="font-semibold text-white">Simulation Complete</span>
          {executionMs && (
            <span className="text-xs px-2 py-0.5 rounded-full font-mono" style={{ background: 'rgba(0,191,165,0.1)', color: '#00BFA5' }}>
              {executionMs}ms
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportCSV} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs transition-colors"
            style={{ background: 'rgba(0,191,165,0.1)', color: '#00BFA5', border: '1px solid rgba(0,191,165,0.3)' }}>
            <Download size={12} /> CSV
          </button>
          <button onClick={handleExportJSON} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs transition-colors"
            style={{ background: 'rgba(0,191,165,0.1)', color: '#00BFA5', border: '1px solid rgba(0,191,165,0.3)' }}>
            <Download size={12} /> JSON
          </button>
          <button onClick={handleCopyLink} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs transition-colors"
            style={{ background: 'rgba(0,191,165,0.1)', color: copied ? '#66BB6A' : '#00BFA5', border: '1px solid rgba(0,191,165,0.3)' }}>
            <Copy size={12} /> {copied ? 'Copied!' : 'Link'}
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatCard label="Peak Runoff" value={peakRunoff} unit="mm" />
        <StatCard label="Total Infiltration" value={totalInfil} unit="mm" />
        <StatCard label="Channel Velocity" value={velocity} unit="m/s" />
        <StatCard label="Final Soil Moisture" value={finalMoisture} unit="%" />
      </div>

      {/* Tabs */}
      <div className="flex border-b mb-4" style={{ borderColor: 'rgba(0,191,165,0.15)' }}>
        {TABS.map((t, i) => (
          <button key={t} style={tabStyle(i)} onClick={() => setActiveTab(i)}>{t}</button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === 0 && <RunoffChart results={results} />}
        {activeTab === 1 && <InfiltrationChart results={results} />}
        {activeTab === 2 && (
          <div className="rounded-xl p-4" style={{ background: 'rgba(17,34,64,0.6)', border: '1px solid rgba(0,191,165,0.15)' }}>
            <h3 className="text-sm font-semibold mb-3" style={{ color: '#B0BEC5' }}>Manning's Channel Flow</h3>
            {mn ? (
              <div className="grid grid-cols-2 gap-3 text-sm font-mono">
                {Object.entries({ V: `${mn.V?.toFixed(3)} m/s`, Q: `${mn.Q?.toFixed(3)} m³/s`, R: `${mn.R?.toFixed(3)} m`, Fr: mn.froude_number?.toFixed(3), Regime: mn.flow_regime }).map(([k, v]) => (
                  <div key={k} className="flex justify-between px-3 py-2 rounded-lg" style={{ background: 'rgba(0,191,165,0.05)' }}>
                    <span style={{ color: '#90A4AE' }}>{k}</span>
                    <span style={{ color: '#00BFA5' }}>{v}</span>
                  </div>
                ))}
              </div>
            ) : <p style={{ color: '#546E7A' }}>No data</p>}
          </div>
        )}
        {activeTab === 3 && <SoilMoistureChart results={results} />}
        {activeTab === 4 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <RunoffChart results={results} />
            <InfiltrationChart results={results} />
            <SoilMoistureChart results={results} />
            <HydrographChart results={results} />
          </div>
        )}
      </div>
    </div>
  )
}
