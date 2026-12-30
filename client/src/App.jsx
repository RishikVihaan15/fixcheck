import { useState, useCallback } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import ReportPage from './pages/ReportPage';
import IssuePage from './pages/IssuePage';
import SplashScreen from './components/SplashScreen';

function BottomBar() {
  const loc = useLocation();
  const active = (path) => loc.pathname === path ? 'text-brand-700 font-semibold' : 'text-gray-500';
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 flex items-center justify-around h-16 md:hidden">
      <Link to="/" className={`flex flex-col items-center gap-0.5 text-label ${active('/')}`}>
        <span className="text-xl">📍</span>
        <span>Nearby</span>
      </Link>
      <Link
        to="/report"
        className="flex flex-col items-center gap-0.5 bg-brand-700 text-white rounded-full w-14 h-14 justify-center shadow-lg -mt-5 text-label font-semibold"
      >
        <span className="text-2xl">+</span>
      </Link>
      <Link to="/report" className={`flex flex-col items-center gap-0.5 text-label ${active('/report')}`}>
        <span className="text-xl">📝</span>
        <span>Report</span>
      </Link>
    </nav>
  );
}

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashDone = useCallback(() => setShowSplash(false), []);

  return (
    <AuthProvider>
      {showSplash && <SplashScreen onDone={handleSplashDone} />}
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/report" element={<ReportPage />} />
          <Route path="/issues/:id" element={<IssuePage />} />
        </Routes>
        <BottomBar />
      </div>
    </AuthProvider>
  );
}

export default App;
