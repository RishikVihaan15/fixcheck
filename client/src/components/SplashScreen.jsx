import { useEffect, useState } from 'react';

export default function SplashScreen({ onDone }) {
  const [phase, setPhase] = useState('enter'); // enter → hold → exit

  useEffect(() => {
    // After 500ms entrance animation settles, hold for 4s, then fade out over 0.6s
    const holdTimer  = setTimeout(() => setPhase('exit'), 4500);
    const doneTimer  = setTimeout(onDone, 5100);
    return () => { clearTimeout(holdTimer); clearTimeout(doneTimer); };
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #1d4ed8 0%, #1e40af 50%, #1e3a8a 100%)',
        opacity: phase === 'exit' ? 0 : 1,
        transition: phase === 'exit' ? 'opacity 0.6s ease-in-out' : 'none',
      }}
    >
      {/* Decorative circles */}
      <div className="absolute top-0 left-0 w-72 h-72 rounded-full opacity-10"
        style={{ background: 'white', transform: 'translate(-40%, -40%)' }} />
      <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full opacity-10"
        style={{ background: 'white', transform: 'translate(40%, 40%)' }} />
      <div className="absolute top-1/2 left-0 w-48 h-48 rounded-full opacity-5"
        style={{ background: 'white', transform: 'translate(-50%, -50%)' }} />

      {/* Character + content */}
      <div
        style={{
          transform: phase === 'enter' ? 'translateY(0)' : 'translateY(0)',
          animation: 'splashRise 0.6s cubic-bezier(0.22,1,0.36,1) forwards',
        }}
        className="flex flex-col items-center px-8 text-center"
      >
        {/* SVG illustrated woman */}
        <div className="mb-6 drop-shadow-2xl" style={{ animation: 'splashFloat 3s ease-in-out infinite' }}>
          <svg width="180" height="260" viewBox="0 0 180 260" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Shadow */}
            <ellipse cx="90" cy="252" rx="45" ry="8" fill="black" fillOpacity="0.15"/>

            {/* Legs */}
            <rect x="68" y="190" width="18" height="55" rx="9" fill="#1a1a2e"/>
            <rect x="94" y="190" width="18" height="55" rx="9" fill="#1a1a2e"/>
            {/* Shoes */}
            <ellipse cx="77" cy="244" rx="13" ry="7" fill="#111"/>
            <ellipse cx="103" cy="244" rx="13" ry="7" fill="#111"/>

            {/* Skirt / body lower */}
            <path d="M58 155 Q70 200 90 200 Q110 200 122 155 Z" fill="#f472b6"/>

            {/* Body / blazer */}
            <rect x="60" y="115" width="60" height="65" rx="12" fill="#2563eb"/>
            {/* Blazer lapels */}
            <path d="M90 120 L75 138 L90 132 Z" fill="white" fillOpacity="0.9"/>
            <path d="M90 120 L105 138 L90 132 Z" fill="white" fillOpacity="0.9"/>
            {/* Blazer buttons */}
            <circle cx="90" cy="148" r="2.5" fill="white" fillOpacity="0.7"/>
            <circle cx="90" cy="158" r="2.5" fill="white" fillOpacity="0.7"/>

            {/* Left arm holding clipboard */}
            <rect x="30" y="118" width="32" height="15" rx="7" fill="#2563eb" transform="rotate(10 30 118)"/>
            <rect x="20" y="130" width="32" height="14" rx="7" fill="#2563eb" transform="rotate(25 20 130)"/>
            {/* Clipboard */}
            <rect x="8" y="148" width="38" height="48" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5"/>
            <rect x="22" y="143" width="10" height="8" rx="2" fill="#94a3b8"/>
            <line x1="14" y1="162" x2="40" y2="162" stroke="#cbd5e1" strokeWidth="1.5"/>
            <line x1="14" y1="170" x2="40" y2="170" stroke="#cbd5e1" strokeWidth="1.5"/>
            <line x1="14" y1="178" x2="32" y2="178" stroke="#cbd5e1" strokeWidth="1.5"/>
            {/* Checkmark on clipboard */}
            <path d="M16 158 L20 163 L28 154" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>

            {/* Right arm */}
            <rect x="118" y="118" width="30" height="14" rx="7" fill="#2563eb" transform="rotate(-8 118 118)"/>
            <rect x="128" y="128" width="26" height="13" rx="6.5" fill="#2563eb" transform="rotate(-18 128 128)"/>
            {/* Right hand */}
            <ellipse cx="150" cy="145" rx="8" ry="7" fill="#f9c784"/>

            {/* Neck */}
            <rect x="83" y="104" width="14" height="16" rx="7" fill="#f9c784"/>

            {/* Head */}
            <ellipse cx="90" cy="88" rx="30" ry="32" fill="#f9c784"/>

            {/* Hair — long dark flowing */}
            <path d="M62 78 Q55 50 70 30 Q80 15 90 12 Q100 15 110 30 Q125 50 118 78" fill="#1a0a00"/>
            <path d="M62 78 Q52 100 55 130 Q58 148 63 155" fill="#1a0a00"/>
            <path d="M118 78 Q128 100 125 130 Q122 148 117 155" fill="#1a0a00"/>
            {/* Hair parting highlight */}
            <path d="M90 12 Q88 30 87 50" stroke="#3d1a00" strokeWidth="1.5" strokeOpacity="0.4"/>

            {/* Face features */}
            {/* Eyebrows */}
            <path d="M76 76 Q82 72 88 75" stroke="#3d1a00" strokeWidth="2" strokeLinecap="round" fill="none"/>
            <path d="M92 75 Q98 72 104 76" stroke="#3d1a00" strokeWidth="2" strokeLinecap="round" fill="none"/>
            {/* Eyes */}
            <ellipse cx="82" cy="82" rx="5.5" ry="5" fill="white"/>
            <ellipse cx="98" cy="82" rx="5.5" ry="5" fill="white"/>
            <ellipse cx="83" cy="82.5" rx="3.5" ry="3.5" fill="#3d1a00"/>
            <ellipse cx="99" cy="82.5" rx="3.5" ry="3.5" fill="#3d1a00"/>
            <ellipse cx="84" cy="81.5" rx="1.2" ry="1.2" fill="white"/>
            <ellipse cx="100" cy="81.5" rx="1.2" ry="1.2" fill="white"/>
            {/* Lashes */}
            <path d="M77 78 L75 75 M79 77 L78 74 M81 77 L81 74" stroke="#1a0a00" strokeWidth="1" strokeLinecap="round"/>
            <path d="M93 77 L92 74 M95 77 L95 74 M97 77 L99 74 M103 78 L105 75" stroke="#1a0a00" strokeWidth="1" strokeLinecap="round"/>
            {/* Nose */}
            <path d="M89 86 Q90 92 93 90 Q96 90 97 86" stroke="#e8a96a" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            {/* Smile */}
            <path d="M82 97 Q90 104 98 97" stroke="#c0714a" strokeWidth="2" strokeLinecap="round" fill="none"/>
            {/* Lips */}
            <path d="M84 97 Q90 101 96 97 Q90 100 84 97Z" fill="#e07070" fillOpacity="0.7"/>
            {/* Earrings */}
            <circle cx="61" cy="90" r="3" fill="#fbbf24"/>
            <circle cx="61" cy="96" r="2" fill="#fbbf24"/>
            <circle cx="119" cy="90" r="3" fill="#fbbf24"/>
            <circle cx="119" cy="96" r="2" fill="#fbbf24"/>

            {/* FixCheck badge on blazer */}
            <rect x="92" y="122" width="24" height="13" rx="3" fill="#fbbf24"/>
            <text x="104" y="132" textAnchor="middle" fontSize="6" fontWeight="bold" fill="#1e3a8a">FIX✓</text>
          </svg>
        </div>

        {/* Logo */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg">
            <span className="text-2xl">📍</span>
          </div>
          <span className="text-4xl font-bold text-white tracking-tight">FixCheck</span>
        </div>

        {/* Tagline with staggered word animation */}
        <p className="text-white text-xl font-medium tracking-wide mb-2"
          style={{ animation: 'splashFadeUp 0.5s 0.3s ease-out both' }}>
          Report it. Fix it. Verify it.
        </p>
        <p className="text-blue-200 text-sm"
          style={{ animation: 'splashFadeUp 0.5s 0.5s ease-out both' }}>
          Your city. Your voice.
        </p>

        {/* Loading dots */}
        <div className="flex gap-2 mt-10" style={{ animation: 'splashFadeUp 0.5s 0.7s ease-out both' }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 bg-white rounded-full"
              style={{ animation: `splashDot 1.2s ${i * 0.2}s ease-in-out infinite` }}
            />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes splashRise {
          from { opacity: 0; transform: translateY(32px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes splashFadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes splashFloat {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-10px); }
        }
        @keyframes splashDot {
          0%, 100% { transform: scaleY(1); opacity: 0.5; }
          50%       { transform: scaleY(1.6); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
