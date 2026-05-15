import React from 'react'
import {
  ResponsiveContainer, AreaChart, Area, Bar, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine,
} from 'recharts'
import SkeletonCard from '../ui/SkeletonCard'

export default function SoilMoistureChart({ results }) {
  const wb = results?.water_balance
  if (!wb?.time_series?.length) return <SkeletonCard message="Run a simulation to see soil moisture results" />

  const fc = wb.time_series[0] ? undefined : null
  const data = wb.time_series.map(d => ({
    day: d.timestep,
    moisture: +d.soil_moisture_pct.toFixed(1),
    precip: +d.precipitation_mm.toFixed(1),
  }))

  // Infer field_capacity and wilting_point from summary if available
  const fieldCapacity = results?.parameters?.water_balance?.field_capacity ?? 40
  const wiltingPoint = results?.parameters?.water_balance?.wilting_point ?? 15

  return (
    <div>
      <h3 className="text-sm font-semibold mb-3" style={{ color: '#B0BEC5' }}>
        Soil Moisture Over Time
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <ComposedChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey="day" tick={{ fill: '#90A4AE', fontSize: 11 }} label={{ value: 'Timestep', position: 'insideBottom', offset: -2, fill: '#90A4AE', fontSize: 11 }} />
          <YAxis yAxisId="moisture" domain={[0, 100]} tick={{ fill: '#90A4AE', fontSize: 11 }} label={{ value: '%', angle: -90, position: 'insideLeft', fill: '#90A4AE', fontSize: 11 }} />
          <YAxis yAxisId="precip" orientation="right" tick={{ fill: '#90A4AE', fontSize: 11 }} />
          <Tooltip contentStyle={{ background: '#112240', border: '1px solid rgba(0,191,165,0.3)', borderRadius: 8, color: '#E0F2F1' }} />
          <Legend wrapperStyle={{ color: '#90A4AE', fontSize: 12 }} />
          <ReferenceLine yAxisId="moisture" y={fieldCapacity} stroke="#4DD0E1" strokeDasharray="4 2" label={{ value: `FC=${fieldCapacity}%`, fill: '#4DD0E1', fontSize: 10 }} />
          <ReferenceLine yAxisId="moisture" y={wiltingPoint} stroke="#FF7043" strokeDasharray="4 2" label={{ value: `WP=${wiltingPoint}%`, fill: '#FF7043', fontSize: 10 }} />
          <Bar yAxisId="precip" dataKey="precip" name="Precipitation (mm)" fill="rgba(77,208,225,0.25)" />
          <Area yAxisId="moisture" type="monotone" dataKey="moisture" name="Soil Moisture (%)"
            fill="rgba(0,191,165,0.2)" stroke="#00BFA5" strokeWidth={2} isAnimationActive />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
