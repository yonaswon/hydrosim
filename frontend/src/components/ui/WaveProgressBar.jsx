import React from 'react'

export default function WaveProgressBar({ label = 'Running simulation…' }) {
  return (
    <div className="w-full" role="status" aria-busy="true" aria-live="polite">
      <p className="text-sm mb-2 text-center" style={{ color: '#00BFA5' }}>{label}</p>
      <div className="relative h-2 rounded-full overflow-hidden" style={{ background: 'rgba(17,34,64,0.8)' }}>
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'linear-gradient(90deg, transparent, #00BFA5, #4DD0E1, #00BFA5, transparent)',
            backgroundSize: '200% 100%',
            animation: 'wave-slide 1.5s linear infinite',
          }}
        />
      </div>
      <style>{`
        @keyframes wave-slide {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </div>
  )
}
