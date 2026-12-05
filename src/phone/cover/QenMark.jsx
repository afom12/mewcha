// The cover app's icon: a plain calendar page. Deliberately ordinary.
export default function QenMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="3" y="6" width="34" height="31" rx="7" fill="#1f5fb8" />
      <rect x="3" y="6" width="34" height="10" rx="7" fill="#14243b" />
      <rect x="3" y="12" width="34" height="4" fill="#14243b" />
      <rect x="11" y="2.5" width="3.5" height="8" rx="1.75" fill="#14243b" />
      <rect x="25.5" y="2.5" width="3.5" height="8" rx="1.75" fill="#14243b" />
      <text x="20" y="32" textAnchor="middle" fontSize="14" fontWeight="700" fill="#ffffff" fontFamily="Noto Sans Ethiopic, sans-serif">ቀን</text>
    </svg>
  )
}
