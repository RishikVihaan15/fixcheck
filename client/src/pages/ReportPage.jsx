import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../context/AuthContext';
import { createIssue } from '../lib/api';
import { resizePhoto } from '../lib/photo';
import Button from '../components/Button';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl: markerIcon2x, iconUrl: markerIcon, shadowUrl: markerShadow });

const DEFAULT_CENTER = [12.9716, 77.5946];

function LocationMarker({ position, setPosition }) {
  useMapEvents({ click(e) { setPosition([e.latlng.lat, e.latlng.lng]); } });
  return position ? <Marker position={position} /> : null;
}

export default function ReportPage() {
  const { user, idToken, signIn } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [category, setCategory] = useState('garbage');
  const [description, setDescription] = useState('');
  const [complaintNumber, setComplaintNumber] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoError, setPhotoError] = useState(null);
  const [position, setPosition] = useState(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationFallback, setLocationFallback] = useState(false);

  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);
  const dropZoneRef = useRef(null);

  const applyPhoto = useCallback((file) => {
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoError(null);
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) {
      setPosition(DEFAULT_CENTER);
      setLocationFallback(true);
      setLocationLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition([pos.coords.latitude, pos.coords.longitude]);
        setLocationLoading(false);
      },
      () => {
        setPosition(DEFAULT_CENTER);
        setLocationFallback(true);
        setLocationLoading(false);
      }
    );
  }, []);

  const handleUseMyLocation = () => {
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition([pos.coords.latitude, pos.coords.longitude]);
        setLocationFallback(false);
        setLocationLoading(false);
      },
      () => setLocationLoading(false)
    );
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) applyPhoto(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) { signIn(); return; }
    if (!photo) { setPhotoError('A photo is required before submitting.'); return; }
    if (!position) { setSubmitError('Location is required'); return; }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const resized = await resizePhoto(photo);
      const formData = new FormData();
      formData.append('category', category);
      formData.append('lat', position[0]);
      formData.append('lng', position[1]);
      formData.append('photo', resized, 'photo.jpg');
      if (description.trim()) formData.append('description', description.trim());
      if (complaintNumber.trim()) formData.append('complaintNumber', complaintNumber.trim());
      const result = await createIssue(formData, idToken);
      setSuccess(true);
      setTimeout(() => navigate(`/issues/${result._id}`), 1500);
    } catch (err) {
      setSubmitError(err.message || 'Failed to create issue');
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto bg-white p-8 rounded-card shadow-card text-center">
          <h2 className="text-page mb-4">Sign in required</h2>
          <p className="text-body text-gray-600 mb-6">Please sign in to report an issue.</p>
          <Button onClick={signIn}>Sign In</Button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto bg-green-50 border border-green-300 text-green-800 p-8 rounded-card text-center">
          <h2 className="text-page mb-2">✓ Issue reported</h2>
          <p className="text-body">Redirecting…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 pb-28">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-page mb-6">Report an Issue</h1>

        {submitError && (
          <div className="bg-red-50 border border-red-300 text-red-800 text-label p-3 rounded-btn mb-4">{submitError}</div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-card shadow-card p-6 space-y-5">
          {/* Category */}
          <div>
            <label className="block text-label font-medium mb-1">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 border rounded-btn focus:outline-none focus:ring-2 focus:ring-brand-600"
              required
            >
              <option value="garbage">Garbage</option>
              <option value="streetlight">Street Light</option>
            </select>
          </div>

          {/* Photo drop zone */}
          <div>
            <label className="block text-label font-medium mb-1">Photo *</label>
            <div
              ref={dropZoneRef}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-card cursor-pointer transition-colors min-h-48
                ${dragging ? 'border-brand-600 bg-blue-50' : 'border-gray-300 bg-gray-50 hover:bg-gray-100'}
                ${photoError ? 'border-red-400' : ''}`}
            >
              {photoPreview ? (
                <div className="relative w-full">
                  <img src={photoPreview} alt="Preview" className="w-full max-h-72 object-cover rounded-card" />
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setPhoto(null); setPhotoPreview(null); }}
                    className="absolute top-2 right-2 bg-black/60 text-white rounded-full w-7 h-7 flex items-center justify-center text-label hover:bg-black/80"
                    aria-label="Remove photo"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div className="p-8 text-center">
                  <div className="text-4xl mb-2">📷</div>
                  <p className="text-body text-gray-600 mb-1">Drag a photo here or click to choose</p>
                  <p className="text-label text-gray-400">You can also use your camera on mobile</p>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => applyPhoto(e.target.files?.[0])}
              className="hidden"
            />
            {photoError && (
              <p className="text-label text-red-600 mt-1" role="alert">{photoError}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-label font-medium mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border rounded-btn focus:outline-none focus:ring-2 focus:ring-brand-600"
              rows="3"
              maxLength="500"
              placeholder="Optional details…"
            />
          </div>

          {/* Complaint Number */}
          <div>
            <label className="block text-label font-medium mb-1">Official Complaint Number</label>
            <input
              type="text"
              value={complaintNumber}
              onChange={(e) => setComplaintNumber(e.target.value)}
              className="w-full px-3 py-2 border rounded-btn focus:outline-none focus:ring-2 focus:ring-brand-600"
              maxLength="50"
              placeholder="Optional reference number…"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-label font-medium mb-1">Location * <span className="font-normal text-gray-500">(drag the pin or click the map to adjust)</span></label>

            {locationFallback && (
              <div className="mb-2 flex items-center gap-3 bg-yellow-50 border border-yellow-300 text-yellow-800 text-label px-3 py-2 rounded-btn" role="alert">
                <span>📍 GPS unavailable — pin placed at central Bengaluru.</span>
                <button type="button" onClick={handleUseMyLocation} className="ml-auto shrink-0 underline font-medium hover:no-underline">
                  Use my location
                </button>
              </div>
            )}

            <div className="h-64 rounded-card overflow-hidden border">
              {locationLoading ? (
                <div className="flex items-center justify-center h-full bg-gray-100 text-label text-gray-500">
                  Getting your location…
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
              <p className="text-label text-gray-400 mt-1">{position[0].toFixed(6)}, {position[1].toFixed(6)}</p>
            )}
          </div>

          <Button type="submit" disabled={submitting} className="w-full justify-center py-3">
            {submitting ? 'Submitting…' : 'Submit Issue'}
          </Button>
        </form>
      </div>
    </div>
  );
}
