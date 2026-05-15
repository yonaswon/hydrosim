import React from 'react'
import { BarChart3 } from 'lucide-react'

export default function SkeletonCard({ height = 240, message = 'Run a simulation to see results' }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl"
      style={{
        height,
        background: 'rgba(17,34,64,0.6)',
        border: '1px solid rgba(0,191,165,0.15)',
      }}
      aria-label="No data available"
    >
      <BarChart3 size={36} style={{ color: 'rgba(0,191,165,0.3)' }} aria-hidden="true" />
      <p className="mt-3 text-sm" style={{ color: '#546E7A' }}>{message}</p>
    </div>
  )
}
