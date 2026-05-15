import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, User, ChevronDown } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header
      className="fixed top-0 right-0 left-0 lg:left-56 z-30 flex items-center justify-between px-6 h-14 transition-all duration-200"
      style={{ background: 'rgba(10,22,40,0.95)', borderBottom: '1px solid rgba(0,191,165,0.15)', backdropFilter: 'blur(8px)' }}
    >
      <div className="font-display text-lg font-semibold text-white lg:hidden">HydroSim</div>
      <div className="flex-1" />

      {/* User dropdown */}
      <div className="relative" ref={ref}>
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors"
          style={{ color: '#E0F2F1', background: open ? 'rgba(0,191,165,0.1)' : 'transparent' }}
          aria-haspopup="true"
          aria-expanded={open}
        >
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
            style={{ background: '#00BFA5', color: '#0a1628' }}>
            {user?.username?.[0]?.toUpperCase() || <User size={14} />}
          </div>
          <span className="hidden sm:block">{user?.username || 'User'}</span>
          <ChevronDown size={14} />
        </button>

        {open && (
          <div
            className="absolute right-0 mt-2 w-44 rounded-xl py-1 shadow-xl"
            style={{ background: 'rgba(17,34,64,0.98)', border: '1px solid rgba(0,191,165,0.2)' }}
            role="menu"
          >
            <div className="px-4 py-2 border-b text-xs" style={{ color: '#90A4AE', borderColor: 'rgba(0,191,165,0.1)' }}>
              {user?.email}
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-4 py-2 text-sm transition-colors hover:bg-white/5"
              style={{ color: '#FF7043' }}
              role="menuitem"
            >
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
