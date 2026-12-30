const CONFIG = {
  open:         { label: 'Open',         bg: 'bg-red-100',    text: 'text-red-800',    icon: '🔴' },
  marked_fixed: { label: 'Marked fixed', bg: 'bg-yellow-100', text: 'text-yellow-800', icon: '🟡' },
  verified:     { label: 'Verified',     bg: 'bg-green-100',  text: 'text-green-800',  icon: '🟢' },
  reopened:     { label: 'Reopened',     bg: 'bg-orange-100', text: 'text-orange-800', icon: '🟠' },
};

export default function StatusBadge({ status, className = '' }) {
  const c = CONFIG[status] ?? { label: status, bg: 'bg-gray-100', text: 'text-gray-800', icon: '⚪' };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-btn text-label font-medium ${c.bg} ${c.text} ${className}`}>
      <span aria-hidden="true">{c.icon}</span>
      {c.label}
    </span>
  );
}
