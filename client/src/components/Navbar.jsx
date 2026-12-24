import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, signIn, signOut, devMode } = useAuth();

  return (
    <nav className="bg-blue-600 text-white shadow-md">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold">
          FixCheck
        </Link>
        <div className="flex items-center gap-4">
          <Link to="/" className="hover:text-blue-200">
            Nearby
          </Link>
          <Link to="/report" className="hover:text-blue-200">
            Report Issue
          </Link>
          {user ? (
            <div className="flex items-center gap-2">
              <span className="text-sm">
                {user.name} {devMode && '(Dev)'}
              </span>
              <button
                onClick={signOut}
                className="text-sm bg-blue-700 hover:bg-blue-800 px-3 py-1 rounded"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={signIn}
              className="text-sm bg-blue-700 hover:bg-blue-800 px-3 py-1 rounded"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
