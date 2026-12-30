import { useEffect } from 'react';

export default function Toast({ message, type = 'error', onDismiss }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 4000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  const styles = type === 'success'
    ? 'bg-green-50 border-green-400 text-green-800'
    : 'bg-red-50 border-red-400 text-red-800';

  return (
    <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 max-w-sm w-full mx-4 border rounded-card px-4 py-3 shadow-card flex items-center justify-between gap-3 ${styles}`}>
      <span className="text-label">{message}</span>
      <button onClick={onDismiss} className="shrink-0 text-current opacity-60 hover:opacity-100" aria-label="Dismiss">✕</button>
    </div>
  );
}
