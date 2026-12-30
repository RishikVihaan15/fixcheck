import { useState } from 'react';
import Button from './Button';

export default function SignInModal({ onSubmit, onClose }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Please enter your email address.');
      return;
    }
    // Basic format check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    onSubmit(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-card shadow-xl w-full max-w-sm p-6"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'modalPop 0.25s cubic-bezier(0.22,1,0.36,1) forwards' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📍</span>
            <span className="text-section font-bold text-gray-900">Sign in to FixCheck</span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <p className="text-label text-gray-500 mb-5">
          Enter your email to continue with Google sign-in.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="signin-email" className="block text-label font-medium text-gray-700 mb-1">
              Email address
            </label>
            <input
              id="signin-email"
              type="email"
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              placeholder="you@example.com"
              className={`w-full px-3 py-2.5 border rounded-btn text-body focus:outline-none focus:ring-2 focus:ring-brand-700
                ${error ? 'border-red-400 focus:ring-red-400' : 'border-gray-300'}`}
            />
            {error && (
              <p className="text-label text-red-600 mt-1" role="alert">{error}</p>
            )}
          </div>

          <Button type="submit" className="w-full justify-center py-2.5">
            Continue with Google →
          </Button>
        </form>

        <p className="text-label text-gray-400 text-center mt-4">
          We use Google to verify your identity. No password stored.
        </p>
      </div>

      <style>{`
        @keyframes modalPop {
          from { opacity: 0; transform: scale(0.95) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  );
}
