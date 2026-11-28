// Kinly kavanoz logosu: zümrüt yuvarlak köşeli kare üzerinde.
export function KinlyLogo({ size = 96, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="kinly logosu"
    >
      <rect width="100" height="100" rx="22" fill="#1F4B3D" />
      <g transform="translate(50 50) scale(0.82) translate(-50 -50)">
        <rect x="32" y="16" width="36" height="10" rx="4" fill="#F47C9C" />
        <rect
          x="24"
          y="30"
          width="52"
          height="54"
          rx="14"
          fill="none"
          stroke="#E9F2EE"
          strokeWidth="6"
        />
        <path
          d="M50 72 C37 63 35 54 41 50 C45 47 50 50 50 53 C50 50 55 47 59 50 C65 54 63 63 50 72 Z"
          fill="#F47C9C"
        />
      </g>
    </svg>
  );
}
