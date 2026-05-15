import React, { useRef, useEffect, useState, useCallback } from 'react'

const W = 800, H = 300

function lerp(a, b, t) { return a + (b - a) * t }

export default function WatershedCanvas({ results, isRunning }) {
  const canvasRef = useRef(null)
  const rafRef = useRef(null)
  const rainDrops = useRef([])
  const [step, setStep] = useState(0)

  const wbSeries = results?.water_balance?.time_series || []
  const totalSteps = wbSeries.length

  // Init rain drops
  useEffect(() => {
    rainDrops.current = Array.from({ length: 40 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H * 0.35,
      speed: 1.5 + Math.random() * 2,
    }))
  }, [])

  const draw = useCallback((ctx, stepIdx) => {
    ctx.clearRect(0, 0, W, H)

    const entry = wbSeries[stepIdx] || {}
    const moisture = entry.soil_moisture_pct ?? 30
    const wetness = moisture / 100

    // Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.4)
    skyGrad.addColorStop(0, '#0a1628')
    skyGrad.addColorStop(1, '#112240')
    ctx.fillStyle = skyGrad
    ctx.fillRect(0, 0, W, H * 0.4)

    // Terrain surface
    ctx.beginPath()
    ctx.moveTo(0, H * 0.45)
    ctx.bezierCurveTo(W * 0.15, H * 0.25, W * 0.3, H * 0.5, W * 0.5, H * 0.38)
    ctx.bezierCurveTo(W * 0.65, H * 0.28, W * 0.8, H * 0.42, W, H * 0.4)
    ctx.lineTo(W, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    const r = Math.round(lerp(93, 62, wetness))
    const g = Math.round(lerp(64, 39, wetness))
    const b = Math.round(lerp(55, 31, wetness))
    ctx.fillStyle = `rgb(${r},${g},${b})`
    ctx.fill()

    // Topsoil layer
    ctx.beginPath()
    ctx.moveTo(0, H * 0.55)
    ctx.bezierCurveTo(W * 0.25, H * 0.52, W * 0.5, H * 0.56, W, H * 0.53)
    ctx.lineTo(W, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    const r2 = Math.round(lerp(78, 50, wetness))
    ctx.fillStyle = `rgb(${r2},${Math.round(lerp(52, 35, wetness))},${Math.round(lerp(46, 28, wetness))})`
    ctx.fill()

    // Subsoil
    ctx.fillStyle = `rgba(${Math.round(lerp(62, 30, wetness))},${Math.round(lerp(39, 20, wetness))},${Math.round(lerp(35, 18, wetness))},1)`
    ctx.fillRect(0, H * 0.72, W, H * 0.18)

    // Bedrock
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, H * 0.9, W, H * 0.1)

    // Water table
    const wtY = lerp(H * 0.88, H * 0.62, wetness)
    ctx.beginPath()
    ctx.moveTo(0, wtY)
    for (let x = 0; x <= W; x += 20) {
      ctx.lineTo(x, wtY + Math.sin(x * 0.05 + Date.now() * 0.002) * 2)
    }
    ctx.lineTo(W, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fillStyle = `rgba(0,191,165,${0.15 + wetness * 0.25})`
    ctx.fill()

    // Rain drops (only when running or has rainfall)
    if (isRunning || (results?.scs_cn?.P > 0)) {
      rainDrops.current.forEach(drop => {
        ctx.beginPath()
        ctx.moveTo(drop.x, drop.y)
        ctx.lineTo(drop.x - 2, drop.y + 8)
        ctx.strokeStyle = 'rgba(77,208,225,0.7)'
        ctx.lineWidth = 1.5
        ctx.stroke()
        drop.y += drop.speed
        if (drop.y > H * 0.45) {
          drop.y = -10
          drop.x = Math.random() * W
        }
      })
    }

    // Overlay text
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(8, 8, 200, 60)
    ctx.fillStyle = '#00BFA5'
    ctx.font = '12px IBM Plex Mono, monospace'
    ctx.fillText(`Timestep: ${stepIdx + 1} / ${Math.max(totalSteps, 1)}`, 16, 26)
    ctx.fillText(`Soil Moisture: ${moisture.toFixed(1)}%`, 16, 44)
    if (entry.runoff_mm !== undefined) {
      ctx.fillText(`Runoff: ${entry.runoff_mm.toFixed(2)} mm`, 16, 62)
    }
  }, [wbSeries, totalSteps, isRunning, results])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const animate = () => {
      draw(ctx, step)
      rafRef.current = requestAnimationFrame(animate)
    }
    rafRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafRef.current)
  }, [draw, step])

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="w-full rounded-xl"
        style={{ border: '1px solid rgba(0,191,165,0.2)', display: 'block' }}
        aria-label="Watershed cross-section visualization"
      />
      {totalSteps > 1 && (
        <div className="mt-2 px-1">
          <label htmlFor="timeline" className="text-xs" style={{ color: '#90A4AE' }}>
            Timeline scrubber
          </label>
          <input
            id="timeline"
            type="range"
            min={0}
            max={totalSteps - 1}
            value={step}
            onChange={e => setStep(Number(e.target.value))}
            className="w-full mt-1"
            style={{ accentColor: '#00BFA5' }}
            aria-label="Simulation timeline"
          />
        </div>
      )}
    </div>
  )
}
