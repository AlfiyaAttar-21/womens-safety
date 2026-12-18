
import {
  Shield,
  LayoutDashboard,
  Users,
  Route,
  FileText,
  MapPin,
  Bot,
  LogOut,
  Settings,
} from 'lucide-react'

const nav = [
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { id: 'contacts', label: 'Trusted Contacts', href: '/trusted-contacts', icon: Users },
  { id: 'journey', label: 'Safe Journey', href: '/safe-journey', icon: Route },
  { id: 'reports', label: 'Incident Reports', href: '/incident-reporting', icon: FileText },
  { id: 'map', label: 'Safety Risk Map', href: '/risk-map', icon: MapPin },
  { id: 'ai', label: 'AI Assistant', href: '/ai-assistant', icon: Bot },
]

// Logout Function
function defaultLogout() {
  const keys = [
    'safeherAccessToken',
    'safeherRefreshToken',
    'safeherUserId',
    'safeherUserName',
    'safeherPhoneNumber',
    'safeherEmail'
  ]

  // Clear authentication data from localStorage and sessionStorage
  keys.forEach((key) => {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  })

  // Redirect to Login
  window.location.href = '/login'
}

export default function AppShell({
  active,
  onLogout = defaultLogout,
  wide = false,
  children
}) {
  const cream = '#faf8f2'
  const sidebarBg = '#f5f0e0'
  const olive = '#6b7a3a'
  const dark = '#2c2a1e'
  const border = '#d9cfb0'
  const activeBg = '#e7dbbf'

  const linkStyle = (id) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '11px',
    minHeight: '40px',
    padding: '0 13px',
    marginBottom: '4px',
    borderRadius: '10px',
    textDecoration: 'none',
    fontFamily: "'Source Serif 4', serif",
    fontSize: '14px',
    color: active === id ? olive : '#68634f',
    background: active === id ? activeBg : 'transparent',
    fontWeight: active === id ? 700 : 400
  })

  return (
    <div style={{
      minHeight: '100vh',
      background: cream,
      color: dark,
      fontFamily: "'Source Serif 4', serif"
    }}>

      {/* Sidebar */}
      <aside style={{
        position: 'fixed',
        top: 0,
        left: 0,
        bottom: 0,
        width: '228px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        padding: '18px 14px',
        background: sidebarBg,
        borderRight: `1px solid ${border}`,
        zIndex: 1200,
        overflowY: 'auto'
      }}>

        {/* Logo */}
        <a href="/dashboard" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '0 6px',
          marginBottom: '26px',
          color: dark,
          textDecoration: 'none',
          fontFamily: "'Merriweather', serif",
          fontSize: '20px',
          fontWeight: 900
        }}>
          <span style={{
            width: '36px',
            height: '36px',
            display: 'grid',
            placeItems: 'center',
            borderRadius: '11px',
            background: '#8d9d4f',
            color: '#ffffff'
          }}>
            <Shield size={19} />
          </span>
          Safe<span style={{ color: olive }}>Her</span>
        </a>

        <div style={{
          paddingLeft: '10px',
          marginBottom: '10px',
          color: '#81785e',
          fontSize: '11px',
          fontWeight: 700,
          letterSpacing: '1px'
        }}>
          MAIN MENU
        </div>

        {/* Main Navigation */}
        <nav style={{ flex: 1 }}>
          {nav.map(({ id, label, href, icon: Icon }) => (
            <a key={id} href={href} style={linkStyle(id)}>
              <Icon size={17} />
              {label}
            </a>
          ))}
        </nav>

        {/* Bottom Navigation */}
        <div style={{
          borderTop: `1px solid ${border}`,
          marginLeft: '-14px',
          marginRight: '-14px',
          padding: '12px 14px 0'
        }}>
          <a href="/my-profile" style={linkStyle('profile')}>
            <Settings size={17} />
            My Profile
          </a>

          <button
            type="button"
            onClick={onLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '11px',
              width: '100%',
              minHeight: '38px',
              padding: '0 13px',
              border: 'none',
              background: 'transparent',
              color: '#e52424',
              fontFamily: "'Source Serif 4', serif",
              fontSize: '14px',
              cursor: 'pointer',
              textAlign: 'left'
            }}
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </aside>

      {/* Dashboard Content */}
      <main style={{
        minHeight: '100vh',
        marginLeft: '228px',
        background: cream
      }}>
        <div style={{
          width: '100%',
          maxWidth: wide ? '1200px' : '1050px',
          boxSizing: 'border-box',
          margin: '0 auto',
          padding: '18px 26px'
        }}>
          {children}
        </div>
      </main>

    </div>
  )
}
