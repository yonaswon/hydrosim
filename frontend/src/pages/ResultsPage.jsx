import React from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { ChevronRight, RefreshCw } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Sidebar from '../components/layout/Sidebar'
import ResultsPanel from '../components/results/ResultsPanel'
import { useSession } from '../hooks/useSessions'

function ParamRow({ label, value }) {
  return (
    <div className="flex justify-between py-1.5 border-b text-xs" style={{ borderColor: 'rgba(0,191,165,0.08)' }}>
      <span style={{ color: '#90A4AE' }}>{label}</span>
      <span className="font-mono" style={{ color: '#E0F2F1' }}>{value}</span>
    </div>
  )
}

function ParamSection({ title, params }) {
  if (!params) return null
  return (
    <div className="mb-4">
      <h4 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#00BFA5' }}>{title}</h4>
      {Object.entries(params).map(([k, v]) => (
        <ParamRow key={k} label={k} value={Array.isArray(v) ? `[${v.slice(0, 3).join(', ')}…]` : String(v)} />
      ))}
    </div>
  )
}

export default function ResultsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: session, isLoading, error } = useSession(id)

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a1628' }}>
        <div className="animate-spin h-8 w-8 rounded-full border-2 border-t-transparent" style={{ borderColor: '#00BFA5' }} />
      </div>
    )
  }

  if (error || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a1628' }}>
        <div className="text-center">
          <p className="text-white mb-4">Session not found.</p>
          <Link to="/sessions" style={{ color: '#00BFA5' }}>← Back to sessions</Link>
        </div>
      </div>
    )
  }

  const params = session.parameters || {}

  return (
    <div className="min-h-screen" style={{ background: '#0a1628' }}>
      <Sidebar />
      <Navbar />
      <main className="lg:ml-56 pt-14 p-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm mb-4" aria-label="Breadcrumb">
          <Link to="/sessions" style={{ color: '#90A4AE' }}>Sessions</Link>
          <ChevronRight size={14} style={{ color: '#546E7A' }} />
          <span style={{ color: '#E0F2F1' }}>{session.name}</span>
        </nav>

        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-white">{session.name}</h1>
            <p className="text-sm mt-1" style={{ color: '#90A4AE' }}>
              {new Date(session.created_at).toLocaleString()} ·{' '}
              <span style={{ color: session.status === 'completed' ? '#66BB6A' : '#90A4AE' }}>{session.status}</span>
            </p>
          </div>
          <button
            onClick={() => navigate('/simulate', { state: { params: session.parameters } })}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm"
            style={{ background: 'rgba(0,191,165,0.1)', color: '#00BFA5', border: '1px solid rgba(0,191,165,0.3)' }}
          >
            <RefreshCw size={14} /> Re-run
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Parameter sidebar */}
          <aside className="lg:w-64 shrink-0 rounded-xl p-4 h-fit" style={{ background: 'rgba(17,34,64,0.8)', border: '1px solid rgba(0,191,165,0.2)' }}>
            <h3 className="font-semibold text-white text-sm mb-4">Parameters Used</h3>
            <ParamSection title="SCS-CN" params={params.scs_cn} />
            <ParamSection title="Green-Ampt" params={params.green_ampt} />
            <ParamSection title="Manning's" params={params.mannings} />
            <ParamSection title="Water Balance" params={params.water_balance} />
          </aside>

          {/* Results */}
          <div className="flex-1 rounded-xl p-5" style={{ background: 'rgba(17,34,64,0.8)', border: '1px solid rgba(0,191,165,0.2)' }}>
            {session.results ? (
              <ResultsPanel
                results={session.results}
                sessionId={session.id}
                executionMs={session.results?.total_execution_ms}
              />
            ) : (
              <p className="text-sm" style={{ color: '#546E7A' }}>No results available for this session.</p>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
