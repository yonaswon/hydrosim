import React from 'react'

/**
 * Synchronized slider + number input.
 * Props: label, name, value, onChange, min, max, step, unit, tooltip
 */
export default function DualSliderInput({
  label, name, value, onChange,
  min = 0, max = 100, step = 1,
  unit = '', tooltip = '', error = ''
}) {
  const handleSlider = (e) => onChange(parseFloat(e.target.value))
  const handleNumber = (e) => {
    const v = parseFloat(e.target.value)
    if (!isNaN(v)) onChange(Math.min(max, Math.max(min, v)))
  }

  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-1">
        <label htmlFor={name} className="text-sm font-medium" style={{ color: '#B0BEC5' }}>
          {label}
          {unit && <span className="ml-1 text-xs" style={{ color: '#90A4AE' }}>({unit})</span>}
        </label>
        {tooltip && (
          <span className="relative group cursor-help text-xs ml-1" style={{ color: '#4DD0E1' }} title={tooltip}>
            ⓘ
          </span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <input
            id={name}
            type="range"
            min={min} max={max} step={step}
            value={value}
            onChange={handleSlider}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #00BFA5 ${pct}%, rgba(17,34,64,0.8) ${pct}%)`,
              accentColor: '#00BFA5',
            }}
            aria-label={label}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
          />
        </div>
        <input
          type="number"
          min={min} max={max} step={step}
          value={value}
          onChange={handleNumber}
          className="w-20 rounded-lg px-2 py-1 text-sm text-right font-mono focus:outline-none"
          style={{
            background: 'rgba(17,34,64,0.9)',
            border: error ? '1px solid #FF7043' : '1px solid rgba(0,191,165,0.3)',
            color: error ? '#FF7043' : '#E0F2F1',
          }}
          aria-label={`${label} value`}
        />
      </div>
      {error && <p className="text-xs mt-1" style={{ color: '#FF7043' }}>{error}</p>}
    </div>
  )
}
