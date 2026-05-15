import React, { createContext, useContext, useReducer, useEffect } from 'react'
import { authApi } from '../api/auth'
import client from '../api/client'

const AuthContext = createContext(null)

const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
}

function authReducer(state, action) {
  switch (action.type) {
    case 'LOGIN_SUCCESS':
      return { user: action.payload, isAuthenticated: true, isLoading: false }
    case 'LOGOUT':
      return { user: null, isAuthenticated: false, isLoading: false }
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    default:
      return state
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState)

  // On mount: restore session if access token exists
  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (!token) {
      dispatch({ type: 'SET_LOADING', payload: false })
      return
    }
    // Fetch current user profile to validate token
    client
      .get('/auth/me/')
      .then((res) => {
        dispatch({ type: 'LOGIN_SUCCESS', payload: res.data })
      })
      .catch(() => {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        dispatch({ type: 'SET_LOADING', payload: false })
      })
  }, [])

  const login = async (credentials) => {
    const data = await authApi.login(credentials)
    // Fetch user profile after login
    const profileRes = await client.get('/auth/me/')
    dispatch({ type: 'LOGIN_SUCCESS', payload: profileRes.data })
    return data
  }

  const logout = () => {
    authApi.logout()
    dispatch({ type: 'LOGOUT' })
  }

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
