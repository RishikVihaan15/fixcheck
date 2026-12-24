import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const DEV_MODE = import.meta.env.DEV && !GOOGLE_CLIENT_ID;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [idToken, setIdToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // In dev mode without Google OAuth, auto-login
    if (DEV_MODE) {
      setUser({ name: 'Dev User' });
      setIdToken('dev-token');
      setLoading(false);
      return;
    }

    // Initialize Google Identity Services
    if (GOOGLE_CLIENT_ID && window.google) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
      });
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, []);

  const handleCredentialResponse = (response) => {
    const credential = response.credential;
    setIdToken(credential);

    // Decode JWT to get user info (without verifying - server will verify)
    try {
      const payload = JSON.parse(atob(credential.split('.')[1]));
      setUser({ name: payload.name, email: payload.email, picture: payload.picture });
    } catch (err) {
      console.error('Failed to decode token', err);
    }
  };

  const signIn = () => {
    if (DEV_MODE) {
      setUser({ name: 'Dev User' });
      setIdToken('dev-token');
      return;
    }

    if (window.google) {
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
