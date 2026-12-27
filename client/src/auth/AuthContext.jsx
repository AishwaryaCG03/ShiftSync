import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  changePassword as changePasswordRequest,
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  refreshCsrfToken,
} from '../api/authApi'
import {
  clearCsrfToken,
  getApiError,
  registerUnauthorizedHandler,
} from '../api/httpClient'

const AuthContext = createContext(null)

function isUnauthenticated(error) {
  return error.response?.status === 401
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isRestoring, setIsRestoring] = useState(true)
  const [sessionError, setSessionError] = useState(null)

  const restoreSession = useCallback(async () => {
    setIsRestoring(true)
    setSessionError(null)

    try {
      await refreshCsrfToken()
      const response = await getCurrentUser()
      setUser(response.user)
      return response.user
    } catch (error) {
      setUser(null)

      if (!isUnauthenticated(error)) {
        setSessionError(getApiError(error, 'Unable to restore your session.'))
      }

      return null
    } finally {
      setIsRestoring(false)
    }
  }, [])

  useEffect(() => {
    const unregister = registerUnauthorizedHandler(() => {
      clearCsrfToken()
      setUser(null)
      setIsRestoring(false)
    })

    restoreSession()

    return unregister
  }, [restoreSession])

  const login = useCallback(async (credentials) => {
    const response = await loginRequest(credentials)
    setSessionError(null)
    setUser(response.user)
    return response.user
  }, [])

  const logout = useCallback(async () => {
    await logoutRequest()
    clearCsrfToken()
    setUser(null)
  }, [])

  const changePassword = useCallback(async (credentials) => {
    const response = await changePasswordRequest(credentials)
    setUser(response.user)
    return response.user
  }, [])

  const refreshSecurityToken = useCallback(async () => refreshCsrfToken(), [])

  const value = useMemo(
    () => ({
      changePassword,
      isAuthenticated: Boolean(user),
      isRestoring,
      login,
      logout,
      refreshSecurityToken,
      restoreSession,
      sessionError,
      user,
    }),
    [changePassword, isRestoring, login, logout, refreshSecurityToken, restoreSession, sessionError, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }

  return context
}
