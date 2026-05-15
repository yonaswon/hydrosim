import React from 'react'
import {
  ResponsiveContainer, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceDot,
} from 'recharts'
import SkeletonCard from '../ui/SkeletonCard'

export default function HydrographChart({ results }) {
  const wb = results?.water_balance
  const mannings = results?.mannings
  if (!wb?.time_series?.length) return <SkeletonCard message="Run a simulation to see hydrograph" />

  // Build discharge proxy from runoff time-series scaled by Manning's Q
  const baseQ = mannings?.Q ?? 1
  const data = wb.time_series.map(d => ({
    time: d.timestep,
    discharge: +(d.runoff_mm * baseQ * 0.01).toFixed(4),
  }))

  const peak = data.reduce((max, d) => d.discharge > max.discharge ? d : max, data[0])

  return (
    <div>
      <h3 className="text-sm font-semibold mb-3" style={{ color: '#B0BEC5' }}>
        Runoff Hydrograph
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="hydroGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00BFA5" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#00BFA5" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey="time" tick={{ fill: '#90A4AE', fontSize: 11 }} label={{ value: 'Timestep', position: 'insideBottom', offset: -2, fill: '#90A4AE', fontSize: 11 }} />
          <YAxis tick={{ fill: '#90A4AE', fontSize: 11 }} label={{ value: 'm³/s', angle: -90, position: 'insideLeft', fill: '#90A4AE', fontSize: 11 }} />
          <Tooltip contentStyle={{ background: '#112240', border: '1px solid rgba(0,191,165,0.3)', borderRadius: 8, color: '#E0F2F1' }} />
          <Legend wrapperStyle={{ color: '#90A4AE', fontSize: 12 }} />
          <Area type="monotone" dataKey="discharge" name="Discharge (m³/s)"
            stroke="#00BFA5" fill="url(#hydroGrad)" strokeWidth={2} isAnimationActive />
          {peak && (
            <ReferenceDot x={peak.time} y={peak.discharge} r={5} fill="#FF7043" stroke="#FF7043"
              label={{ value: `Qp=${peak.discharge.toFixed(3)}`, fill: '#FF7043', fontSize: 10, position: 'top' }} />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
