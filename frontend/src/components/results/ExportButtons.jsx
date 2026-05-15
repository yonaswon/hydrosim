import React from 'react'
import { Download } from 'lucide-react'
import { sessionsApi } from '../../api/sessions'
import { downloadCSV, downloadJSON, formatForExport } from '../../utils/export'

export default function ExportButtons({ sessionId, results }) {
  const handleCSV = async () => {
    if (sessionId) {
      // Server-side export
      try {
        const res = await sessionsApi.exportCsv(sessionId)
        const url = URL.createObjectURL(res.data)
        const a = document.createElement('a')
        a.href = url
        a.download = `session_${sessionId}_results.csv`
        a.click()
        URL.revokeObjectURL(url)
        return
      } catch {}
    }
    // Client-side fallback
    if (results) downloadCSV(formatForExport(results), `session_${sessionId || 'results'}.csv`)
  }

  const handleJSON = () => {
    if (results) downloadJSON(results, `session_${sessionId || 'results'}.json`)
  }

  return (
    <div className="flex gap-2">
      <button onClick={handleCSV} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
        style={{ background: 'rgba(0,191,165,0.1)', color: '#00BFA5', border: '1px solid rgba(0,191,165,0.3)' }}>
        <Download size={12} /> CSV
      </button>
      <button onClick={handleJSON} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
        style={{ background: 'rgba(0,191,165,0.1)', color: '#00BFA5', border: '1px solid rgba(0,191,165,0.3)' }}>
        <Download size={12} /> JSON
      </button>
    </div>
  )
}
