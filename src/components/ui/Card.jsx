// Themed panel container: a flat moss surface with a thin border.
export default function Card({ className = '', children, ...props }) {
  return (
    <div
      className={`bg-panel border border-line rounded-xl ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
