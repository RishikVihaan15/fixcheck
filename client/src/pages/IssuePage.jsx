import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../context/AuthContext';
import { getIssue, confirmIssue, markFixed, voteOnFix, flagIssue, deleteIssue } from '../lib/api';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import Toast from '../components/Toast';
import Dialog from '../components/Dialog';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl: markerIcon2x, iconUrl: markerIcon, shadowUrl: markerShadow });

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const VOTE_THRESHOLD = 3;

const STATUS_STEPS = ['open', 'marked_fixed', 'verified'];
const STEP_LABELS = { open: 'Reported', marked_fixed: 'Marked fixed', verified: 'Verified', reopened: 'Reopened' };

function Timeline({ status, round }) {
  const steps = status === 'reopened'
    ? ['open', 'marked_fixed', 'reopened']
    : STATUS_STEPS;

  const currentIdx = steps.indexOf(status === 'reopened' ? 'reopened' : status);

  return (
    <div className="flex items-center gap-0 mb-6">
      {steps.map((step, i) => {
        const done = i <= currentIdx;
        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            <div className={`flex flex-col items-center`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-label font-semibold border-2 transition-colors
                ${done ? 'bg-brand-700 border-brand-700 text-white' : 'bg-white border-gray-300 text-gray-400'}`}>
                {done ? '✓' : i + 1}
              </div>
              <span className={`text-label mt-1 text-center ${done ? 'text-brand-700 font-medium' : 'text-gray-400'}`}>
                {STEP_LABELS[step]}
                {step === 'reopened' && round > 1 ? ` (R${round})` : ''}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mb-5 mx-1 ${i < currentIdx ? 'bg-brand-700' : 'bg-gray-200'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function VoteProgress({ votes, threshold }) {
  const fixedPct = Math.min(100, Math.round((votes.fixed / threshold) * 100));
  const notFixedPct = Math.min(100, Math.round((votes.notFixed / threshold) * 100));
  return (
    <div className="space-y-2 mt-3">
      <div>
        <div className="flex justify-between text-label mb-0.5">
          <span className="text-green-700 font-medium">Fixed</span>
          <span className="text-green-700">{votes.fixed} of {threshold} needed</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${fixedPct}%` }} />
        </div>
      </div>
      <div>
        <div className="flex justify-between text-label mb-0.5">
          <span className="text-red-700 font-medium">Not fixed</span>
          <span className="text-red-700">{votes.notFixed} of {threshold} needed</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full bg-red-500 rounded-full transition-all" style={{ width: `${notFixedPct}%` }} />
        </div>
      </div>
      <p className="text-label text-gray-500">First side to reach {threshold} votes with a majority decides the result.</p>
    </div>
  );
}

export default function IssuePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, idToken, signIn } = useAuth();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null); // { message, type }
  const [menuOpen, setMenuOpen] = useState(false);

  // Dialog states
  const [flagDialog, setFlagDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [flagReason, setFlagReason] = useState('');

  const showToast = (message, type = 'error') => setToast({ message, type });

  const fetchIssue = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    try {
      const data = await getIssue(id);
      setIssue(data);
    } catch (err) {
      setPageError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchIssue(); }, [fetchIssue]);

  const withAuth = (fn) => (...args) => {
    if (!user) { signIn(); return; }
    return fn(...args);
  };

  const handleConfirm = withAuth(async () => {
    setActionLoading(true);
    try {
      await confirmIssue(id, idToken);
      await fetchIssue();
      showToast('Confirmation recorded.', 'success');
    } catch (err) {
      showToast(err.message);
    } finally {
      setActionLoading(false);
    }
  });

  const handleMarkFixed = withAuth(async () => {
    setActionLoading(true);
    try {
      await markFixed(id, idToken);
      await fetchIssue();
      showToast('Marked as fixed — voting is now open.', 'success');
    } catch (err) {
      showToast(err.message);
    } finally {
      setActionLoading(false);
    }
  });

  const handleVote = withAuth(async (fixed) => {
    setActionLoading(true);
    try {
      await voteOnFix(id, fixed, idToken);
      await fetchIssue();
      showToast('Vote recorded.', 'success');
    } catch (err) {
      showToast(err.message);
    } finally {
      setActionLoading(false);
    }
  });

  const handleFlagSubmit = withAuth(async () => {
    setFlagDialog(false);
    setActionLoading(true);
    try {
      await flagIssue(id, flagReason, idToken);
      setFlagReason('');
      await fetchIssue();
      showToast('Issue flagged.', 'success');
    } catch (err) {
      showToast(err.message);
    } finally {
      setActionLoading(false);
    }
  });

  const handleDelete = withAuth(async () => {
    setDeleteDialog(false);
    setActionLoading(true);
    try {
      await deleteIssue(id, idToken);
      navigate('/');
    } catch (err) {
      showToast(err.message);
      setActionLoading(false);
    }
  });

  const handleShare = () => {
    const shareUrl = `${API_BASE}/i/${id}`;
    const text = `Check out this civic issue: ${issue.category}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + shareUrl)}`, '_blank');
    setMenuOpen(false);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-4 animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-64 bg-gray-200 rounded-card" />
          <div className="h-32 bg-gray-200 rounded-card" />
        </div>
      </div>
    );
  }

  if (pageError || !issue) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-300 text-red-800 p-4 rounded-card">{pageError || 'Issue not found'}</div>
      </div>
    );
  }

  const position = [issue.location.coordinates[1], issue.location.coordinates[0]];
  const isOpen = issue.status === 'open' || issue.status === 'reopened';
  const isMarkedFixed = issue.status === 'marked_fixed';
  const isVerified = issue.status === 'verified';

  return (
    <div className="container mx-auto px-4 py-6 pb-28 max-w-4xl">
      {toast && <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}

      {/* Flag dialog */}
      {flagDialog && (
        <Dialog title="Flag this issue" onClose={() => setFlagDialog(false)}>
          <p className="text-label text-gray-600 mb-3">Flagging marks this report as potentially inaccurate or spam.</p>
          <textarea
            value={flagReason}
            onChange={(e) => setFlagReason(e.target.value)}
            className="w-full border rounded-btn px-3 py-2 text-label mb-4"
            rows="3"
            placeholder="Reason (optional)"
          />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setFlagDialog(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleFlagSubmit}>Flag</Button>
          </div>
        </Dialog>
      )}

      {/* Delete dialog */}
      {deleteDialog && (
        <Dialog title="Delete this issue?" onClose={() => setDeleteDialog(false)}>
          <p className="text-body text-gray-600 mb-5">This cannot be undone. All confirmations, votes and flags will be removed.</p>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setDeleteDialog(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete}>Delete</Button>
          </div>
        </Dialog>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-4 gap-4">
        <div>
          <h1 className="text-page capitalize">{issue.category}</h1>
          {issue.complaintNumber && (
            <p className="text-label text-gray-500 mt-0.5">Complaint #{issue.complaintNumber}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <StatusBadge status={issue.status} />
          {/* Secondary menu */}
          <div className="relative">
            <Button variant="secondary" onClick={() => setMenuOpen((o) => !o)} aria-label="More actions" className="px-2">
              ⋯
            </Button>
            {menuOpen && (
              <div className="absolute right-0 mt-1 w-44 bg-white border rounded-card shadow-card z-10 py-1 text-label">
                <button onClick={handleShare} className="w-full text-left px-4 py-2 hover:bg-gray-50">Share on WhatsApp</button>
                {user && (
                  <button onClick={() => { setMenuOpen(false); setFlagDialog(true); }} className="w-full text-left px-4 py-2 hover:bg-gray-50">Flag issue</button>
                )}
                {issue.canDelete && (
                  <button onClick={() => { setMenuOpen(false); setDeleteDialog(true); }} className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50">Delete issue</button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Timeline */}
      <Timeline status={issue.status} round={issue.round} />

      {/* Photo */}
      <div className="mb-6">
        <img src={issue.photoUrl} alt={issue.category} className="w-full rounded-card shadow-card object-cover max-h-96" />
      </div>

      {/* Description */}
      {issue.description && (
        <div className="mb-6 bg-white p-4 rounded-card shadow-card">
          <h2 className="text-section mb-1">Description</h2>
          <p className="text-body text-gray-700">{issue.description}</p>
        </div>
      )}

      {/* Stats */}
      <div className="mb-6 bg-white p-4 rounded-card shadow-card">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold">{issue.confirmationsCount ?? 0}</div>
            <div className="text-label text-gray-500">Confirmations</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{issue.flagsCount ?? 0}</div>
            <div className="text-label text-gray-500">Flags</div>
          </div>
          {issue.round > 1 && (
            <div>
              <div className="text-2xl font-bold">{issue.round}</div>
              <div className="text-label text-gray-500">Round</div>
            </div>
          )}
        </div>

        {isMarkedFixed && issue.votes && (
          <VoteProgress votes={issue.votes} threshold={VOTE_THRESHOLD} />
        )}
      </div>

      {/* Primary actions — inline, near the content */}
      <div className="bg-white p-5 rounded-card shadow-card">
        <h2 className="text-section mb-3">Actions</h2>

        {isOpen && (
          <div className="flex flex-wrap gap-3">
            <Button onClick={handleConfirm} disabled={actionLoading}>
              👍 Confirm ("Me too")
            </Button>
            <Button variant="secondary" onClick={handleMarkFixed} disabled={actionLoading}>
              Mark as Fixed
            </Button>
          </div>
        )}

        {isMarkedFixed && (
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => handleVote(true)} disabled={actionLoading} className="bg-green-700 hover:bg-green-800">
              ✓ Fixed
            </Button>
            <Button variant="danger" onClick={() => handleVote(false)} disabled={actionLoading}>
              ✗ Not Fixed
            </Button>
          </div>
        )}

        {isVerified && (
          <div className="flex items-center gap-2 text-green-700 font-medium">
            <span>✓</span>
            <span>This issue has been verified as fixed.</span>
          </div>
        )}
      </div>

      {/* Map */}
      <div className="mt-6">
        <h2 className="text-section mb-2">Location</h2>
        <div className="h-64 rounded-card overflow-hidden shadow-card">
          <MapContainer center={position} zoom={16} className="h-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={position} />
          </MapContainer>
        </div>
      </div>

      <div className="mt-4 text-label text-gray-400 text-center">
        Reported {new Date(issue.createdAt).toLocaleString()}
      </div>
    </div>
  );
}
