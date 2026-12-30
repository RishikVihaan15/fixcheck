const VARIANTS = {
  primary:   'bg-brand-700 hover:bg-brand-700/90 text-white',
  secondary: 'border border-gray-300 bg-white hover:bg-gray-50 text-gray-900',
  danger:    'bg-red-600 hover:bg-red-700 text-white',
  ghost:     'text-gray-600 hover:text-gray-900 underline-offset-2 hover:underline',
};

export default function Button({ variant = 'primary', className = '', children, ...props }) {
  return (
    <button
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-btn text-body font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
