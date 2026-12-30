/** A picture in a frame. */
export const PictureIcon = ({ isFilled }: { isFilled: boolean }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="4" width="18" height="16" rx="2" fill={isFilled ? 'currentColor' : 'none'} />
    <path
      d="M4 17l5-5 4 4 3-3 4 4M15 8.5h.01"
      stroke={isFilled ? 'var(--color-paper-raised)' : 'currentColor'}
    />
  </svg>
)
