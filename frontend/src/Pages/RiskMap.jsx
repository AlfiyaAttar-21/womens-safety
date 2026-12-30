
import { useState, useEffect } from 'react'
import {
  ShieldCheck,
  MapPin,
  Search,
  LocateFixed,
  AlertCircle,
  Heart,
  Info,
  Map,
  Phone,
  Compass,
  Route,
  Crosshair
} from 'lucide-react'

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap
} from 'react-leaflet'

import 'leaflet/dist/leaflet.css'
import AppShell from '../components/AppShell'

// Update map position whenever location changes
function MapUpdater({ position }) {
  const map = useMap()

  useEffect(() => {
    map.flyTo(position, 15, { duration: 1.5 })
  }, [position, map])

  return null
}

function RiskMap() {
  const [location, setLocation] = useState('')
  const [currentLocation, setCurrentLocation] = useState(null)
  const [mapPosition, setMapPosition] = useState([18.5204, 73.8567])
  const [mapLabel, setMapLabel] = useState('Pune, Maharashtra')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searchedLocation, setSearchedLocation] = useState('')

  // Search location using OpenStreetMap Nominatim
  async function handleSearch(e) {
    e.preventDefault()
    setError('')
    setSearchedLocation('')

    if (!location.trim()) {
      setError('Please enter a location to search.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(location)}`
      )

      if (!response.ok) {
        throw new Error('Location search failed.')
      }

      const data = await response.json()

      if (data.length === 0) {
        setError('Location not found. Please try another location.')
        return
      }

      const latitude = parseFloat(data[0].lat)
      const longitude = parseFloat(data[0].lon)

      setMapPosition([latitude, longitude])
      setMapLabel(data[0].display_name)
      setSearchedLocation(location.trim())
      setCurrentLocation(null)

    } catch (err) {
      setError('Unable to search location. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Get user's current GPS location
  function handleCurrentLocation() {
    setError('')

    if (!navigator.geolocation) {
      setError('Location is not supported by this browser.')
      return
    }

    setLoading(true)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude
        const longitude = position.coords.longitude

        setCurrentLocation({
          latitude,
          longitude
        })

        setMapPosition([latitude, longitude])
        setMapLabel('Your Current Location')
        setSearchedLocation('')
        setLoading(false)
      },
      (gpsError) => {
        setError('Unable to get your location: ' + gpsError.message)
        setLoading(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 15000
      }
    )
  }

  return (
    <AppShell active="map" wide>
      <div className="bg-[#FAF8F2] text-[#2C2A1E]">

        {/* HERO SECTION */}
        <section className="relative overflow-hidden rounded-2xl bg-[#EAE5D3]">
          <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#D5DDBB]/60 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-[#D9CFB0]/50 blur-3xl" />

          <div className="relative mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-6 md:flex-row md:py-7">

            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#C8D0A9] bg-white/70 px-3 py-1 text-[11px] font-bold tracking-wider text-[#6B7A3A]">
                <MapPin size={13} />
                STAY AWARE. STAY SAFE.
              </span>

              <h1 className="mt-3 text-2xl font-extrabold leading-tight text-[#2C2A1E] sm:text-3xl">
                Safety Risk <span className="text-[#8D9D4F]">Map</span>
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-[#716D5C]">
                Explore locations, stay aware of your surroundings and make
                informed decisions while travelling.
              </p>

              <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-[#D9CFB0] bg-white/70 px-3.5 py-2">
                <ShieldCheck className="text-[#8D9D4F]" size={16} />
                <span className="text-xs font-semibold text-[#55513F]">
                  Your awareness is your first line of safety.
                </span>
              </div>
            </div>

            <div className="relative hidden h-32 w-32 shrink-0 items-center justify-center rounded-full border border-[#C8D0A9] bg-[#DCE2C8] shadow-inner md:flex">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#8D9D4F] text-white shadow-lg">
                <Map size={34} strokeWidth={1.6} />
              </div>
              <div className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#8D9D4F] shadow">
                <Heart size={15} />
              </div>
              <div className="absolute bottom-2 left-2 flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#8D9D4F] shadow">
                <MapPin size={15} />
              </div>
            </div>
          </div>
        </section>

        {/* MAIN CONTENT */}
        <div className="mx-auto max-w-7xl space-y-5 py-5">

          {/* SEARCH CARD */}
          <section className="rounded-3xl border border-[#D9CFB0] bg-white p-6 shadow-sm md:p-8">

            <div className="mb-7 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0EAD6] text-[#6B7A3A]">
                <Search size={24} />
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#2C2A1E] md:text-2xl">
                  Explore a Location
                </h2>
                <p className="mt-1 text-sm text-[#85806E]">
                  Search for a place you want to explore.
                </p>
              </div>
            </div>

            <form
              className="flex flex-col gap-3 lg:flex-row"
              onSubmit={handleSearch}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-[#D9CFB0] bg-[#FAF8F2] px-4 py-3.5 focus-within:border-[#8D9D4F] focus-within:ring-2 focus-within:ring-[#8D9D4F]/20">
                <MapPin size={20} className="shrink-0 text-[#8D9D4F]" />

                <input
                  type="text"
                  placeholder="Enter city, area or location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-transparent text-sm text-[#2C2A1E] outline-none placeholder:text-[#A49F8D]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#8D9D4F] px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#6B7A3A] disabled:opacity-60"
              >
                <Search size={18} />
                Search
              </button>

              <button
                type="button"
                onClick={handleCurrentLocation}
                disabled={loading}
                className="flex items-center justify-center gap-2 rounded-xl border border-[#C8D0A9] bg-[#F0EAD6] px-6 py-3.5 text-sm font-bold text-[#6B7A3A] transition hover:bg-[#E6EACF] disabled:opacity-60"
              >
                <LocateFixed size={18} />
                {loading ? 'Locating...' : 'My Location'}
              </button>
            </form>

            {error && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle size={19} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </section>

          {/* MAP CARD */}
          <section className="overflow-hidden rounded-3xl border border-[#D9CFB0] bg-white shadow-sm">

            <div className="flex items-center justify-between border-b border-[#E9E2D0] px-6 py-6 md:px-8">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0EAD6] text-[#6B7A3A]">
                  <Map size={22} />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-[#2C2A1E]">
                    Explore the Map
                  </h2>
                  <p className="mt-1 text-sm text-[#85806E]">
                    View your searched location details.
                  </p>
                </div>
              </div>

              <div className="hidden h-11 w-11 items-center justify-center rounded-xl bg-[#E8ECD9] text-[#6B7A3A] sm:flex">
                <Compass size={23} />
              </div>
            </div>

            <div className="space-y-4 p-4 md:p-8">

              <div className="rounded-xl border border-[#D9CFB0] bg-[#FAF8F2] p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[#6B7A3A]">
                  <MapPin size={18} />
                  {mapLabel}
                </div>

                {currentLocation && (
                  <p className="mt-2 text-xs leading-6 text-[#716D5C]">
                    Latitude: {currentLocation.latitude.toFixed(6)}
                    <br />
                    Longitude: {currentLocation.longitude.toFixed(6)}
                  </p>
                )}

                {searchedLocation && (
                  <p className="mt-2 text-xs text-[#716D5C]">
                    Search result: {searchedLocation}
                  </p>
                )}
              </div>

              {/* ACTUAL OPENSTREETMAP */}
              <div className="relative z-0 h-[420px] w-full overflow-hidden rounded-2xl border border-[#D9CFB0]">

                <MapContainer
                  center={mapPosition}
                  zoom={13}
                  scrollWheelZoom={true}
                  zoomControl={true}
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  <MapUpdater position={mapPosition} />

                  <CircleMarker
                    center={mapPosition}
                    radius={10}
                    pathOptions={{
                      color: '#52652E',
                      fillColor: '#8D9D4F',
                      fillOpacity: 0.9,
                      weight: 3
                    }}
                  >
                    <Popup>
                      <strong>{mapLabel}</strong>
                      <br />
                      SafeHer selected location
                    </Popup>
                  </CircleMarker>
                </MapContainer>

              </div>

              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#D9CFB0] bg-[#FAF8F2] p-4 text-xs text-[#716D5C]">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-[#8D9D4F]" />
                  Selected Location
                </div>
                <div className="flex items-center gap-2">
                  <Crosshair size={15} className="text-[#6B7A3A]" />
                  OpenStreetMap
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-[#E7DDBD] bg-[#FBF7E9] p-4">
                <Info size={19} className="mt-0.5 shrink-0 text-[#9B8748]" />
                <p className="text-xs leading-6 text-[#766D50]">
                  Map locations are provided by OpenStreetMap. This map does
                  not currently show verified live safety ratings or
                  danger-zone information.
                </p>
              </div>
            </div>
          </section>

          {/* SAFETY TIPS */}
          <section>
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8ECD9] text-[#6B7A3A]">
                <ShieldCheck size={25} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#2C2A1E] md:text-2xl">
                  Smart Safety Tips
                </h2>
                <p className="mt-1 text-sm text-[#85806E]">
                  Keep these precautions in mind when travelling.
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-[#D9CFB0] bg-white p-6 shadow-sm">
                <MapPin size={24} className="text-[#8D9D4F]" />
                <h3 className="mt-5 text-lg font-bold text-[#2C2A1E]">
                  Know Your Surroundings
                </h3>
                <p className="mt-3 text-sm leading-6 text-[#85806E]">
                  Learn about the area and identify nearby public places
                  before travelling.
                </p>
              </div>

              <div className="rounded-2xl border border-[#D9CFB0] bg-white p-6 shadow-sm">
                <Route size={24} className="text-[#8D9D4F]" />
                <h3 className="mt-5 text-lg font-bold text-[#2C2A1E]">
                  Plan Your Route
                </h3>
                <p className="mt-3 text-sm leading-6 text-[#85806E]">
                  Prefer familiar routes and plan your journey in advance.
                </p>
              </div>

              <div className="rounded-2xl border border-[#D9CFB0] bg-white p-6 shadow-sm">
                <Heart size={24} className="text-[#8D9D4F]" />
                <h3 className="mt-5 text-lg font-bold text-[#2C2A1E]">
                  Stay Connected
                </h3>
                <p className="mt-3 text-sm leading-6 text-[#85806E]">
                  Inform trusted contacts about your travel plans.
                </p>
              </div>
            </div>
          </section>

          {/* EMERGENCY CARD */}
          <section className="flex flex-col gap-5 rounded-3xl border border-[#E7C9BD] bg-[#FBF0E9] p-6 md:flex-row md:items-center md:p-8">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E9D1C5] text-[#A84C3E]">
              <Phone size={27} />
            </div>

            <div className="flex-1">
              <h3 className="text-xl font-bold text-[#63372E]">
                Need Emergency Assistance?
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#86685D]">
                If you are in immediate danger, move to a safer place
                and contact emergency services or someone you trust.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#A84C3E]">
                <Phone size={17} />
                India Emergency Helpline: 112
              </div>
            </div>
          </section>

        </div>

        {/* FOOTER */}
        <footer className="border-t border-[#D9CFB0] bg-[#F0EAD6]">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-7 text-center md:flex-row md:text-left">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8D9D4F] text-white">
                <ShieldCheck size={22} />
              </div>
              <span className="text-lg font-bold text-[#2C2A1E]">
                SafeHer
              </span>
            </div>

            <p className="text-sm font-medium text-[#716D5C]">
              Stay Safe. Stay Strong. Stay Confident.
            </p>

            <span className="text-xs text-[#85806E]">
              © 2026 SafeHer. All rights reserved.
            </span>
          </div>
        </footer>

      </div>
    </AppShell>
  )
}

export default RiskMap
