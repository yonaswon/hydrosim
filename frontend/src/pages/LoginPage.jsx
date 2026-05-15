import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuth } from '../hooks/useAuth'
import { authApi } from '../api/auth'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [isRegister, setIsRegister] = useState(false)
  const [serverError, setServerError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm()

  const onSubmit = async (data) => {
    setServerError('')
    try {
      if (isRegister) {
        await authApi.register({ username: data.username, email: data.email, password: data.password, password_confirm: data.password })
        await login({ username: data.username, password: data.password })
      } else {
        await login({ username: data.username, password: data.password })
      }
      navigate('/')
    } catch (err) {
      const msg = err?.response?.data?.detail || err?.response?.data?.non_field_errors?.[0] || 'Invalid credentials'
      setServerError(msg)
    }
  }

  return (
    <div className="min-h-screen flex" style={{ background: '#0a1628' }}>
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-center items-center w-1/2 px-12" style={{ background: 'rgba(17,34,64,0.8)' }}>
        <h1 className="font-display text-6xl font-bold text-white mb-4">HydroSim</h1>
        <p className="text-lg mb-10" style={{ color: '#00BFA5' }}>Simulate. Analyze. Predict.</p>
        {/* Animated watershed SVG */}
        <svg viewBox="0 0 400 200" className="w-full max-w-md" aria-hidden="true">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0a1628" />
              <stop offset="100%" stopColor="#112240" />
            </linearGradient>
          </defs>
          <rect width="400" height="200" fill="url(#sky)" />
          {/* Terrain */}
          <path d="M0,120 Q50,60 100,90 Q150,120 200,80 Q250,40 300,70 Q350,100 400,90 L400,200 L0,200 Z" fill="#3d2b1f" />
          {/* Topsoil */}
          <path d="M0,140 Q100,130 200,135 Q300,140 400,130 L400,200 L0,200 Z" fill="#5d4037" />
          {/* Subsoil */}
          <path d="M0,165 L400,165 L400,200 L0,200 Z" fill="#4e342e" />
          {/* Water table */}
          <path d="M0,175 Q100,170 200,173 Q300,176 400,172 L400,200 L0,200 Z" fill="rgba(0,191,165,0.3)" />
          {/* Rain drops */}
          {[30,80,130,180,230,280,330,380].map((x, i) => (
            <line key={i} x1={x} y1={10 + (i * 7) % 30} x2={x - 3} y2={25 + (i * 7) % 30}
              stroke="#4DD0E1" strokeWidth="1.5" opacity="0.7">
              <animateTransform attributeName="transform" type="translate" from="0 0" to="0 180"
                dur={`${1.2 + i * 0.15}s`} repeatCount="indefinite" />
            </line>
          ))}
          {/* Flow arrow */}
          <path d="M160,100 Q200,115 240,100" stroke="#00BFA5" strokeWidth="2" fill="none" markerEnd="url(#arrow)" />
          <defs>
            <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#00BFA5" />
            </marker>
          </defs>
        </svg>
        <div className="mt-8 grid grid-cols-2 gap-4 text-sm w-full max-w-md">
          {['SCS Curve Number', 'Green-Ampt', "Manning's Flow", 'Water Balance'].map(m => (
            <div key={m} className="rounded-lg p-3 text-center" style={{ background: 'rgba(0,191,165,0.1)', border: '1px solid rgba(0,191,165,0.2)', color: '#E0F2F1' }}>
              {m}
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="flex flex-col justify-center items-center w-full lg:w-1/2 px-8">
        <div className="w-full max-w-sm">
          <h2 className="font-display text-3xl font-bold text-white mb-2">
            {isRegister ? 'Create Account' : 'Welcome back'}
          </h2>
          <p className="text-sm mb-8" style={{ color: '#90A4AE' }}>
            {isRegister ? 'Start simulating hydrology today' : 'Sign in to your HydroSim account'}
          </p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="mb-4">
              <label htmlFor="username" className="block text-sm mb-1" style={{ color: '#B0BEC5' }}>Username</label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                className="w-full rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2"
                style={{ background: 'rgba(17,34,64,0.9)', border: '1px solid rgba(0,191,165,0.3)', focusRingColor: '#00BFA5' }}
                {...register('username', { required: 'Username is required' })}
              />
              {errors.username && <p className="text-xs mt-1" style={{ color: '#FF7043' }}>{errors.username.message}</p>}
            </div>

            {isRegister && (
              <div className="mb-4">
                <label htmlFor="email" className="block text-sm mb-1" style={{ color: '#B0BEC5' }}>Email</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  className="w-full rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none"
                  style={{ background: 'rgba(17,34,64,0.9)', border: '1px solid rgba(0,191,165,0.3)' }}
                  {...register('email', { required: 'Email is required' })}
                />
                {errors.email && <p className="text-xs mt-1" style={{ color: '#FF7043' }}>{errors.email.message}</p>}
              </div>
            )}

            <div className="mb-6">
              <label htmlFor="password" className="block text-sm mb-1" style={{ color: '#B0BEC5' }}>Password</label>
              <input
                id="password"
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                className="w-full rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none"
                style={{ background: 'rgba(17,34,64,0.9)', border: '1px solid rgba(0,191,165,0.3)' }}
                {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Min 8 characters' } })}
              />
              {errors.password && <p className="text-xs mt-1" style={{ color: '#FF7043' }}>{errors.password.message}</p>}
            </div>

            {serverError && (
              <div className="mb-4 rounded-lg px-4 py-2 text-sm" style={{ background: 'rgba(255,112,67,0.15)', color: '#FF7043', border: '1px solid rgba(255,112,67,0.3)' }}>
                {serverError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-lg font-semibold text-white transition-all"
              style={{ background: isSubmitting ? '#00897B' : '#00BFA5', cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  {isRegister ? 'Creating account…' : 'Signing in…'}
                </span>
              ) : (isRegister ? 'Create Account' : 'Sign In')}
            </button>
          </form>

          <p className="mt-6 text-center text-sm" style={{ color: '#90A4AE' }}>
            {isRegister ? 'Already have an account? ' : 'New user? '}
            <button
              onClick={() => { setIsRegister(!isRegister); setServerError('') }}
              className="font-medium underline"
              style={{ color: '#00BFA5' }}
            >
              {isRegister ? 'Sign in' : 'Create account'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
