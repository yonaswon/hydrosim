import React from 'react'
import {
  ResponsiveContainer, ComposedChart, Line, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine,
} from 'recharts'
import SkeletonCard from '../ui/SkeletonCard'

export default function RunoffChart({ results }) {
  const scs = results?.scs_cn
  if (!scs) return <SkeletonCard message="Run a simulation to see runoff results" />

  // SCS-CN is a single-step result — build a simple 2-point chart
  const data = [
    { label: 'Before', rainfall: 0, runoff: 0 },
    { label: 'After', rainfall: scs.P, runoff: scs.Q },
  ]
  const Ia = scs.Ia ?? 0

  return (
    <div>
      <h3 className="text-sm font-semibold mb-3" style={{ color: '#B0BEC5' }}>
        SCS Curve Number — Runoff
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <ComposedChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey="label" tick={{ fill: '#90A4AE', fontSize: 11 }} />
          <YAxis yAxisId="left" tick={{ fill: '#90A4AE', fontSize: 11 }} label={{ value: 'mm', angle: -90, position: 'insideLeft', fill: '#90A4AE', fontSize: 11 }} />
          <YAxis yAxisId="right" orientation="right" tick={{ fill: '#90A4AE', fontSize: 11 }} />
          <Tooltip
            contentStyle={{ background: '#112240', border: '1px solid rgba(0,191,165,0.3)', borderRadius: 8, color: '#E0F2F1' }}
          />
          <Legend wrapperStyle={{ color: '#90A4AE', fontSize: 12 }} />
          <ReferenceLine yAxisId="left" y={Ia} stroke="#FF7043" strokeDasharray="4 2" label={{ value: `Ia=${Ia.toFixed(1)}`, fill: '#FF7043', fontSize: 10 }} />
          <Bar yAxisId="right" dataKey="rainfall" name="Rainfall (mm)" fill="rgba(77,208,225,0.4)" />
          <Line yAxisId="left" type="monotone" dataKey="runoff" name="Runoff (mm)" stroke="#00BFA5" strokeWidth={2} dot={{ fill: '#00BFA5' }} isAnimationActive />
        </ComposedChart>
      </ResponsiveContainer>
      <div className="mt-3 grid grid-cols-3 gap-3 text-center text-xs">
        {[
          { label: 'CN', value: scs.CN?.toFixed(0) },
          { label: 'S (mm)', value: scs.S?.toFixed(1) },
          { label: 'Q (mm)', value: scs.Q?.toFixed(2) },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-lg py-2" style={{ background: 'rgba(0,191,165,0.08)', border: '1px solid rgba(0,191,165,0.15)' }}>
            <p style={{ color: '#90A4AE' }}>{label}</p>
            <p className="font-mono font-bold" style={{ color: '#00BFA5' }}>{value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
