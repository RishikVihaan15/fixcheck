import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { getNearbyIssues } from '../lib/api';
import StatusBadge from '../components/StatusBadge';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl: markerIcon2x, iconUrl: markerIcon, shadowUrl: markerShadow });

const DEFAULT_CENTER = [12.9716, 77.5946];
const DEFAULT_ZOOM = 13;

const PIN_COLORS = {
  open:         '#991b1b',
  marked_fixed: '#854d0e',
  verified:     '#166534',
  reopened:     '#9a3412',
};

function coloredPin(status) {
  const color = PIN_COLORS[status] ?? '#374151';
  const svg = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36"><path fill="${color}" d="M12 0C5.4 0 0 5.4 0 12c0 9 12 24 12 24s12-15 12-24C24 5.4 18.6 0 12 0z"/><circle cx="12" cy="12" r="5" fill="white"/></svg>`);
  return new L.Icon({ iconUrl: `data:image/svg+xml,${svg}`, iconSize: [24, 36], iconAnchor: [12, 36], popupAnchor: [0, -36] });
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-card shadow-card overflow-hidden animate-pulse">
      <div className="h-48 bg-gray-200" />
      <div className="p-4 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-1/2" />
        <div className="h-3 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-1/4" />
      </div>
    </div>
  );
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

function distanceKm(a, b) {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export default function HomePage() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [filters, setFilters] = useState({ category: '', status: '' });

  const locationRef = useRef(null);

  // Fetch with current location; don't re-fetch on location change, only on filter change
  const fetchIssues = async (lat, lng, currentFilters) => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (currentFilters.category) params.category = currentFilters.category;
      if (currentFilters.status) params.status = currentFilters.status;
      const data = await getNearbyIssues(lat, lng, params);
      setIssues(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handlePosition = (pos) => {
      const loc = [pos.coords.latitude, pos.coords.longitude];
      locationRef.current = loc;
      setUserLocation(loc);
      fetchIssues(loc[0], loc[1], filters);
    };
    const handleError = () => {
      const loc = DEFAULT_CENTER;
      locationRef.current = loc;
      setUserLocation(loc);
      fetchIssues(loc[0], loc[1], filters);
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(handlePosition, handleError);
    } else {
      handleError();
    }
  }, []); // runs once on mount

  // Re-fetch when filters change, reusing last known location
  useEffect(() => {
    if (!locationRef.current) return; // location not yet resolved
    fetchIssues(locationRef.current[0], locationRef.current[1], filters);
  }, [filters]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="container mx-auto px-4 py-6 pb-28">
      <h1 className="text-page mb-4">Nearby Issues</h1>

      {/* Sticky filters bar */}
      <div className="sticky top-0 z-10 bg-gray-50/90 backdrop-blur pb-3 pt-1 -mx-4 px-4 mb-4 border-b border-gray-200">
        <div className="flex flex-wrap gap-3 items-center">
          <select
            value={filters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            className="px-3 py-1.5 border rounded-btn text-label bg-white"
          >
            <option value="">All categories</option>
            <option value="garbage">Garbage</option>
            <option value="streetlight">Street Light</option>
          </select>

          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="px-3 py-1.5 border rounded-btn text-label bg-white"
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="marked_fixed">Marked Fixed</option>
            <option value="verified">Verified</option>
            <option value="reopened">Reopened</option>
          </select>

          <div className="flex gap-1 ml-auto">
            {['list', 'map'].map((m) => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 rounded-btn text-label font-medium capitalize transition-colors
                  ${viewMode === m ? 'bg-brand-700 text-white' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
              >
                {m === 'list' ? '☰ List' : '🗺 Map'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-300 text-red-800 text-label p-3 rounded-btn mb-4">{error}</div>
      )}

      {viewMode === 'list' ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : issues.length === 0
              ? (
                <div className="col-span-full text-center text-gray-500 py-12">
                  <div className="text-4xl mb-3">📍</div>
                  <p className="text-body">No issues found nearby. Be the first to report one!</p>
                </div>
              )
              : issues.map((issue) => {
                const issuePos = [issue.location.coordinates[1], issue.location.coordinates[0]];
                const dist = userLocation ? distanceKm(userLocation, issuePos) : null;
                return (
                  <Link
                    key={issue._id}
                    to={`/issues/${issue._id}`}
                    className="block bg-white rounded-card shadow-card hover:shadow-lg transition-shadow overflow-hidden"
                  >
                    <img src={issue.photoUrl} alt={issue.category} className="w-full h-48 object-cover" />
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-2 gap-2">
                        <span className="text-label font-semibold capitalize">{issue.category}</span>
                        <StatusBadge status={issue.status} />
                      </div>
                      {issue.description && (
                        <p className="text-label text-gray-600 mb-2 line-clamp-2">{issue.description}</p>
                      )}
                      <div className="flex items-center justify-between text-label text-gray-400 mt-2">
                        <span>{issue.confirmationsCount ?? 0} confirmations</span>
                        <span className="text-right">
                          {dist !== null && `${dist < 1 ? `${Math.round(dist * 1000)} m` : `${dist.toFixed(1)} km`} · `}
                          {issue.createdAt ? timeAgo(issue.createdAt) : ''}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })
          }
        </div>
      ) : (
        <div className="relative h-[600px] rounded-card overflow-hidden shadow-card">
          {userLocation && (
            <MapContainer center={userLocation} zoom={DEFAULT_ZOOM} className="h-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {/* "You are here" dot */}
              <Circle center={userLocation} radius={40} pathOptions={{ color: '#2563eb', fillColor: '#2563eb', fillOpacity: 0.5 }} />
              {issues.map((issue) => (
                <Marker
                  key={issue._id}
                  position={[issue.location.coordinates[1], issue.location.coordinates[0]]}
                  icon={coloredPin(issue.status)}
                >
                  <Popup>
                    <div className="text-label min-w-32">
                      <div className="font-semibold capitalize mb-1">{issue.category}</div>
                      <StatusBadge status={issue.status} className="mb-2" />
                      {issue.description && <p className="mb-2 text-gray-600">{issue.description}</p>}
                      <Link to={`/issues/${issue._id}`} className="text-brand-700 hover:underline">View details →</Link>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}
          {/* Map legend */}
          <div className="absolute bottom-4 left-4 bg-white/90 rounded-card shadow-card px-3 py-2 text-label z-[1000] space-y-1 pointer-events-none">
            {Object.entries({ open: 'Open', marked_fixed: 'Marked fixed', verified: 'Verified', reopened: 'Reopened' }).map(([s, label]) => (
              <div key={s} className="flex items-center gap-1.5">
                <span style={{ color: PIN_COLORS[s] }}>📍</span> {label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
