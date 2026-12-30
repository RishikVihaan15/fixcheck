export default function Dialog({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-card shadow-xl max-w-sm w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {title && <h2 className="text-section font-semibold mb-3">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
