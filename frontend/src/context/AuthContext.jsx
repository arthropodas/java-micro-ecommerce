import { createContext, useContext, useState, useCallback } from 'react'

const AuthContext = createContext(null)

const TOKEN_KEY = 'ecom_token'
const USER_KEY = 'ecom_user'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const t = localStorage.getItem(TOKEN_KEY)
      const u = localStorage.getItem(USER_KEY)
      if (t && u) return { token: t, ...JSON.parse(u) }
    } catch (_) {}
    return null
  })

  const login = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    const u = { email: data.email, userId: data.userId }
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setUser({ token: data.token, ...u })
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
