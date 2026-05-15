import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trash2, Eye, Download, Plus } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Sidebar from '../components/layout/Sidebar'
import { useSessions, useDeleteSession } from '../hooks/useSessions'
import { sessionsApi } from '../api/sessions'
import { downloadCSV, formatForExport, bulkExportZip } from '../utils/export'

const STATUS_COLORS = {
  pending: '#90A4AE',
  running: '#4DD0E1',
  completed: '#66BB6A',
  failed: '#FF7043',
}

export default function SessionsPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState([])
  const [deleteId, setDeleteId] = useState(null)

  const { data, isLoading } = useSessions({ search, status: statusFilter, page })
  const deleteSession = useDeleteSession()
  const sessions = data?.results || []
  const totalPages = Math.ceil((data?.count || 0) / 20)

  const toggleSelect = (id) => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleDelete = async () => {
    if (!deleteId) return
    await deleteSession.mutateAsync(deleteId)
    setDeleteId(null)
  }

  const handleBulkExport = async () => {
    const toExport = sessions.filter(s => selected.includes(s.id))
    await bulkExportZip(toExport)
  }

  return (
    <div className="min-h-screen" style={{ background: '#0a1628' }}>
      <Sidebar />
      <Navbar />
      <main className="lg:ml-56 pt-14 p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-2xl font-bold text-white">My Simulations</h1>
          <Link to="/simulate" className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: '#00BFA5', color: '#0a1628' }}>
            <Plus size={14} /> New Simulation
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-4">
          <input
            type="search"
            placeholder="Search by name…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="rounded-lg px-3 py-2 text-sm flex-1 min-w-48"
            style={{ background: 'rgba(17,34,64,0.9)', border: '1px solid rgba(0,191,165,0.3)', color: '#E0F2F1' }}
            aria-label="Search sessions"
          />
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="rounded-lg px-3 py-2 text-sm"
            style={{ background: 'rgba(17,34,64,0.9)', border: '1px solid rgba(0,191,165,0.3)', color: '#E0F2F1' }}
            aria-label="Filter by status">
            <option value="">All statuses</option>
            {['pending', 'running', 'completed', 'failed'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {selected.length > 0 && (
            <button onClick={handleBulkExport} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm"
              style={{ background: 'rgba(0,191,165,0.1)', color: '#00BFA5', border: '1px solid rgba(0,191,165,0.3)' }}>
              <Download size={14} /> Export {selected.length} selected
            </button>
          )}
        </div>

        {/* Table */}
        <div className="rounded-xl overflow-hidden" style={{ background: 'rgba(17,34,64,0.8)', border: '1px solid rgba(0,191,165,0.2)' }}>
          {isLoading ? (
            <div className="p-8 text-center" style={{ color: '#90A4AE' }}>Loading…</div>
          ) : sessions.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm mb-3" style={{ color: '#546E7A' }}>No simulations yet.</p>
              <Link to="/simulate" style={{ color: '#00BFA5' }} className="text-sm">Run your first simulation →</Link>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(0,191,165,0.15)', color: '#90A4AE' }}>
                  <th className="px-4 py-3 text-left w-8">
                    <input type="checkbox" onChange={e => setSelected(e.target.checked ? sessions.map(s => s.id) : [])}
                      checked={selected.length === sessions.length && sessions.length > 0}
                      aria-label="Select all" />
                  </th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map(s => (
                  <tr key={s.id} style={{ borderBottom: '1px solid rgba(0,191,165,0.08)' }}>
                    <td className="px-4 py-3">
                      <input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggleSelect(s.id)} aria-label={`Select ${s.name}`} />
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/sessions/${s.id}/results`} className="hover:underline" style={{ color: '#E0F2F1' }}>{s.name}</Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs" style={{
                        background: `${STATUS_COLORS[s.status]}22`,
                        color: STATUS_COLORS[s.status] || '#90A4AE',
                      }}>
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3" style={{ color: '#90A4AE' }}>
                      {new Date(s.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link to={`/sessions/${s.id}/results`} title="View" style={{ color: '#4DD0E1' }}><Eye size={15} /></Link>
                        <button onClick={() => sessionsApi.exportCsv(s.id)} title="Export CSV" style={{ color: '#00BFA5' }}><Download size={15} /></button>
                        <button onClick={() => setDeleteId(s.id)} title="Delete" style={{ color: '#FF7043' }}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-4">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
              className="px-3 py-1.5 rounded-lg text-sm disabled:opacity-40"
              style={{ background: 'rgba(0,191,165,0.1)', color: '#00BFA5' }}>← Prev</button>
            <span className="px-3 py-1.5 text-sm" style={{ color: '#90A4AE' }}>Page {page} / {totalPages}</span>
            <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)}
              className="px-3 py-1.5 rounded-lg text-sm disabled:opacity-40"
              style={{ background: 'rgba(0,191,165,0.1)', color: '#00BFA5' }}>Next →</button>
          </div>
        )}

        {/* Delete confirmation modal */}
        {deleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="rounded-xl p-6 w-80" style={{ background: '#112240', border: '1px solid rgba(0,191,165,0.3)' }}>
              <h3 className="font-semibold text-white mb-2">Delete simulation?</h3>
              <p className="text-sm mb-4" style={{ color: '#90A4AE' }}>This action cannot be undone.</p>
              <div className="flex gap-3">
                <button onClick={handleDelete} className="flex-1 py-2 rounded-lg text-sm font-semibold"
                  style={{ background: '#FF7043', color: 'white' }}>Delete</button>
                <button onClick={() => setDeleteId(null)} className="flex-1 py-2 rounded-lg text-sm"
                  style={{ background: 'rgba(255,255,255,0.05)', color: '#E0F2F1' }}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
