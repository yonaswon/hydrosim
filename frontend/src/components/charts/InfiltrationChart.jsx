import React from 'react'
import {
  ResponsiveContainer, ComposedChart, Line, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine,
} from 'recharts'
import SkeletonCard from '../ui/SkeletonCard'

export default function InfiltrationChart({ results }) {
  const ga = results?.green_ampt
  if (!ga?.time_series?.length) return <SkeletonCard message="Run a simulation to see infiltration results" />

  const data = ga.time_series.map(d => ({
    time: +d.time_hr.toFixed(2),
    f: +d.infiltration_rate_mm_hr.toFixed(3),
    F: +d.cumulative_infiltration_mm.toFixed(2),
    runoff: +d.surface_runoff_mm.toFixed(3),
  }))

  const ponderingTime = ga.ponding_time

  return (
    <div>
      <h3 className="text-sm font-semibold mb-3" style={{ color: '#B0BEC5' }}>
        Green-Ampt Infiltration
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <ComposedChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey="time" tick={{ fill: '#90A4AE', fontSize: 11 }} label={{ value: 'Time (hr)', position: 'insideBottom', offset: -2, fill: '#90A4AE', fontSize: 11 }} />
          <YAxis yAxisId="rate" tick={{ fill: '#90A4AE', fontSize: 11 }} label={{ value: 'mm/hr', angle: -90, position: 'insideLeft', fill: '#90A4AE', fontSize: 11 }} />
          <YAxis yAxisId="cumul" orientation="right" tick={{ fill: '#90A4AE', fontSize: 11 }} label={{ value: 'mm', angle: 90, position: 'insideRight', fill: '#90A4AE', fontSize: 11 }} />
          <Tooltip contentStyle={{ background: '#112240', border: '1px solid rgba(0,191,165,0.3)', borderRadius: 8, color: '#E0F2F1' }} />
          <Legend wrapperStyle={{ color: '#90A4AE', fontSize: 12 }} />
          {ponderingTime != null && (
            <ReferenceLine yAxisId="rate" x={+ponderingTime.toFixed(2)} stroke="#FF7043" strokeDasharray="4 2"
              label={{ value: `Ponding t=${ponderingTime.toFixed(2)}hr`, fill: '#FF7043', fontSize: 10 }} />
          )}
          <Area yAxisId="cumul" type="monotone" dataKey="F" name="Cumul. Infiltration (mm)" fill="rgba(0,191,165,0.15)" stroke="#00BFA5" strokeWidth={1} isAnimationActive />
          <Line yAxisId="rate" type="monotone" dataKey="f" name="Infiltration Rate (mm/hr)" stroke="#4DD0E1" strokeWidth={2} dot={false} isAnimationActive />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
