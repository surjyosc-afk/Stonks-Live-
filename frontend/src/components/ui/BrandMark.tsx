export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="5"
        fill="#0B1220"
        stroke="#25364A"
        strokeWidth="1.2"
      />
      {/* Three ascending stepped bars forming the STONKS trajectory motif */}
      <rect x="6" y="17" width="4" height="5" rx="1" fill="#8E9AAA" />
      <rect x="12" y="12" width="4" height="10" rx="1" fill="#B9E9FA" />
      <rect x="18" y="6" width="4" height="16" rx="1" fill="#55C7F2" />
    </svg>
  );
}
