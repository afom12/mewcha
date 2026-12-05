// A neutral placeholder mark for the concept bank app (not the real bank's logo).
export default function BankMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#1F5C4D" />
      <path d="M16 6l9 5v2H7v-2l9-5zM9 15h3v8H9zm5.5 0h3v8h-3zM20 15h3v8h-3zM7 25h18v2H7z" fill="#ffffff" />
    </svg>
  )
}
