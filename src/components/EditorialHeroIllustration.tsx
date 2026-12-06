import React from 'react';

/**
 * Warm illustrated parent cradling toddler motif styled for the Home hero split:
 * soft sage aura, warm cream knitwear, and Forest/Fresh Green botanical leaves.
 */
export const EditorialHeroIllustration: React.FC = () => {
  return (
    <svg
      viewBox="0 0 210 232"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full max-w-[184px] select-none"
      aria-hidden="true"
    >
      {/* Soft Sage organic backdrop halo */}
      <ellipse cx="114" cy="126" rx="84" ry="92" fill="#E8F2EB" />
      <circle cx="156" cy="52" r="24" fill="#F2F7F4" />

      {/* Subtle botanical leaves framing the back */}
      <path
        d="M36 184C30 156 44 132 68 124C66 150 54 174 36 184Z"
        fill="#72B889"
        fillOpacity="0.45"
      />
      <path
        d="M180 176C188 148 176 122 152 114C152 140 164 166 180 176Z"
        fill="#246B4B"
        fillOpacity="0.22"
      />

      {/* Parent hair back */}
      <path
        d="M78 72C76 40 98 20 128 22C156 24 176 46 174 84C172 118 164 148 156 168H80C76 136 80 100 78 72Z"
        fill="#4A2E1F"
      />

      {/* Parent cream shoulder & arm cradling toddler */}
      <path
        d="M52 216C54 168 80 144 118 144C154 144 180 170 184 216H52Z"
        fill="#F4E2C1"
      />
      <path
        d="M70 188C84 172 108 166 134 172C148 175 156 186 150 198C144 210 112 216 84 210C70 206 64 196 70 188Z"
        fill="#EDD3A7"
      />

      {/* Parent head tilted gently toward baby */}
      <ellipse cx="122" cy="76" rx="28" ry="31" fill="#E5AE87" />
      {/* Warm blush */}
      <ellipse cx="109" cy="84" rx="6" ry="3.5" fill="#DF8F70" fillOpacity="0.45" />
      {/* Soft closed eyes & serene smile */}
      <path d="M104 75C107 78 112 78 115 75" stroke="#26332D" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M126 75C129 78 134 78 137 75" stroke="#26332D" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M114 91C118 94.5 124 94.5 128 91" stroke="#26332D" strokeWidth="2" strokeLinecap="round" />
      {/* Hair sweep */}
      <path
        d="M92 70C95 46 114 34 136 38C152 41 160 54 156 72C146 56 130 50 114 54C102 57 96 63 92 70Z"
        fill="#3B2316"
      />

      {/* Toddler nestled in arms */}
      <path
        d="M66 216C68 182 86 164 108 164C130 164 146 182 148 216H66Z"
        fill="#FAFBF9"
      />
      <circle cx="104" cy="134" r="23" fill="#F0C19B" />
      {/* Baby cheek blush */}
      <ellipse cx="92" cy="140" rx="4.5" ry="2.8" fill="#E28F72" fillOpacity="0.48" />
      <ellipse cx="116" cy="140" rx="4.5" ry="2.8" fill="#E28F72" fillOpacity="0.48" />
      {/* Baby peaceful expression */}
      <path d="M93 133C95.5 135.5 99.5 135.5 102 133" stroke="#26332D" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M107 133C109.5 135.5 113.5 135.5 116 133" stroke="#26332D" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M101 144C103.5 146.2 106.5 146.2 109 144" stroke="#26332D" strokeWidth="1.8" strokeLinecap="round" />
      {/* Soft baby hair curl */}
      <path
        d="M84 126C86 114 96 108 106 109C116 110 124 116 126 126C118 119 110 117 102 118C94 119 88 122 84 126Z"
        fill="#5D3A26"
      />

      {/* Small Forest Green Tendly leaf shield floating gently above */}
      <g transform="translate(150 28)">
        <rect x="0" y="0" width="36" height="36" rx="12" fill="#246B4B" />
        <circle cx="18" cy="11" r="2.7" fill="#FFFFFF" />
        <path d="M17.7 26C17.7 19.8 13.8 15.8 8.8 14.8C9.2 20.5 12.8 24.8 17.7 26Z" fill="#FFFFFF" fillOpacity="0.88" />
        <path d="M18.3 26C18.3 19.8 22.2 15.8 27.2 14.8C26.8 20.5 23.2 24.8 18.3 26Z" fill="#FFFFFF" />
      </g>
    </svg>
  );
};
