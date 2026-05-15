import React, { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import DualSliderInput from '../ui/DualSliderInput'
import WaveProgressBar from '../ui/WaveProgressBar'
import { presetsApi } from '../../api/presets'

const TABS = ['SCS-CN', 'Green-Ampt', "Manning's", 'Water Balance']

const DEFAULT_PARAMS = {
  scs_cn: { CN: 75, P: 100, unit: 'mm' },
  green_ampt: { Ke: 10, psi: 110, delta_theta: 0.3, rainfall_rate: 25, duration: 2, timestep: 10 },
  mannings: { n: 0.035, area: 10, wetted_perimeter: 5, slope: 0.001 },
  water_balance: {
    precipitation: [5, 10, 8, 12, 6, 3],
    initial_moisture: 30, field_capacity: 40,
    wilting_point: 15, ET_rate: 2, deep_percolation_rate: 1,
    timestep: 1440, num_layers: 2,
  },
}

function computeLiveRunoff(cn, p) {
  if (cn <= 0) return 0
  const S = (25400 / cn) - 254
  const Ia = 0.2 * S
  if (p <= Ia) return 0
  return Math.max(0, (p - Ia) ** 2 / (p - Ia + S))
}

export default function ParameterPanel({ onRun, onSaveDraft, isRunning, apiErrors }) {
  const [activeTab, setActiveTab] = useState(0)
  const [presets, setPresets] = useState([])
  const [params, setParams] = useState(DEFAULT_PARAMS)
  const [sessionName, setSessionName] = useState(`Simulation ${new Date().toLocaleString()}`)

  useEffect(() => {
    presetsApi.list().then(data => setPresets(data.results || data)).catch(() => {})
  }, [])

  const liveRunoff = computeLiveRunoff(params.scs_cn.CN, params.scs_cn.P)

  const updateParam = (model, field, value) => {
    setParams(prev => ({ ...prev, [model]: { ...prev[model], [field]: value } }))
  }

  const loadPreset = (presetId) => {
    const preset = presets.find(p => String(p.id) === String(presetId))
    if (preset?.parameters) setParams(prev => ({ ...prev, ...preset.parameters }))
  }

  const handleRun = () => onRun?.({ ...params, session_name: sessionName })
  const handleDraft = () => onSaveDraft?.({ ...params, session_name: sessionName })

  const tabStyle = (i) => ({
    padding: '8px 16px',
    borderRadius: '8px 8px 0 0',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    border: 'none',
    background: activeTab === i ? 'rgba(0,191,165,0.15)' : 'transparent',
    color: activeTab === i ? '#00BFA5' : '#90A4AE',
    borderBottom: activeTab === i ? '2px solid #00BFA5' : '2px solid transparent',
  })

  return (
    <div className="flex flex-col h-full" style={{ color: '#E0F2F1' }}>
      {/* Tabs */}
      <div className="flex border-b" style={{ borderColor: 'rgba(0,191,165,0.15)' }}>
        {TABS.map((t, i) => (
          <button key={t} style={tabStyle(i)} onClick={() => setActiveTab(i)}>{t}</button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {/* SCS-CN Tab */}
        {activeTab === 0 && (
          <div>
            <DualSliderInput label="Curve Number (CN)" name="CN" value={params.scs_cn.CN}
              onChange={v => updateParam('scs_cn', 'CN', v)} min={30} max={100} step={1}
              tooltip="Dimensionless parameter encoding soil type and land use (30=sandy forest, 100=impervious)" />
            <DualSliderInput label="Rainfall Depth" name="P" value={params.scs_cn.P}
              onChange={v => updateParam('scs_cn', 'P', v)} min={0} max={500} step={1} unit="mm"
              tooltip="Total storm rainfall depth in millimeters" />
            <div className="mb-4">
              <label className="block text-sm mb-1" style={{ color: '#B0BEC5' }}>Unit</label>
              <select value={params.scs_cn.unit} onChange={e => updateParam('scs_cn', 'unit', e.target.value)}
                className="rounded-lg px-3 py-2 text-sm w-full"
                style={{ background: 'rgba(17,34,64,0.9)', border: '1px solid rgba(0,191,165,0.3)', color: '#E0F2F1' }}>
                <option value="mm">mm</option>
                <option value="inches">inches</option>
              </select>
            </div>
            <div className="rounded-lg p-3 mt-2" style={{ background: 'rgba(0,191,165,0.08)', border: '1px solid rgba(0,191,165,0.2)' }}>
              <p className="text-xs" style={{ color: '#90A4AE' }}>Live runoff estimate</p>
              <p className="text-2xl font-mono font-bold" style={{ color: '#00BFA5' }}>
                {liveRunoff.toFixed(1)} <span className="text-sm font-normal">{params.scs_cn.unit}</span>
              </p>
            </div>
          </div>
        )}

        {/* Green-Ampt Tab */}
        {activeTab === 1 && (
          <div>
            <DualSliderInput label="Hydraulic Conductivity (Ke)" name="Ke" value={params.green_ampt.Ke}
              onChange={v => updateParam('green_ampt', 'Ke', v)} min={0.1} max={200} step={0.1} unit="mm/hr"
              tooltip="Rate at which water moves through saturated soil" />
            <DualSliderInput label="Wetting Front Suction (ψ)" name="psi" value={params.green_ampt.psi}
              onChange={v => updateParam('green_ampt', 'psi', v)} min={10} max={400} step={1} unit="mm"
              tooltip="Capillary suction at the wetting front" />
            <DualSliderInput label="Moisture Deficit (Δθ)" name="delta_theta" value={params.green_ampt.delta_theta}
              onChange={v => updateParam('green_ampt', 'delta_theta', v)} min={0.01} max={0.5} step={0.01}
              tooltip="Difference between saturated and initial volumetric moisture content" />
            <DualSliderInput label="Rainfall Intensity" name="rainfall_rate" value={params.green_ampt.rainfall_rate}
              onChange={v => updateParam('green_ampt', 'rainfall_rate', v)} min={1} max={200} step={1} unit="mm/hr" />
            <DualSliderInput label="Duration" name="duration" value={params.green_ampt.duration}
              onChange={v => updateParam('green_ampt', 'duration', v)} min={0.5} max={48} step={0.5} unit="hr" />
            <DualSliderInput label="Timestep" name="timestep" value={params.green_ampt.timestep}
              onChange={v => updateParam('green_ampt', 'timestep', v)} min={1} max={60} step={1} unit="min" />
          </div>
        )}

        {/* Manning's Tab */}
        {activeTab === 2 && (
          <div>
            <DualSliderInput label="Manning's n" name="n" value={params.mannings.n}
              onChange={v => updateParam('mannings', 'n', v)} min={0.001} max={0.3} step={0.001}
              tooltip="Roughness coefficient: 0.013=concrete, 0.035=gravel, 0.07=natural stream" />
            <DualSliderInput label="Cross-sectional Area" name="area" value={params.mannings.area}
              onChange={v => updateParam('mannings', 'area', v)} min={0.1} max={500} step={0.1} unit="m²" />
            <DualSliderInput label="Wetted Perimeter" name="wetted_perimeter" value={params.mannings.wetted_perimeter}
              onChange={v => updateParam('mannings', 'wetted_perimeter', v)} min={0.1} max={200} step={0.1} unit="m" />
            <DualSliderInput label="Channel Slope" name="slope" value={params.mannings.slope}
              onChange={v => updateParam('mannings', 'slope', v)} min={0.0001} max={0.1} step={0.0001} unit="m/m"
              tooltip="Bed slope as a dimensionless ratio (not percent)" />
          </div>
        )}

        {/* Water Balance Tab */}
        {activeTab === 3 && (
          <div>
            <DualSliderInput label="Initial Soil Moisture" name="initial_moisture" value={params.water_balance.initial_moisture}
              onChange={v => updateParam('water_balance', 'initial_moisture', v)} min={0} max={100} step={1} unit="%" />
            <DualSliderInput label="Field Capacity" name="field_capacity" value={params.water_balance.field_capacity}
              onChange={v => updateParam('water_balance', 'field_capacity', v)} min={10} max={80} step={1} unit="%" />
            <DualSliderInput label="Wilting Point" name="wilting_point" value={params.water_balance.wilting_point}
              onChange={v => updateParam('water_balance', 'wilting_point', v)} min={0} max={50} step={1} unit="%" />
            <DualSliderInput label="ET Rate" name="ET_rate" value={params.water_balance.ET_rate}
              onChange={v => updateParam('water_balance', 'ET_rate', v)} min={0} max={20} step={0.1} unit="mm/step" />
            <DualSliderInput label="Deep Percolation Rate" name="deep_percolation_rate" value={params.water_balance.deep_percolation_rate}
              onChange={v => updateParam('water_balance', 'deep_percolation_rate', v)} min={0} max={20} step={0.1} unit="mm/step" />
            <DualSliderInput label="Soil Layers" name="num_layers" value={params.water_balance.num_layers}
              onChange={v => updateParam('water_balance', 'num_layers', Math.round(v))} min={1} max={5} step={1} />
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className="p-4 border-t" style={{ borderColor: 'rgba(0,191,165,0.15)' }}>
        {/* Preset loader */}
        {presets.length > 0 && (
          <select
            onChange={e => loadPreset(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-sm mb-3"
            style={{ background: 'rgba(17,34,64,0.9)', border: '1px solid rgba(0,191,165,0.3)', color: '#E0F2F1' }}
            defaultValue=""
            aria-label="Load preset"
          >
            <option value="" disabled>Load a preset…</option>
            {presets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}

        {/* Session name */}
        <input
          type="text"
          value={sessionName}
          onChange={e => setSessionName(e.target.value)}
          placeholder="Session name"
          className="w-full rounded-lg px-3 py-2 text-sm mb-3"
          style={{ background: 'rgba(17,34,64,0.9)', border: '1px solid rgba(0,191,165,0.3)', color: '#E0F2F1' }}
          aria-label="Session name"
        />

        {isRunning && <WaveProgressBar />}

        {apiErrors && (
          <div className="mb-3 rounded-lg px-3 py-2 text-xs" style={{ background: 'rgba(255,112,67,0.1)', color: '#FF7043', border: '1px solid rgba(255,112,67,0.3)' }}>
            {typeof apiErrors === 'string' ? apiErrors : JSON.stringify(apiErrors)}
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={handleRun}
            disabled={isRunning}
            className="flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all"
            style={{ background: isRunning ? '#00897B' : '#00BFA5', color: '#0a1628', cursor: isRunning ? 'not-allowed' : 'pointer' }}
            aria-busy={isRunning}
          >
            {isRunning ? 'Running…' : 'Run Simulation'}
          </button>
          <button
            onClick={handleDraft}
            disabled={isRunning}
            className="px-4 py-2.5 rounded-lg font-semibold text-sm transition-all"
            style={{ background: 'transparent', border: '1px solid rgba(0,191,165,0.4)', color: '#00BFA5' }}
          >
            Save Draft
          </button>
        </div>
      </div>
    </div>
  )
}
