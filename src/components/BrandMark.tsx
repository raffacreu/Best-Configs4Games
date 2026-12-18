type Props = {
  className?: string;
  size?: number;
};

/** Gauge + “4” mark — brand lockup for Best Configs4Games. */
export function BrandMark({ className = "", size = 56 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="30" stroke="currentColor" strokeWidth="2.5" opacity="0.35" />
      <path
        d="M12 40 A22 22 0 0 1 52 40"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d="M32 34 L46 18"
        stroke="var(--accent)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="34" r="4.5" fill="var(--accent)" />
      <text
        x="32"
        y="52"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="var(--font-display), sans-serif"
        fontSize="16"
        fontWeight="700"
        letterSpacing="0.02em"
      >
        4
      </text>
    </svg>
  );
}
