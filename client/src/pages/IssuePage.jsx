import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../context/AuthContext';
import { getIssue, confirmIssue, markFixed, voteOnFix, flagIssue, deleteIssue } from '../lib/api';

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

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const APP_BASE = import.meta.env.VITE_APP_URL || 'http://localhost:5173';

export default function IssuePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, idToken, signIn } = useAuth();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    fetchIssue();
  }, [id]);

  const fetchIssue = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getIssue(id);
      setIssue(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!user) {
      signIn();
      return;
    }

    setActionLoading(true);
    setActionError(null);
    try {
      await confirmIssue(id, idToken);
      await fetchIssue();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkFixed = async () => {
    if (!user) {
      signIn();
      return;
    }

    setActionLoading(true);
    setActionError(null);
    try {
      await markFixed(id, idToken);
      await fetchIssue();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleVote = async (fixed) => {
    if (!user) {
      signIn();
      return;
    }

    setActionLoading(true);
    setActionError(null);
    try {
      await voteOnFix(id, fixed, idToken);
      await fetchIssue();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFlag = async () => {
    if (!user) {
      signIn();
      return;
    }

    const reason = prompt('Reason for flagging (optional):');
    if (reason === null) return; // User cancelled

    setActionLoading(true);
    setActionError(null);
    try {
      await flagIssue(id, reason, idToken);
      await fetchIssue();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!user) {
      signIn();
      return;
    }

    if (!confirm('Are you sure you want to delete this issue?')) return;

    setActionLoading(true);
    setActionError(null);
    try {
      await deleteIssue(id, idToken);
      navigate('/');
    } catch (err) {
      setActionError(err.message);
      setActionLoading(false);
    }
  };

  const handleShare = () => {
    const shareUrl = `${API_BASE}/i/${id}`;
    const text = `Check out this civic issue: ${issue.category}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + shareUrl)}`;
    window.open(whatsappUrl, '_blank');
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
        <div className="text-center">Loading issue...</div>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-100 text-red-600 p-4 rounded">{error || 'Issue not found'}</div>
      </div>
    );
  }

  const position = [issue.location.coordinates[1], issue.location.coordinates[0]];

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-3xl font-bold capitalize">{issue.category}</h1>
            <span className={`px-3 py-1 rounded ${getStatusColor(issue.status)}`}>
              {issue.status.replace('_', ' ')}
            </span>
          </div>
          {issue.complaintNumber && (
            <p className="text-sm text-gray-600">Complaint #: {issue.complaintNumber}</p>
          )}
        </div>

        {actionError && (
          <div className="bg-red-100 text-red-600 p-3 rounded mb-4">{actionError}</div>
        )}

        {/* Photo */}
        <div className="mb-6">
          <img src={issue.photoUrl} alt={issue.category} className="w-full rounded-lg shadow-lg" />
        </div>

        {/* Description */}
        {issue.description && (
          <div className="mb-6 bg-white p-4 rounded-lg shadow">
            <h2 className="font-semibold mb-2">Description</h2>
            <p className="text-gray-700">{issue.description}</p>
          </div>
        )}

        {/* Map */}
        <div className="mb-6">
          <h2 className="font-semibold mb-2">Location</h2>
          <div className="h-64 rounded-lg overflow-hidden shadow">
            <MapContainer center={position} zoom={16} className="h-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={position} />
            </MapContainer>
          </div>
        </div>

        {/* Stats */}
        <div className="mb-6 bg-white p-4 rounded-lg shadow">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold">{issue.confirmationsCount || 0}</div>
              <div className="text-sm text-gray-600">Confirmations</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{issue.flagsCount || 0}</div>
              <div className="text-sm text-gray-600">Flags</div>
            </div>
            {issue.status === 'marked_fixed' && issue.votes && (
              <>
                <div>
                  <div className="text-2xl font-bold text-green-600">{issue.votes.fixed || 0}</div>
                  <div className="text-sm text-gray-600">Fixed Votes</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-red-600">{issue.votes.notFixed || 0}</div>
                  <div className="text-sm text-gray-600">Not Fixed Votes</div>
                </div>
              </>
            )}
            {issue.round > 1 && (
              <div>
                <div className="text-2xl font-bold">{issue.round}</div>
                <div className="text-sm text-gray-600">Round</div>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="font-semibold mb-4">Actions</h2>
          <div className="flex flex-wrap gap-3">
            {(issue.status === 'open' || issue.status === 'reopened') && (
              <>
                <button
                  onClick={handleConfirm}
                  disabled={actionLoading}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
                >
                  Confirm Issue ("Me Too")
                </button>
                <button
                  onClick={handleMarkFixed}
                  disabled={actionLoading}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:bg-gray-400"
                >
                  Mark as Fixed
                </button>
              </>
            )}

            {issue.status === 'marked_fixed' && (
              <>
                <button
                  onClick={() => handleVote(true)}
                  disabled={actionLoading}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:bg-gray-400"
                >
                  Vote: Fixed ✓
                </button>
                <button
                  onClick={() => handleVote(false)}
                  disabled={actionLoading}
                  className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:bg-gray-400"
                >
                  Vote: Not Fixed ✗
                </button>
              </>
            )}

            {issue.status === 'verified' && (
              <div className="text-green-600 font-semibold">✓ This issue has been verified as fixed!</div>
            )}

            <button
              onClick={handleShare}
              className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
            >
              Share on WhatsApp
            </button>

            <button
              onClick={handleFlag}
              disabled={actionLoading}
              className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700 disabled:bg-gray-400"
            >
              Flag Issue
            </button>

            <button
              onClick={handleDelete}
              disabled={actionLoading}
              className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:bg-gray-400"
            >
              Delete Issue
            </button>
          </div>
        </div>

        {/* Meta */}
        <div className="mt-6 text-sm text-gray-500 text-center">
          Created: {new Date(issue.createdAt).toLocaleString()}
        </div>
      </div>
    </div>
  );
}
