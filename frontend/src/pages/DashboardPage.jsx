import React from 'react'
import { Link } from 'react-router-dom'
import { FlaskConical, FolderOpen, TrendingUp, Layers } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Sidebar from '../components/layout/Sidebar'
import { useAuth } from '../hooks/useAuth'
import { useSessions } from '../hooks/useSessions'

const MODEL_CARDS = [
  { title: 'SCS Curve Number', formula: 'Q = (P − 0.2S)² / (P + 0.8S)', desc: 'Estimates surface runoff from rainfall based on soil type and land use.' },
  { title: 'Green-Ampt', formula: 'f(t) = Ke × (1 + ψΔθ / F(t))', desc: 'Physically-based infiltration model with iterative wetting front solver.' },
  { title: "Manning's Flow", formula: 'V = (1/n) × R²/³ × S¹/²', desc: 'Open channel flow velocity and discharge for any cross-section.' },
  { title: 'Water Balance', formula: 'ΔS = P − Q − ET − D', desc: 'Tracks soil moisture partitioning across multiple soil layers over time.' },
]

const QUICK_PRESETS = [
  { name: 'Urban Flash Flood', desc: 'High CN, clay soil, intense storm', cn: 90 },
  { name: 'Agricultural Dry Season', desc: 'Sandy loam, low initial moisture', cn: 67 },
  { name: 'Forested Watershed', desc: 'Low CN, high infiltration', cn: 55 },
]

function StatCard({ icon: Icon, label, value, color = '#00BFA5' }) {
  return (
    <div className="rounded-xl p-5" style={{ background: 'rgba(17,34,64,0.8)', border: '1px solid rgba(0,191,165,0.2)' }}>
      <div className="flex items-center gap-3 mb-2">
        <Icon size={18} style={{ color }} />
        <span className="text-sm" style={{ color: '#90A4AE' }}>{label}</span>
      </div>
      <p className="text-2xl font-mono font-bold" style={{ color }}>{value}</p>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { data: sessionsData } = useSessions({ page: 1 })
  const sessions = sessionsData?.results || []
  const total = sessionsData?.count || 0
  const completed = sessions.filter(s => s.status === 'completed').length

  return (
    <div className="min-h-screen" style={{ background: '#0a1628' }}>
      <Sidebar />
      <Navbar />
      <main className="lg:ml-56 pt-14 p-6">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-white">
            Welcome back, {user?.username || 'Hydrologist'}
          </h1>
          <p className="mt-1 text-sm" style={{ color: '#90A4AE' }}>
            Your hydrology simulation dashboard
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={FolderOpen} label="Total Simulations" value={total} />
          <StatCard icon={TrendingUp} label="Completed" value={completed} color="#66BB6A" />
          <StatCard icon={Layers} label="Models Available" value="4" color="#4DD0E1" />
          <StatCard icon={FlaskConical} label="Presets" value="5+" color="#FF7043" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent sessions */}
          <div className="lg:col-span-2 rounded-xl p-5" style={{ background: 'rgba(17,34,64,0.8)', border: '1px solid rgba(0,191,165,0.2)' }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-white">Recent Simulations</h2>
              <Link to="/sessions" className="text-xs" style={{ color: '#00BFA5' }}>View all →</Link>
            </div>
            {sessions.length === 0 ? (
              <div className="text-center py-8">
                <FlaskConical size={32} style={{ color: 'rgba(0,191,165,0.3)', margin: '0 auto 8px' }} />
                <p className="text-sm" style={{ color: '#546E7A' }}>No simulations yet.</p>
                <Link to="/simulate" className="text-sm mt-2 inline-block" style={{ color: '#00BFA5' }}>Run your first →</Link>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ color: '#90A4AE' }}>
                    <th className="text-left pb-2">Name</th>
                    <th className="text-left pb-2">Status</th>
                    <th className="text-left pb-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.slice(0, 5).map(s => (
                    <tr key={s.id} className="border-t" style={{ borderColor: 'rgba(0,191,165,0.08)' }}>
                      <td className="py-2">
                        <Link to={`/sessions/${s.id}/results`} style={{ color: '#E0F2F1' }} className="hover:underline">
                          {s.name}
                        </Link>
                      </td>
                      <td className="py-2">
                        <span className="px-2 py-0.5 rounded-full text-xs" style={{
                          background: s.status === 'completed' ? 'rgba(102,187,106,0.15)' : 'rgba(144,164,174,0.15)',
                          color: s.status === 'completed' ? '#66BB6A' : '#90A4AE',
                        }}>
                          {s.status}
                        </span>
                      </td>
                      <td className="py-2" style={{ color: '#90A4AE' }}>
                        {new Date(s.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Quick start */}
          <div className="rounded-xl p-5" style={{ background: 'rgba(17,34,64,0.8)', border: '1px solid rgba(0,191,165,0.2)' }}>
            <h2 className="font-semibold text-white mb-4">Quick Start</h2>
            <div className="flex flex-col gap-3">
              {QUICK_PRESETS.map(p => (
                <Link key={p.name} to="/simulate"
                  className="rounded-lg p-3 transition-colors hover:bg-white/5"
                  style={{ background: 'rgba(0,191,165,0.05)', border: '1px solid rgba(0,191,165,0.15)' }}>
                  <p className="text-sm font-medium text-white">{p.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: '#90A4AE' }}>{p.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Model reference */}
        <div className="mt-6">
          <h2 className="font-semibold text-white mb-4">Model Reference</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {MODEL_CARDS.map(m => (
              <div key={m.title} className="rounded-xl p-4" style={{ background: 'rgba(17,34,64,0.8)', border: '1px solid rgba(0,191,165,0.15)', borderTop: '2px solid #00BFA5' }}>
                <h3 className="font-semibold text-white text-sm mb-1">{m.title}</h3>
                <code className="text-xs block mb-2" style={{ color: '#4DD0E1', fontFamily: 'IBM Plex Mono, monospace' }}>{m.formula}</code>
                <p className="text-xs" style={{ color: '#90A4AE' }}>{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
