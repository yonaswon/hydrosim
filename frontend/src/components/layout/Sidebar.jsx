import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, FlaskConical, FolderOpen,
  BookMarked, BarChart3, ChevronLeft, ChevronRight, Menu, X
} from 'lucide-react'

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/simulate', icon: FlaskConical, label: 'New Simulation' },
  { to: '/sessions', icon: FolderOpen, label: 'My Sessions' },
  { to: '/presets', icon: BookMarked, label: 'Presets' },
]

const activeStyle = { color: '#00BFA5', background: 'rgba(0,191,165,0.1)' }
const inactiveStyle = { color: '#90A4AE' }

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      {/* Mobile hamburger */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg"
        style={{ background: 'rgba(17,34,64,0.9)', color: '#00BFA5' }}
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black bg-opacity-60"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full z-40 flex flex-col transition-all duration-200
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
          ${collapsed ? 'lg:w-16' : 'lg:w-56'}
        `}
        style={{ background: 'rgba(17,34,64,0.97)', borderRight: '1px solid rgba(0,191,165,0.15)' }}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-4 py-5 border-b" style={{ borderColor: 'rgba(0,191,165,0.15)' }}>
          {!collapsed && (
            <span className="font-display text-xl font-bold" style={{ color: '#00BFA5' }}>HydroSim</span>
          )}
          <button
            className="hidden lg:flex items-center justify-center rounded p-1 ml-auto"
            style={{ color: '#90A4AE' }}
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
          <button
            className="lg:hidden ml-auto"
            style={{ color: '#90A4AE' }}
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex-1 py-4 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-4 py-3 mx-2 rounded-lg mb-1 transition-colors text-sm font-medium"
              style={({ isActive }) => isActive ? activeStyle : inactiveStyle}
              title={collapsed ? label : undefined}
            >
              <Icon size={18} className="shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}
