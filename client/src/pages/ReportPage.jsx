import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../context/AuthContext';
import { createIssue } from '../lib/api';
import { resizePhoto } from '../lib/photo';

// Fix for default marker icons
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = [12.9716, 77.5946];

function LocationMarker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
    },
  });

  return position ? <Marker position={position} /> : null;
}

export default function ReportPage() {
  const { user, idToken, signIn } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [category, setCategory] = useState('garbage');
  const [description, setDescription] = useState('');
  const [complaintNumber, setComplaintNumber] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [position, setPosition] = useState(null);
  const [locationLoading, setLocationLoading] = useState(true);

  const fileInputRef = useRef(null);

  useEffect(() => {
    // Get user's current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPosition([pos.coords.latitude, pos.coords.longitude]);
          setLocationLoading(false);
        },
        (err) => {
          console.error('Location error:', err);
          setPosition(DEFAULT_CENTER);
          setLocationLoading(false);
        }
      );
    } else {
      setPosition(DEFAULT_CENTER);
      setLocationLoading(false);
    }
  }, []);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!user) {
      signIn();
      return;
    }

    if (!photo) {
      setError('Photo is required');
      return;
    }

    if (!position) {
      setError('Location is required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Resize photo
      const resizedPhoto = await resizePhoto(photo);

      // Create FormData
      const formData = new FormData();
      formData.append('category', category);
      formData.append('lat', position[0]);
      formData.append('lng', position[1]);
      formData.append('photo', resizedPhoto, 'photo.jpg');
      if (description.trim()) formData.append('description', description.trim());
      if (complaintNumber.trim()) formData.append('complaintNumber', complaintNumber.trim());

      const result = await createIssue(formData, idToken);
      setSuccess(true);

      // Navigate to the created issue after a brief delay
      setTimeout(() => {
        navigate(`/issues/${result._id}`);
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to create issue');
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto bg-white p-8 rounded-lg shadow text-center">
          <h2 className="text-2xl font-bold mb-4">Sign In Required</h2>
          <p className="text-gray-600 mb-6">Please sign in to report an issue.</p>
          <button
            onClick={signIn}
            className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto bg-green-100 text-green-800 p-8 rounded-lg text-center">
          <h2 className="text-2xl font-bold mb-2">✓ Issue Reported</h2>
          <p>Redirecting to issue page...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Report an Issue</h1>

        {error && (
          <div className="bg-red-100 text-red-600 p-3 rounded mb-4">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg p-6">
          {/* Category */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="garbage">Garbage</option>
              <option value="streetlight">Street Light</option>
            </select>
          </div>

          {/* Description */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="3"
              maxLength="500"
              placeholder="Optional details about the issue..."
            />
          </div>

          {/* Complaint Number */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Official Complaint Number</label>
            <input
              type="text"
              value={complaintNumber}
              onChange={(e) => setComplaintNumber(e.target.value)}
              className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              maxLength="50"
              placeholder="Optional reference number..."
            />
          </div>

          {/* Photo */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Photo *</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
              required
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded"
            >
              Choose Photo
            </button>
            {photoPreview && (
              <div className="mt-3">
                <img src={photoPreview} alt="Preview" className="max-h-64 rounded" />
              </div>
            )}
          </div>

          {/* Location */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">
              Location * (Click on map to adjust)
            </label>
            <div className="h-64 rounded overflow-hidden border">
              {locationLoading ? (
                <div className="flex items-center justify-center h-full bg-gray-100">
                  Getting your location...
                </div>
              ) : (
                position && (
                  <MapContainer center={position} zoom={15} className="h-full">
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <LocationMarker position={position} setPosition={setPosition} />
                  </MapContainer>
                )
              )}
            </div>
            {position && (
              <p className="text-xs text-gray-500 mt-1">
                {position[0].toFixed(6)}, {position[1].toFixed(6)}
              </p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Submitting...' : 'Submit Issue'}
          </button>
        </form>
      </div>
    </div>
  );
}
