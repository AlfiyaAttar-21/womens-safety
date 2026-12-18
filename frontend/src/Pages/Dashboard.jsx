import { useState, useEffect, useRef } from 'react'
import api from '../services/api'
import AppShell from '../components/AppShell'

import {
  Users,
  MapPin,
  Navigation,
  FileText,
  Bot,
  UserRound,
  Bell,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  X,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react'

function Dashboard() {
  const [pin, setPin] = useState('')
  const [resolvePin, setResolvePin] = useState('')

  const [showPinInput, setShowPinInput] = useState(false)
  const [pinVerified, setPinVerified] = useState(false)
  const [activeAlert, setActiveAlert] = useState(null)

  const [pinLoading, setPinLoading] = useState(false)
  const [sosLoading, setSosLoading] = useState(false)
  const [resolveLoading, setResolveLoading] = useState(false)

  const [countdown, setCountdown] = useState(null)

  const [sosMessage, setSosMessage] = useState('')
  const [sosError, setSosError] = useState(false)

  const countdownRef = useRef(null)

  const services = [
    {
      title: 'Trusted Contacts',
      description: 'Manage your emergency contacts.',
      icon: Users,
      link: '/trusted-contacts'
    },
    {
      title: 'Safe Journey',
      description: 'Share your journey with trusted people.',
      icon: Navigation,
      link: '/safe-journey'
    },
    {
      title: 'Incident Reporting',
      description: 'Report safety-related incidents.',
      icon: FileText,
      link: '/incident-reporting'
    },
    {
      title: 'Safety Risk Map',
      description: 'Explore safety information about locations.',
      icon: MapPin,
      link: '/risk-map'
    },
    {
      title: 'AI Safety Assistant',
      description: 'Get helpful safety guidance.',
      icon: Bot,
      link: '/ai-assistant'
    },
    {
      title: 'My Profile',
      description: 'Manage your personal information.',
      icon: UserRound,
      link: '/my-profile'
    }
  ]

  const openPage = (link) => {
    window.location.href = link
  }

  const getErrorMessage = (error, fallback) => {
    const data = error.response?.data

    if (typeof data === 'string') return data
    if (data?.message) return data.message

    return fallback
  }

  useEffect(() => {
    const checkActiveAlert = async () => {
      try {
        const response = await api.get('/sos/active')

        if (response.status === 200 && response.data) {
          setActiveAlert(response.data)
        }
      } catch (error) {
        if (error.response?.status !== 204) {
          console.error('Active SOS Error:', error)
        }
      }
    }

    checkActiveAlert()

    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current)
      }
    }
  }, [])

  const handleVerifyPin = async (e) => {
    e.preventDefault()

    if (!pin.trim()) {
      setSosError(true)
      setSosMessage('Please enter your PIN.')
      return
    }

    setPinLoading(true)
    setSosMessage('')
    setSosError(false)

    try {
      await api.post('/sos/verify-pin', {
        pin: pin.trim()
      })

      setPinVerified(true)
      setShowPinInput(false)
      setPin('')

      setSosMessage('PIN verified successfully.')
      setSosError(false)

    } catch (error) {
      console.error('PIN Verification Error:', error)

      setSosError(true)
      setSosMessage(
        getErrorMessage(error, 'Incorrect PIN. Please try again.')
      )
    } finally {
      setPinLoading(false)
    }
  }

  const getCurrentLocation = () => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({})
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          })
        },
        () => resolve({}),
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      )
    })
  }

  const triggerSOS = async () => {
    setSosLoading(true)
    setSosMessage('Triggering your emergency alert...')
    setSosError(false)

    try {
      const location = await getCurrentLocation()

      const response = await api.post('/sos/trigger', location)

      setActiveAlert(response.data)
      setPinVerified(false)
      setShowPinInput(false)
      setCountdown(null)

      setSosMessage('SOS alert triggered successfully.')

    } catch (error) {
      console.error('SOS Error:', error)

      setSosError(true)
      setSosMessage(
        getErrorMessage(error, 'Unable to trigger SOS alert. Please try again.')
      )
    } finally {
      setSosLoading(false)
    }
  }

  const handleSOS = () => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current)
    }

    setSosMessage('')
    setSosError(false)
    setCountdown(5)

    let seconds = 5

    countdownRef.current = setInterval(() => {
      seconds -= 1
      setCountdown(seconds)

      if (seconds <= 0) {
        clearInterval(countdownRef.current)
        countdownRef.current = null

        setCountdown(null)
        triggerSOS()
      }
    }, 1000)
  }

  const cancelSOS = () => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current)
      countdownRef.current = null
    }

    setCountdown(null)
    setSosMessage('SOS countdown cancelled. No alert was triggered.')
    setSosError(false)
  }

  const handleResolveSOS = async (e) => {
    e.preventDefault()

    if (!resolvePin.trim()) {
      setSosError(true)
      setSosMessage('Please enter your Normal PIN.')
      return
    }

    if (!activeAlert?.id) {
      setSosError(true)
      setSosMessage('Active SOS alert ID is not available.')
      return
    }

    setResolveLoading(true)
    setSosMessage('')
    setSosError(false)

    try {
      await api.post(`/sos/${activeAlert.id}/resolve`, {
        pin: resolvePin.trim()
      })

      setActiveAlert(null)
      setResolvePin('')

      setSosMessage('SOS alert resolved successfully.')
      setSosError(false)

    } catch (error) {
      console.error('Resolve SOS Error:', error)

      setSosError(true)
      setSosMessage(
        getErrorMessage(error, 'Unable to resolve SOS alert. Please try again.')
      )
    } finally {
      setResolveLoading(false)
    }
  }

  const userName = localStorage.getItem('safeherUserName') || 'SafeHer User'

  return (
    <AppShell active="dashboard" wide>

      {/* HEADER */}
      <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4">

        <div>
          <h2 className="text-xl font-bold text-[#2c2a1e] leading-tight">
            Dashboard
          </h2>

          <p className="text-[#6b6550] text-xs mt-0.5">
            Welcome back! Stay safe and confident.
          </p>
        </div>

        <div className="flex items-center gap-2.5">

          <button className="relative p-2.5 bg-white rounded-xl shadow-sm border border-[#e7dec4] text-[#6b6550]">
            <Bell size={18} />
            <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-500 rounded-full"></span>
          </button>

          <button
            onClick={() => openPage('/my-profile')}
            className="flex items-center gap-2.5 bg-white py-1.5 px-2.5 pr-3.5 rounded-xl shadow-sm border border-[#e7dec4] hover:border-[#8d9d4f] transition"
          >
            <div className="w-8 h-8 bg-[#e7dbbf] text-[#6b7a3a] rounded-full flex items-center justify-center">
              <UserRound size={17} />
            </div>

            <div className="text-left">
              <p className="text-xs font-semibold text-[#2c2a1e] leading-tight">
                {userName}
              </p>
              <p className="text-[11px] text-[#6b6550]">
                My Account
              </p>
            </div>
          </button>

        </div>
      </header>

      {/* WELCOME + EMERGENCY ASSISTANCE ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">

        {/* WELCOME SECTION */}
        <section className="lg:col-span-7 bg-gradient-to-r from-[#6b7a3a] to-[#8d9d4f] rounded-2xl p-5 text-white relative overflow-hidden flex flex-col justify-center">

          <div className="relative z-10">
            <p className="text-[#f0ead6] text-[11px] font-semibold tracking-wider mb-1">
              YOUR SAFETY MATTERS
            </p>

            <h1 className="text-2xl font-bold mb-1.5 leading-snug">
              Welcome to SafeHer!
            </h1>

            <p className="text-[#f5f0e0] text-sm max-w-md leading-relaxed">
              Your personal safety companion is here to help you
              stay protected, connected and confident.
            </p>
          </div>

          <ShieldCheck
            size={105}
            className="absolute right-5 top-1/2 -translate-y-1/2 text-white opacity-10 pointer-events-none"
          />
        </section>

        {/* EMERGENCY ASSISTANCE */}
        <section className="lg:col-span-5 bg-[#e7dbbf] rounded-2xl p-5 shadow-sm border border-[#d9cfb0] flex flex-col justify-center">

          <div className="flex items-center gap-2.5 mb-3">
            <div className="p-2 bg-red-100 text-red-600 rounded-lg">
              <AlertTriangle size={19} />
            </div>

            <div>
              <h2 className="text-base font-bold text-[#2c2a1e] leading-tight">
                Emergency Assistance
              </h2>

              <p className="text-xs text-[#6b6550]">
                Press SOS only during an emergency.
              </p>
            </div>
          </div>

          {activeAlert ? (

            <div className="bg-red-50 border border-red-200 rounded-xl p-3.5">

              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="text-red-600 shrink-0" size={19} />

                <div>
                  <h3 className="font-bold text-red-700 text-sm">
                    SOS Alert Active
                  </h3>

                  <p className="text-xs text-red-600">
                    Trusted contacts may have been notified.
                  </p>
                </div>
              </div>

              <form onSubmit={handleResolveSOS}>

                <label className="block text-xs font-semibold text-[#2c2a1e] mb-1.5">
                  Enter Normal PIN to resolve SOS
                </label>

                <div className="flex flex-col sm:flex-row gap-2">

                  <input
                    type="password"
                    value={resolvePin}
                    onChange={(e) => setResolvePin(e.target.value)}
                    placeholder="Enter Normal PIN"
                    maxLength={6}
                    autoComplete="off"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#d9cfb0] bg-white outline-none focus:ring-2 focus:ring-[#8d9d4f]"
                  />

                  <button
                    type="submit"
                    disabled={resolveLoading}
                    className="bg-[#6b7a3a] hover:bg-[#52612b] disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
                  >
                    {resolveLoading ? 'Resolving...' : 'Resolve SOS'}
                  </button>

                </div>

              </form>

            </div>

          ) : (

            <>

              {!showPinInput && !pinVerified && countdown === null && (

                <div>
                  <button
                    onClick={() => {
                      setShowPinInput(true)
                      setSosMessage('')
                      setSosError(false)
                    }}
                    className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white text-sm font-bold px-6 py-2.5 rounded-xl transition flex items-center justify-center gap-2"
                  >
                    <ShieldAlert size={19} />
                    SOS Emergency
                  </button>
                </div>

              )}

              {showPinInput && !pinVerified && countdown === null && (

                <form onSubmit={handleVerifyPin}>

                  <label className="block text-xs font-semibold text-[#2c2a1e] mb-1.5">
                    Enter Normal PIN or Duress PIN
                  </label>

                  <div className="flex flex-col sm:flex-row gap-2">

                    <input
                      type="password"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Enter PIN"
                      maxLength={6}
                      autoComplete="off"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#d9cfb0] bg-white outline-none focus:ring-2 focus:ring-[#8d9d4f]"
                    />

                    <button
                      type="submit"
                      disabled={pinLoading}
                      className="bg-[#6b7a3a] hover:bg-[#52612b] disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition"
                    >
                      {pinLoading ? 'Verifying...' : 'Continue'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowPinInput(false)
                        setPin('')
                        setSosMessage('')
                        setSosError(false)
                      }}
                      className="bg-white border border-[#d9cfb0] text-[#6b6550] text-xs font-semibold px-3 py-2 rounded-lg"
                    >
                      Cancel
                    </button>

                  </div>

                </form>

              )}

              {pinVerified && countdown === null && (

                <div>

                  <div className="flex items-center gap-1.5 text-green-800 mb-2.5">
                    <CheckCircle2 size={16} />

                    <span className="text-xs font-semibold">
                      PIN verified successfully.
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSOS}
                      disabled={sosLoading}
                      className="bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition"
                    >
                      SOS Emergency
                    </button>

                    <button
                      onClick={() => {
                        setPinVerified(false)
                        setShowPinInput(false)
                        setPin('')
                        setSosMessage('')
                      }}
                      className="bg-white border border-[#d9cfb0] hover:bg-[#f5f0e0] text-[#6b6550] text-xs font-semibold px-4 py-2.5 rounded-lg transition"
                    >
                      Cancel
                    </button>
                  </div>

                </div>

              )}

              {countdown !== null && (

                <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center justify-between gap-3">

                  <div className="flex items-center gap-2.5">
                    <div className="text-3xl font-bold text-red-600">
                      {countdown}
                    </div>

                    <div>
                      <h3 className="font-bold text-red-700 text-sm">
                        SOS Starting...
                      </h3>
                      <p className="text-xs text-red-600">
                        Alert triggers shortly.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={cancelSOS}
                    className="bg-white border border-red-300 hover:bg-red-100 text-red-700 text-xs font-bold px-3.5 py-2 rounded-lg transition shrink-0"
                  >
                    <span className="flex items-center gap-1.5">
                      <X size={15} />
                      Cancel
                    </span>
                  </button>

                </div>

              )}

            </>

          )}

          {sosMessage && (
            <p
              role="status"
              className={`text-xs mt-2.5 font-medium ${
                sosError ? 'text-red-700' : 'text-green-800'
              }`}
            >
              {sosMessage}
            </p>
          )}

        </section>

      </div>

      {/* SAFETY SERVICES */}
      <section>

        <div className="flex justify-between items-center mb-3">

          <div>
            <h2 className="text-lg font-bold text-[#2c2a1e] leading-tight">
              Your Safety Services
            </h2>

            <p className="text-xs text-[#6b6550]">
              Choose a service to continue.
            </p>
          </div>

          <span className="text-xs text-[#6b7a3a] font-semibold bg-[#f0ead6] px-2.5 py-1 rounded-full">
            6 Services
          </span>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">

          {services.map((service) => {
            const Icon = service.icon

            return (
              <button
                key={service.title}
                onClick={() => openPage(service.link)}
                className="text-left bg-white border border-[#d9cfb0] rounded-xl p-4 shadow-sm hover:shadow-md hover:border-[#8d9d4f] hover:-translate-y-0.5 transition group"
              >

                <div className="flex justify-between items-center mb-2.5">

                  <div className="w-9 h-9 rounded-lg bg-[#f0ead6] text-[#6b7a3a] flex items-center justify-center">
                    <Icon size={19} />
                  </div>

                  <ArrowUpRight
                    size={17}
                    className="text-[#8d9d4f] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition"
                  />

                </div>

                <h3 className="font-bold text-sm text-[#2c2a1e] mb-1">
                  {service.title}
                </h3>

                <p className="text-xs text-[#6b6550] leading-snug">
                  {service.description}
                </p>

              </button>
            )
          })}

        </div>

      </section>

      {/* FOOTER */}
      <footer className="mt-5 py-3 border-t border-[#e5dec9] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6b6550]">
        <div className="flex items-center gap-1.5 text-[#6b7a3a] font-bold">
          <ShieldCheck size={15} />
          SafeHer
        </div>

        <p>Stay Safe. Stay Strong. Stay Confident.</p>

        <p className="text-[#99917b]">© 2026 SafeHer</p>
      </footer>

    </AppShell>
  )
}

export default Dashboard