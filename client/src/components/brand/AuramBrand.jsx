const gradientId = (suffix) => `auram-gradient-${suffix}`;

export function AuramIcon({ className, variant = 'dark' }) {
  const gradient = variant === 'light'
    ? { from: '#9333EA', to: '#6366F1' }
    : { from: '#C084FC', to: '#818CF8' };
  const bg = variant === 'light' ? '#F5F4F0' : '#0D0D14';

  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="auram"
    >
      <defs>
        <linearGradient id={gradientId(variant)} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={gradient.from} />
          <stop offset="100%" stopColor={gradient.to} />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill={bg} />
      <g transform="translate(7,6)">
        <path
          d="M17 0 L34 36 L26 36 L21 25 L13 25 L8 36 L0 36 Z M17 8 L21 21 L13 21 Z"
          fill={`url(#${gradientId(variant)})`}
        />
        <rect x="15" y="27" width="4" height="9" fill={gradient.to} opacity="0.45" />
      </g>
    </svg>
  );
}

export function AuramWordmark({ className, variant = 'dark' }) {
  const gradient = variant === 'light'
    ? { from: '#9333EA', to: '#6366F1' }
    : { from: '#C084FC', to: '#818CF8' };
  const text = variant === 'light' ? '#1a1a2e' : '#FFFFFF';

  return (
    <svg
      className={className}
      viewBox="0 0 160 52"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="auram"
    >
      <defs>
        <linearGradient id={gradientId(`wordmark-${variant}`)} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={gradient.from} />
          <stop offset="100%" stopColor={gradient.to} />
        </linearGradient>
      </defs>
      <g transform="translate(4,6)">
        <path
          d="M20 0 L40 40 L30 40 L24 28 L16 28 L10 40 L0 40 Z M20 10 L25 24 L15 24 Z"
          fill={`url(#${gradientId(`wordmark-${variant}`)})`}
        />
        <rect x="18" y="30" width="4" height="10" fill={gradient.to} opacity="0.5" />
      </g>
      <text
        x="58"
        y="34"
        fontFamily="'Helvetica Neue', Arial, sans-serif"
        fontSize="28"
        fontWeight="300"
        fill={text}
        letterSpacing="6"
      >
        auram
      </text>
    </svg>
  );
}

