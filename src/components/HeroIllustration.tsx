export function HeroIllustration() {
  return (
    <div className="w-full max-w-[440px] mx-auto lg:ml-auto lg:mr-0">
      <svg
        viewBox="0 0 460 320"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Illustration of an open doorway revealing a sunlit path toward a rising sun"
        className="w-full h-auto"
      >
        {/* Soft background frame */}
        <rect
          x="10"
          y="10"
          width="440"
          height="300"
          rx="20"
          fill="#E3EFE9"
          stroke="#DCE3DE"
          strokeWidth="1.5"
        />

        {/* Subtle horizon bands */}
        <path
          d="M26 242 C110 218, 350 218, 434 242 L434 294 C434 300, 429 304, 424 304 L36 304 C31 304, 26 300, 26 294 Z"
          fill="#CFE3D9"
        />

        {/* Architectural doorway outer arch */}
        <path
          d="M126 254 L126 112 C126 60, 173 34, 230 34 C287 34, 334 60, 334 112 L334 254 Z"
          fill="#17302A"
        />

        {/* Doorway inner cream sky */}
        <path
          d="M150 254 L150 118 C150 78, 186 56, 230 56 C274 56, 310 78, 310 118 L310 254 Z"
          fill="#F6F7F3"
        />

        {/* Rising sun rays */}
        <g stroke="#F0A22E" strokeWidth="2.5" strokeLinecap="round" opacity="0.78">
          <line x1="230" y1="74" x2="230" y2="88" />
          <line x1="186" y1="89" x2="195" y2="100" />
          <line x1="274" y1="89" x2="265" y2="100" />
          <line x1="166" y1="122" x2="179" y2="126" />
          <line x1="294" y1="122" x2="281" y2="126" />
        </g>

        {/* Rising sun */}
        <circle cx="230" cy="140" r="36" fill="#F0A22E" />
        <circle cx="230" cy="140" r="46" stroke="#F0A22E" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.55" />

        {/* Distant hills inside doorway */}
        <path
          d="M150 174 C180 156, 206 164, 234 156 C262 148, 286 160, 310 172 L310 254 L150 254 Z"
          fill="#0B6B55"
        />
        <path
          d="M150 198 C190 184, 230 196, 310 186 L310 254 L150 254 Z"
          fill="#17302A"
          opacity="0.32"
        />

        {/* Open door panel swung inward on the left */}
        <path
          d="M150 118 L184 128 L184 246 L150 254 Z"
          fill="#0B6B55"
          stroke="#17302A"
          strokeWidth="1.5"
        />
        <circle cx="176" cy="188" r="3" fill="#F0A22E" />

        {/* Winding path emerging from threshold */}
        <path
          d="M214 254 C216 226, 224 202, 230 174 C236 202, 246 226, 254 254 C272 276, 310 288, 344 304 L132 304 C172 288, 204 276, 214 254 Z"
          fill="#F6F7F3"
          stroke="#0B6B55"
          strokeWidth="1.5"
        />
        <path
          d="M230 178 C230 215, 222 252, 210 304"
          stroke="#F0A22E"
          strokeWidth="2"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />

        {/* Minimal architectural step / threshold */}
        <rect x="116" y="252" width="228" height="10" rx="4" fill="#0B6B55" />

        {/* Subtle botanical accents beside doorway */}
        <path
          d="M78 254 C78 228, 92 214, 108 214 C108 238, 96 254, 78 254 Z"
          fill="#0B6B55"
          opacity="0.85"
        />
        <path
          d="M382 254 C382 232, 368 218, 354 218 C354 240, 366 254, 382 254 Z"
          fill="#0B6B55"
          opacity="0.85"
        />
        <circle cx="388" cy="72" r="6" fill="#F0A22E" opacity="0.85" />
      </svg>
    </div>
  );
}
