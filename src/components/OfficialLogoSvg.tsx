export function OfficialLogoSvg({
  size = 46,
  showWordmark = true,
}: {
  size?: number;
  showWordmark?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={showWordmark ? '0 0 120 120' : '8 8 104 88'}
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Yasheikh Express Official Logo"
      style={{ display: 'block', margin: '0 auto' }}
    >
      <rect width="120" height="120" rx="14" fill="#0A3678" />
      <circle
        cx="60"
        cy="54"
        r="36"
        fill="none"
        stroke="#F37A16"
        strokeWidth="5"
      />
      <polygon
        points="34,18 48,18 60,40 72,18 86,18 66,52 54,52"
        fill="#F37A16"
      />
      <rect x="44" y="52" width="32" height="24" rx="4" fill="#F37A16" />
      <path
        d="M51,52 C51,44 69,44 69,52"
        fill="none"
        stroke="#0A3678"
        strokeWidth="3.5"
      />
      <path
        d="M20,84 L34,84 L38,79 L48,79 L51,84 L54,84 L54,88 L20,88 Z"
        fill="#F37A16"
      />
      <polygon
        points="60,76 70,84 68,84 68,90 52,90 52,84 50,84"
        fill="#F37A16"
      />
      <rect x="78" y="75" width="12" height="18" rx="2" fill="#F37A16" />
      <circle cx="84" cy="90" r="1.3" fill="#0A3678" />
      {showWordmark && (
        <>
          <rect
            x="12"
            y="96"
            width="96"
            height="18"
            rx="3"
            fill="#06234F"
            stroke="#F37A16"
            strokeWidth="1.5"
          />
          <text
            x="60"
            y="108"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="8.5"
            fontWeight="900"
            fontFamily="Arial, sans-serif"
          >
            YASHEIKH EXPRESS
          </text>
        </>
      )}
    </svg>
  );
}
