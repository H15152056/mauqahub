interface HZLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 30,
  md: 36,
  lg: 48,
} as const;

export function HZLogo({ size = 'md', className = '' }: HZLogoProps) {
  const px = SIZE_MAP[size];

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="15" fill="#0B6B55" />
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="13"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
      {/* Connected H and Z geometric monogram */}
      <path
        d="M15 47V17M15 32H31M31 17V32M31 17H49L31 47H49"
        stroke="#FFFFFF"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Orange accent representing rising opportunity */}
      <circle cx="49" cy="17" r="4.2" fill="#F0A22E" />
    </svg>
  );
}
