import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { getNearbyIssues } from '../lib/api';

// Fix for default marker icons in react-leaflet
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = [12.9716, 77.5946]; // Bangalore
const DEFAULT_ZOOM = 13;

export default function HomePage() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'map'
  const [filters, setFilters] = useState({ category: '', status: '' });

  useEffect(() => {
    // Get user's location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = [position.coords.latitude, position.coords.longitude];
          setUserLocation(loc);
          fetchIssues(loc[0], loc[1]);
        },
        (err) => {
          console.error('Location error:', err);
          // Fall back to default location
          setUserLocation(DEFAULT_CENTER);
          fetchIssues(DEFAULT_CENTER[0], DEFAULT_CENTER[1]);
        }
      );
    } else {
      setUserLocation(DEFAULT_CENTER);
      fetchIssues(DEFAULT_CENTER[0], DEFAULT_CENTER[1]);
    }
  }, [filters]);

  const fetchIssues = async (lat, lng) => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (filters.category) params.category = filters.category;
      if (filters.status) params.status = filters.status;
      const data = await getNearbyIssues(lat, lng, params);
      setIssues(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'open':
        return 'text-red-600 bg-red-100';
      case 'marked_fixed':
        return 'text-yellow-600 bg-yellow-100';
      case 'verified':
        return 'text-green-600 bg-green-100';
      case 'reopened':
        return 'text-orange-600 bg-orange-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading nearby issues...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-4">Nearby Issues</h1>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-4">
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="px-3 py-2 border rounded"
          >
            <option value="">All Categories</option>
            <option value="garbage">Garbage</option>
            <option value="streetlight">Street Light</option>
          </select>

          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-3 py-2 border rounded"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="marked_fixed">Marked Fixed</option>
            <option value="verified">Verified</option>
            <option value="reopened">Reopened</option>
          </select>

          <div className="flex gap-2 ml-auto">
            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded ${
                viewMode === 'list' ? 'bg-blue-600 text-white' : 'bg-gray-200'
              }`}
            >
              List
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`px-4 py-2 rounded ${
                viewMode === 'map' ? 'bg-blue-600 text-white' : 'bg-gray-200'
              }`}
            >
              Map
            </button>
          </div>
        </div>

        {error && <div className="bg-red-100 text-red-600 p-3 rounded mb-4">{error}</div>}
      </div>

      {viewMode === 'list' ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {issues.length === 0 ? (
            <div className="col-span-full text-center text-gray-500 py-8">
              No issues found nearby. Be the first to report one!
            </div>
          ) : (
            issues.map((issue) => (
              <Link
                key={issue._id}
                to={`/issues/${issue._id}`}
                className="block bg-white rounded-lg shadow hover:shadow-lg transition-shadow overflow-hidden"
              >
                <img
                  src={issue.photoUrl}
                  alt={issue.category}
                  className="w-full h-48 object-cover"
                />
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold capitalize">{issue.category}</span>
                    <span className={`text-xs px-2 py-1 rounded ${getStatusColor(issue.status)}`}>
                      {issue.status.replace('_', ' ')}
                    </span>
                  </div>
                  {issue.description && (
                    <p className="text-gray-600 text-sm mb-2 line-clamp-2">{issue.description}</p>
                  )}
                  <div className="text-xs text-gray-500">
                    {issue.confirmationsCount || 0} confirmations
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      ) : (
        <div className="h-[600px] rounded-lg overflow-hidden shadow-lg">
          {userLocation && (
            <MapContainer center={userLocation} zoom={DEFAULT_ZOOM} className="h-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {issues.map((issue) => (
                <Marker
                  key={issue._id}
                  position={[issue.location.coordinates[1], issue.location.coordinates[0]]}
                >
                  <Popup>
                    <div className="text-sm">
                      <div className="font-semibold capitalize mb-1">{issue.category}</div>
                      <div className={`text-xs px-2 py-1 rounded mb-2 ${getStatusColor(issue.status)}`}>
                        {issue.status.replace('_', ' ')}
                      </div>
                      {issue.description && <p className="mb-2">{issue.description}</p>}
                      <Link to={`/issues/${issue._id}`} className="text-blue-600 hover:underline">
                        View Details
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}
        </div>
      )}
    </div>
  );
}
