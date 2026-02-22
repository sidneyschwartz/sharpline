import { useState, useEffect, useCallback } from 'react'

/**
 * SharpLine — Hardened Client-Side Session Management
 *
 * Security model (and its inherent limitations):
 *
 *   This is a CLIENT-SIDE auth gate. It raises the bar against casual access
 *   but cannot prevent a determined attacker who reads the JS bundle.
 *   True security requires a server-side auth backend (see SECURITY.md notes).
 *
 * What we DO protect against:
 *   - Plaintext password exposure: only the SHA-256 hash ships in the bundle
 *   - Naive session forgery: sessions are signed with the password hash,
 *     so a raw localStorage.setItem() with a fake expiresAt will fail
 *   - Stale sessions: 24h hard expiry, checked cryptographically
 *   - Session persistence after logout: SW caches + localStorage cleared
 *   - Brute-force spam: client-side rate limiter (5 attempts / 30s lockout)
 *
 * What we CANNOT protect against (without a backend):
 *   - The password hash is visible in the bundle — an attacker who reads
 *     the source can replicate the signing logic to forge a session
 *   - The Odds API key is also in the bundle (Vite VITE_ prefix limitation)
 */

const SESSION_KEY = 'sharpline_session'
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000 // 24 hours
const LOCKOUT_KEY = 'sharpline_lockout'
const MAX_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 30 * 1000 // 30 seconds

// The SHA-256 hash of the password, baked in at build time.
// The plaintext password itself never appears in the bundle.
const PASSWORD_HASH = import.meta.env.VITE_APP_PASSWORD_HASH

// --- Crypto helpers (Web Crypto API — async, constant-time internally) ---

/** SHA-256 hash a string, return hex digest */
async function sha256(message) {
  const data = new TextEncoder().encode(message)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Derive a session signature: SHA-256(passwordHash + "|" + expiresAt).
 * This binds the session to both the correct password and the exact expiry,
 * so an attacker can't just write { expiresAt: Infinity } to localStorage.
 */
async function signSession(expiresAt) {
  return sha256(PASSWORD_HASH + '|' + expiresAt)
}

/** Validate a stored session: check expiry + re-derive and compare signature */
async function validateSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return false
    const { expiresAt, signature } = JSON.parse(raw)
    if (typeof expiresAt !== 'number' || Date.now() >= expiresAt) return false
    if (typeof signature !== 'string' || signature.length !== 64) return false
    const expected = await signSession(expiresAt)
    return signature === expected
  } catch {
    return false
  }
}

// --- Rate limiting (persisted across page reloads) ---

function getLockoutState() {
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY)
    if (!raw) return { attempts: 0, lockedUntil: 0 }
    return JSON.parse(raw)
  } catch {
    return { attempts: 0, lockedUntil: 0 }
  }
}

function recordFailedAttempt() {
  const state = getLockoutState()
  state.attempts += 1
  if (state.attempts >= MAX_ATTEMPTS) {
    state.lockedUntil = Date.now() + LOCKOUT_DURATION_MS
    state.attempts = 0
  }
  localStorage.setItem(LOCKOUT_KEY, JSON.stringify(state))
}

function clearLockout() {
  localStorage.removeItem(LOCKOUT_KEY)
}

function isLockedOut() {
  const { lockedUntil } = getLockoutState()
  return Date.now() < lockedUntil
}

function getLockoutRemaining() {
  const { lockedUntil } = getLockoutState()
  return Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000))
}

// --- Hook ---

/**
 * Returns { authenticated, checking, login, logout, lockoutSeconds }
 *
 *   checking      — true while the async session validation is in flight
 *   authenticated — true once a valid signed session is confirmed
 *   login(pw)     — async, returns true/false
 *   logout()      — clears session, SW caches, and resets state
 *   lockoutSeconds — seconds remaining in a rate-limit lockout (0 = not locked)
 */
export function useAuth() {
  const [authenticated, setAuthenticated] = useState(false)
  const [checking, setChecking] = useState(true)
  const [lockoutSeconds, setLockoutSeconds] = useState(getLockoutRemaining)

  // On mount: validate the stored session asynchronously
  useEffect(() => {
    validateSession().then(valid => {
      setAuthenticated(valid)
      setChecking(false)
    })
  }, [])

  // Tick down the lockout counter every second while active
  useEffect(() => {
    if (lockoutSeconds <= 0) return
    const timer = setInterval(() => {
      const remaining = getLockoutRemaining()
      setLockoutSeconds(remaining)
    }, 1000)
    return () => clearInterval(timer)
  }, [lockoutSeconds])

  const login = useCallback(async (password) => {
    // Enforce rate limit
    if (isLockedOut()) {
      setLockoutSeconds(getLockoutRemaining())
      return false
    }

    // Hash the user's input and compare to the stored hash
    const inputHash = await sha256(password)
    if (inputHash !== PASSWORD_HASH) {
      recordFailedAttempt()
      if (isLockedOut()) setLockoutSeconds(getLockoutRemaining())
      return false
    }

    // Success — create a signed session
    clearLockout()
    const expiresAt = Date.now() + SESSION_DURATION_MS
    const signature = await signSession(expiresAt)
    localStorage.setItem(SESSION_KEY, JSON.stringify({ expiresAt, signature }))
    setAuthenticated(true)
    return true
  }, [])

  const logout = useCallback(() => {
    // Clear session
    localStorage.removeItem(SESSION_KEY)
    setAuthenticated(false)

    // Clear service worker caches so the bundle (with embedded hash) doesn't linger
    if ('caches' in window) {
      caches.keys().then(keys => keys.forEach(k => caches.delete(k)))
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(regs =>
        regs.forEach(r => r.unregister())
      )
    }
  }, [])

  return { authenticated, checking, login, logout, lockoutSeconds }
}
