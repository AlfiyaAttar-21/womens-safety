import './App.css'
import Login from './Pages/Login'
import Register from './Pages/Register'
import Dashboard from './Pages/Dashboard'
import TrustedContacts from './Pages/TrustedContacts'
import SafeJourney from './Pages/SafeJourney'
import IncidentReporting from './Pages/IncidentRepository'
import RiskMap from './Pages/RiskMap'
import AIChatbot from './Pages/AIChatbot'
import MyProfile from './Pages/MyProfile'
import VerifyOTP from './Pages/VerifyOTP'
import ForgotPassword from './Pages/ForgotPassword'
import Consent from './Pages/Consent'
import TrackLocation from './Pages/TrackLocation'

function App() {
  const path = window.location.pathname

  // Check user authentication from localStorage
  const isAuthenticated = Boolean(
    localStorage.getItem('safeherAccessToken')
  )

  // Protected pages
  const protectedPaths = [
    '/dashboard',
    '/trusted-contacts',
    '/safe-journey',
    '/incident-reporting',
    '/risk-map',
    '/ai-assistant',
    '/my-profile'
  ]

  // Redirect unauthenticated users to Login
  if (protectedPaths.includes(path) && !isAuthenticated) {
    window.location.replace('/login')
    return null
  }

  // Public pages
  if (path === '/verify-otp') {
    return <VerifyOTP />
  }

  if (path === '/forgot-password') {
    return <ForgotPassword />
  }

  // Trusted contact consent link: /consent/<token>
  if (path.startsWith('/consent/')) {
    return <Consent />
  }

  // Live tracking link: /track/<token>
  if (path.startsWith('/track/')) {
    return <TrackLocation />
  }

  // Login Page
  if (path === '/login') {
    return <Login />
  }

  // Registration Page
  if (path === '/register') {
    return <Register />
  }

  // Dashboard
  if (path === '/dashboard') {
    return <Dashboard />
  }

  // Trusted Contacts
  if (path === '/trusted-contacts') {
    return <TrustedContacts />
  }

  // Safe Journey
  if (path === '/safe-journey') {
    return <SafeJourney />
  }

  // Incident Reporting
  if (path === '/incident-reporting') {
    return <IncidentReporting />
  }

  // Risk Map
  if (path === '/risk-map') {
    return <RiskMap />
  }

  // AI Assistant
  if (path === '/ai-assistant') {
    return <AIChatbot />
  }

  // My Profile
  if (path === '/my-profile') {
    return <MyProfile />
  }

  // Homepage
  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">
          <span>♡</span> SafeHer
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#about">About Us</a>
        </div>

        <div className="nav-buttons">
          <button
            className="login-btn"
            onClick={() => window.location.href = '/login'}
          >
            Login
          </button>

          <button
            className="signup-btn"
            onClick={() => window.location.href = '/register'}
          >
            Sign Up
          </button>
        </div>
      </nav>

      <section className="hero-section" id="home">
        <div className="hero-content">
          <span className="welcome-tag">YOUR SAFETY MATTERS</span>

          <h1>
            Your Safety.<br />
            Your Freedom.<br />
            <span>Your Confidence.</span>
          </h1>

          <p>
            A smart safety companion designed to help women
            stay safe, connected and confident wherever they go.
          </p>

          <div className="hero-buttons">
            <button
              className="primary-btn"
              onClick={() => window.location.href = '/register'}
            >
              Get Started →
            </button>

            <button
              className="secondary-btn"
              onClick={() => {
                document.getElementById('features').scrollIntoView({
                  behavior: 'smooth'
                })
              }}
            >
              Explore Features
            </button>
          </div>

          <div className="trust-text">
            Your safety is our priority.
          </div>
        </div>

        <div className="hero-visual">
          <div className="safety-card">
            <div className="shield-icon">🛡️</div>
            <h2>Stay Safe, Stay Confident</h2>
            <p>Your personal safety companion</p>

            <div className="status-box">
              <span className="status-dot"></span>
              Safety starts with awareness
            </div>

            <div className="sos-preview">
              <span>EMERGENCY SUPPORT</span>
              <div className="sos-circle">SOS</div>
              <p>Quick access to emergency assistance</p>
            </div>
          </div>
        </div>
      </section>

      <section className="features" id="features">
        <div className="section-heading">
          <span>WHAT WE OFFER</span>
          <h2>Your Safety, Simplified</h2>
          <p>Smart tools to support you in your everyday journey.</p>
        </div>

        <div className="feature-container">
          <div className="feature-card">
            <div className="feature-icon">🚨</div>
            <h3>SOS Emergency</h3>
            <p>Quickly send emergency alerts to your trusted contacts.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">👥</div>
            <h3>Trusted Contacts</h3>
            <p>Manage the people who matter most during emergencies.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📍</div>
            <h3>Live Location</h3>
            <p>Share your location with trusted people when needed.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🛣️</div>
            <h3>Safe Journey</h3>
            <p>Keep your trusted contacts informed during your journey.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🤖</div>
            <h3>AI Safety Assistant</h3>
            <p>Get helpful safety guidance with AI-powered assistance.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🗺️</div>
            <h3>Safety Risk Map</h3>
            <p>Explore safety information about different locations.</p>
          </div>
        </div>
      </section>

      <section className="about-section" id="about">
        <h2>Empowering Women Through Technology</h2>
        <p>
          SafeHer brings safety tools and smart technology together
          to help women feel more confident in their everyday lives.
        </p>
      </section>

      <footer>
        <h2>♡ SafeHer</h2>
        <p>Stay Safe. Stay Strong. Stay Confident.</p>
        <p>© 2026 SafeHer. All rights reserved.</p>
      </footer>
    </div>
  )
}

export default App