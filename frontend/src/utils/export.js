/**
 * Client-side export utilities for simulation results.
 */

export function downloadCSV(rows, filename = 'results.csv') {
  if (!rows?.length) return
  const headers = Object.keys(rows[0])
  const lines = [
    headers.join(','),
    ...rows.map(row => headers.map(h => {
      const v = row[h] ?? ''
      return typeof v === 'string' && v.includes(',') ? `"${v}"` : v
    }).join(',')),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
  triggerDownload(blob, filename)
}

export function downloadJSON(data, filename = 'results.json') {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  triggerDownload(blob, filename)
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Flatten simulation results into a flat array for CSV export.
 * Columns: time_step, model, parameter, value, unit
 */
export function formatForExport(results) {
  const rows = []

  // SCS-CN (single step)
  const scs = results?.scs_cn
  if (scs) {
    const fields = [['Q', 'mm'], ['S', 'mm'], ['Ia', 'mm'], ['CN', ''], ['P', 'mm']]
    fields.forEach(([f, unit]) => {
      if (scs[f] !== undefined) rows.push({ time_step: 0, model: 'scs_cn', parameter: f, value: scs[f], unit })
    })
  }

  // Green-Ampt time series
  const ga = results?.green_ampt
  if (ga?.time_series) {
    ga.time_series.forEach(d => {
      rows.push({ time_step: d.time_hr, model: 'green_ampt', parameter: 'infiltration_rate', value: d.infiltration_rate_mm_hr, unit: 'mm/hr' })
      rows.push({ time_step: d.time_hr, model: 'green_ampt', parameter: 'cumulative_infiltration', value: d.cumulative_infiltration_mm, unit: 'mm' })
      rows.push({ time_step: d.time_hr, model: 'green_ampt', parameter: 'surface_runoff', value: d.surface_runoff_mm, unit: 'mm' })
    })
  }

  // Manning's (single step)
  const mn = results?.mannings
  if (mn) {
    const fields = [['V', 'm/s'], ['Q', 'm3/s'], ['R', 'm'], ['froude_number', '']]
    fields.forEach(([f, unit]) => {
      if (mn[f] !== undefined) rows.push({ time_step: 0, model: 'mannings', parameter: f, value: mn[f], unit })
    })
  }

  // Water balance time series
  const wb = results?.water_balance
  if (wb?.time_series) {
    wb.time_series.forEach(d => {
      const fields = [
        ['precipitation_mm', 'mm'], ['ET_mm', 'mm'],
        ['deep_percolation_mm', 'mm'], ['runoff_mm', 'mm'],
        ['soil_moisture_pct', '%'],
      ]
      fields.forEach(([f, unit]) => {
        if (d[f] !== undefined) rows.push({ time_step: d.timestep, model: 'water_balance', parameter: f, value: d[f], unit })
      })
    })
  }

  return rows
}

/**
 * Bulk export multiple sessions as a ZIP of CSVs using JSZip.
 */
export async function bulkExportZip(sessions) {
  const JSZip = (await import('jszip')).default
  const zip = new JSZip()
  sessions.forEach(session => {
    if (session.results) {
      const rows = formatForExport(session.results)
      const headers = ['time_step', 'model', 'parameter', 'value', 'unit']
      const lines = [headers.join(','), ...rows.map(r => headers.map(h => r[h] ?? '').join(','))]
      zip.file(`session_${session.id}_${session.name?.replace(/\s+/g, '_')}.csv`, lines.join('\n'))
    }
  })
  const blob = await zip.generateAsync({ type: 'blob' })
  triggerDownload(blob, 'hydrosim_export.zip')
}
