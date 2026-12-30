import { createContext, useContext, useState, useEffect } from 'react';
import SignInModal from '../components/SignInModal';

const AuthContext = createContext(null);

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const DEV_MODE = import.meta.env.DEV && !GOOGLE_CLIENT_ID;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [idToken, setIdToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!DEV_MODE && GOOGLE_CLIENT_ID && window.google) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
      });
    }
  }, []);

  const handleCredentialResponse = (response) => {
    const credential = response.credential;
    setIdToken(credential);
    try {
      const payload = JSON.parse(atob(credential.split('.')[1]));
      setUser({ name: payload.name, email: payload.email, picture: payload.picture });
    } catch (err) {
      console.error('Failed to decode token', err);
    }
    setModalOpen(false);
  };

  // Always show the email modal first
  const signIn = () => setModalOpen(true);

  // Called when user submits email in the modal
  const handleEmailSubmit = (email) => {
    setModalOpen(false);
    if (DEV_MODE) {
      // Dev: use the entered email as identity, no Google needed
      setUser({ name: email, email });
      setIdToken('dev-token');
      return;
    }
    if (window.google) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
        login_hint: email,
      });
      window.google.accounts.id.prompt();
    }
  };

  const signOut = () => {
    setUser(null);
    setIdToken(null);
    if (!DEV_MODE && window.google) {
      window.google.accounts.id.disableAutoSelect();
    }
  };

  return (
    <AuthContext.Provider value={{ user, idToken, loading, signIn, signOut, devMode: DEV_MODE }}>
      {children}
      {modalOpen && (
        <SignInModal
          onSubmit={handleEmailSubmit}
          onClose={() => setModalOpen(false)}
        />
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
