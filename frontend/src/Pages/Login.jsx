import { useEffect, useState } from 'react'
import api from '../services/api'
import {
  ShieldCheck,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  MapPin,
  BellRing,
  Users
} from 'lucide-react'

const GOOGLE_GSI_SRC = 'https://accounts.google.com/gsi/client'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    phoneNumber: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [googleReady, setGoogleReady] = useState(
    Boolean(window.google?.accounts?.oauth2)
  )
  const [error, setError] = useState('')

  useEffect(() => {
    if (window.google?.accounts?.oauth2) {
      setGoogleReady(true)
      return
    }

    const existingScript = document.querySelector(
      `script[src="${GOOGLE_GSI_SRC}"]`
    )
    if (existingScript) {
      existingScript.addEventListener('load', () => setGoogleReady(true))
      return
    }

    const script = document.createElement('script')
    script.src = GOOGLE_GSI_SRC
    script.async = true
    script.defer = true
    script.onload = () => setGoogleReady(true)
    script.onerror = () => setGoogleReady(false)
    document.head.appendChild(script)
  }, [])

  const completeAuthSession = (data, fallbackPhone = '') => {
    localStorage.setItem('safeherAccessToken', data.token)
    localStorage.setItem('safeherUserId', data.userId)
    localStorage.setItem('safeherUserName', data.name || '')
    localStorage.setItem('safeherEmail', data.email || '')
    localStorage.setItem(
      'safeherPhoneNumber',
      (data.phoneNumber || fallbackPhone).trim()
    )

    sessionStorage.removeItem('safeherAccessToken')
    sessionStorage.removeItem('safeherRefreshToken')
    sessionStorage.removeItem('safeherUserId')
    sessionStorage.removeItem('safeherUserName')
    sessionStorage.removeItem('safeherPhoneNumber')
    sessionStorage.removeItem('safeherEmail')

    window.location.href = '/dashboard'
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'phoneNumber' ? value.replace(/\D/g, '') : value
    }))
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')

    if (!/^[6-9][0-9]{9}$/.test(formData.phoneNumber)) {
      setError('Enter a valid 10-digit mobile number.')
      return
    }

    if (!formData.password) {
      setError('Please enter your password.')
      return
    }

    try {
      setLoading(true)
      const response = await api.post('/users/login', formData)
      completeAuthSession(response.data, formData.phoneNumber)
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Login failed. Please check your phone number and password.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = () => {
    setError('')
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

    if (!clientId) {
      setError(
        'Google Sign-In is not configured yet. Add VITE_GOOGLE_CLIENT_ID to your .env file.'
      )
      return
    }

    if (!googleReady || !window.google?.accounts?.oauth2) {
      setError(
        'Google Sign-In is still loading or blocked. Please check your connection and try again.'
      )
      return
    }

    setGoogleLoading(true)

    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      callback: async (tokenResponse) => {
        if (tokenResponse?.error || !tokenResponse?.access_token) {
          setGoogleLoading(false)
          setError('Google sign-in failed. Please try again.')
          return
        }

        try {
          const response = await api.post('/users/google-login', {
            accessToken: tokenResponse.access_token
          })
          completeAuthSession(response.data)
        } catch (err) {
          setError(
            err.response?.data?.message ||
              'Unable to sign in with Google. Please try again.'
          )
        } finally {
          setGoogleLoading(false)
        }
      },
      error_callback: () => {
        setGoogleLoading(false)
        setError('Google sign-in was cancelled.')
      }
    })

    tokenClient.requestAccessToken({ prompt: 'select_account' })
  }

  const isBusy = loading || googleLoading

  return (
    <div className="login-page">
      <nav className="navbar login-navbar">
        <a href="/" className="logo login-nav-logo">
          <span>♡</span> SafeHer
        </a>

        <div className="nav-buttons">
          <button
            type="button"
            className="login-btn"
            onClick={() => (window.location.href = '/')}
          >
            Home
          </button>
          <button
            type="button"
            className="signup-btn"
            onClick={() => (window.location.href = '/register')}
          >
            Sign Up
          </button>
        </div>
      </nav>

      <main className="login-container">
        <div className="login-circle circle-one" />
        <div className="login-circle circle-two" />

        <div className="login-card-shell">
          <aside className="login-brand-panel">
            <div className="login-brand-badge">
              <ShieldCheck size={28} />
            </div>
            <span className="login-eyebrow">PERSONAL SAFETY COMPANION</span>
            <h2>Stay connected, protected, and confident everywhere.</h2>
            <p>
              Sign in to access your emergency toolkit, trusted circle, and
              real-time journey protection.
            </p>

            <ul className="login-highlights">
              <li>
                <BellRing size={16} />
                <span>One-tap SOS alerts to trusted contacts</span>
              </li>
              <li>
                <MapPin size={16} />
                <span>Live Safe Journey sharing &amp; risk map</span>
              </li>
              <li>
                <Users size={16} />
                <span>24/7 AI safety assistant &amp; incident log</span>
              </li>
            </ul>
          </aside>

          <section className="login-box">
            <div className="login-mobile-logo">
              <ShieldCheck size={28} />
            </div>

            <h1>Welcome Back</h1>
            <p className="login-subtitle">Login to your SafeHer account</p>

            <form onSubmit={handleLogin}>
              <label htmlFor="phoneNumber">Phone Number</label>
              <div className="login-input-box">
                <Phone size={17} />
                <input
                  id="phoneNumber"
                  type="tel"
                  name="phoneNumber"
                  placeholder="Enter 10-digit mobile number"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  maxLength={10}
                  autoComplete="tel"
                  disabled={isBusy}
                  required
                />
              </div>

              <label htmlFor="password">Password</label>
              <div className="login-input-box">
                <Lock size={17} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  disabled={isBusy}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              <div className="forgot-password">
                <a href="/forgot-password">Forgot Password?</a>
              </div>

              {error && (
                <div className="form-error" role="alert">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="login-submit-btn"
                disabled={isBusy}
              >
                {loading ? 'Logging in...' : 'Login to Account'}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>

            <div className="login-divider">
              <span>or</span>
            </div>

            <button
              type="button"
              className="google-login-btn"
              onClick={handleGoogleLogin}
              disabled={isBusy}
            >
              <GoogleIcon />
              <span>
                {googleLoading
                  ? 'Connecting to Google...'
                  : 'Continue with Google'}
              </span>
            </button>

            <p className="register-text">
              Don&apos;t have an account? <a href="/register">Sign Up</a>
            </p>

            <div className="login-security">
              <ShieldCheck size={15} />
              <span>Your safety and privacy matter to us.</span>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}

export default Login