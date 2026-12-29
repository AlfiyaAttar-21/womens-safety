import { useEffect, useState } from 'react'
import { ShieldCheck, ShieldX, Shield } from 'lucide-react'
import api from '../services/api'
import Button from '../components/Button'
import Alert from '../components/Alert'

function Consent() {
  const pathParts = window.location.pathname.split('/').filter(Boolean)
  const token = pathParts[1] || ''

  const [checking, setChecking] = useState(Boolean(token))
  const [loading, setLoading] = useState(false)
  const [requesterName, setRequesterName] = useState('')
  const [consentStatus, setConsentStatus] = useState('PENDING')
  const [linkError, setLinkError] = useState(token ? '' : 'Invalid consent link.')
  const [message, setMessage] = useState('')
  const [alertType, setAlertType] = useState('success')

  useEffect(() => {
    if (!token) return

    let active = true

    async function loadConsentDetails() {
      try {
        setChecking(true)
        const response = await api.get(`/contacts/consent/${token}`)
        if (!active) return

        const status = response.data?.consentStatus || 'PENDING'
        setRequesterName(response.data?.requesterName || '')
        setConsentStatus(status)

        if (status === 'ACCEPTED') {
          setAlertType('success')
          setMessage('You have already accepted this trusted contact request.')
        } else if (status === 'OPTED_OUT') {
          setAlertType('error')
          setMessage('You previously declined this trusted contact request.')
        }
      } catch (error) {
        if (!active) return
        setLinkError(
          error.response?.data?.message ||
          'This consent link is invalid or has expired.'
        )
      } finally {
        if (active) {
          setChecking(false)
        }
      }
    }

    loadConsentDetails()

    return () => {
      active = false
    }
  }, [token])

  async function handleConsent(action) {
    if (!token) {
      setAlertType('error')
      setMessage('Invalid consent link.')
      return
    }

    try {
      setLoading(true)
      setMessage('')

      if (action === 'accept') {
        await api.post(`/contacts/consent/${token}/accept`)
        setAlertType('success')
        setConsentStatus('ACCEPTED')
        setMessage('Thank you! You have accepted the consent request and will receive emergency alerts.')
      } else {
        await api.post(`/contacts/consent/${token}/opt-out`)
        setAlertType('error')
        setConsentStatus('OPTED_OUT')
        setMessage('You have declined the consent request and will not receive alerts.')
      }
    } catch (error) {
      setAlertType('error')
      setMessage(
        error.response?.data?.message ||
        'Unable to process your request. The link may be invalid or expired.'
      )
    } finally {
      setLoading(false)
    }
  }

  const canRespond = !checking && !linkError && consentStatus === 'PENDING'

  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-b from-blush/50 to-cream px-5 py-10 font-sans text-ink antialiased">
      <div className="w-full max-w-md rounded-[2rem] bg-white p-8 text-center shadow-soft">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ink text-cream"><Shield size={28} /></span>
        <h1 className="mt-5 font-display text-2xl font-extrabold">Trusted contact request</h1>
        <p className="mt-3 leading-relaxed text-ink-soft">
          {requesterName
            ? `${requesterName} has added you as a trusted emergency contact on SafeHer.`
            : 'Someone has added you as a trusted emergency contact on SafeHer.'}{' '}
          Do you agree to receive their emergency alerts and safety notifications?
        </p>

        <div className="mt-6 text-left">
          {checking && <Alert type="success">Loading request details…</Alert>}
          {!checking && linkError && <Alert type="error">{linkError}</Alert>}
          {!checking && !linkError && message && <Alert type={alertType}>{message}</Alert>}
        </div>

        {canRespond && (
          <div className="mt-2 flex flex-col gap-3">
            <Button onClick={() => handleConsent('accept')} disabled={loading}>
              <ShieldCheck size={18} /> {loading ? 'Please wait…' : 'Accept'}
            </Button>
            <Button variant="secondary" onClick={() => handleConsent('decline')} disabled={loading}>
              <ShieldX size={18} /> Decline
            </Button>
          </div>
        )}

        <p className="mt-6 text-xs text-ink-faint">You can change your mind later by asking the person who added you.</p>
      </div>
    </div>
  )
}

export default Consent
