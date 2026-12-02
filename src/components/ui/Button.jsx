// Themed button with a few visual variants.
//   variant: 'gold' (primary) | 'blood' (danger) | 'ghost' (subtle) | 'panel'
// Colors come from the palette in src/index.css; every variant is a 44px target.
const VARIANTS = {
  gold: 'bg-gold text-ink hover:bg-gold-bright',
  blood: 'bg-blood text-parchment border border-blood hover:brightness-110',
  ghost:
    'bg-transparent text-parchment border border-line-strong hover:border-gold hover:text-gold',
  panel: 'bg-panel-2 text-parchment border border-line-strong hover:border-gold',
}

export default function Button({
  variant = 'gold',
  className = '',
  children,
  ...props
}) {
  return (
    <button
      className={`min-h-11 rounded-lg font-semibold px-3 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
