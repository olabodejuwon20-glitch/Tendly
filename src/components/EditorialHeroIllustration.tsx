import React from 'react';

/**
 * Warm illustrated family & botanical motif matching the Tendly brand sheet:
 * Soft Sage organic wash, warm cream attire, Forest Green (#246B4B) & Fresh Green (#72B889)
 * foliage, and a Forest Green Tendly guide book with the white sprout mark.
 */
export const EditorialHeroIllustration: React.FC = () => {
  return (
    <svg
      viewBox="0 0 228 164"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-36 w-48 select-none"
      aria-hidden="true"
    >
      {/* Soft Sage organic backdrop */}
      <path
        d="M28 122C20 82 44 38 92 26C140 14 196 34 206 78C214 114 188 148 134 150C80 152 36 154 28 122Z"
        fill="#E8F2EB"
      />

      {/* Corner botanical leaves */}
      <path
        d="M18 134C14 110 26 88 46 82C46 106 36 126 18 134Z"
        fill="#72B889"
        fillOpacity="0.65"
      />
      <path
        d="M34 138C30 118 42 102 60 98C58 118 48 132 34 138Z"
        fill="#246B4B"
        fillOpacity="0.85"
      />
      <path
        d="M208 134C212 110 200 88 180 82C180 106 190 126 208 134Z"
        fill="#72B889"
        fillOpacity="0.65"
      />
      <path
        d="M192 138C196 118 184 102 166 98C168 118 178 132 192 138Z"
        fill="#246B4B"
        fillOpacity="0.85"
      />

      {/* Left Parent (warm cream shirt) */}
      <path
        d="M44 140C46 108 60 94 78 94C96 94 108 108 110 140H44Z"
        fill="#F4E2C1"
      />
      <circle cx="77" cy="69" r="16" fill="#C98A5B" />
      <path
        d="M61 67C61 55 68 48 78 48C88 48 94 56 93 67C88 60 82 58 75 59C68 60 64 63 61 67Z"
        fill="#26332D"
      />
      {/* Gentle smile */}
      <path d="M73 74C75 76.5 79 76.5 81 74" stroke="#26332D" strokeWidth="1.6" strokeLinecap="round" />

      {/* Right Parent (warm golden-cream shirt) */}
      <path
        d="M118 140C120 108 132 94 150 94C168 94 182 108 184 140H118Z"
        fill="#F7DFAC"
      />
      {/* Curly hair halo */}
      <circle cx="151" cy="64" r="19" fill="#26332D" />
      <circle cx="136" cy="70" r="7" fill="#26332D" />
      <circle cx="166" cy="70" r="7" fill="#26332D" />
      <circle cx="151" cy="69" r="15" fill="#B67649" />
      <path d="M147 74C149 76.5 153 76.5 155 74" stroke="#26332D" strokeWidth="1.6" strokeLinecap="round" />

      {/* Toddler centered in front */}
      <path
        d="M92 140C93 122 102 112 114 112C126 112 135 122 136 140H92Z"
        fill="#F9ECD1"
      />
      <circle cx="104" cy="90" r="5.5" fill="#26332D" />
      <circle cx="124" cy="90" r="5.5" fill="#26332D" />
      <circle cx="114" cy="96" r="12" fill="#C48354" />
      <path
        d="M102 95C103 86 108 82 114 82C120 82 125 86 126 95C121 90 117 89 114 89C110 89 106 91 102 95Z"
        fill="#26332D"
      />
      <path d="M110.5 100.5C112.5 102.5 115.5 102.5 117.5 100.5" stroke="#26332D" strokeWidth="1.5" strokeLinecap="round" />

      {/* Forest Green Tendly Guide Book held open */}
      <path d="M74 116L114 123V150L74 143V116Z" fill="#246B4B" />
      <path d="M154 116L114 123V150L154 143V116Z" fill="#2D7E59" />
      <path d="M113 123H115V150H113V123Z" fill="#1B5239" />

      {/* White Tendly sprout emblem on book cover */}
      <circle cx="114" cy="130" r="2.2" fill="#FFFFFF" />
      <path d="M113.7 141C113.7 135.5 110.5 133 106.5 132.5C107 137 109.8 140 113.7 141Z" fill="#FFFFFF" fillOpacity="0.9" />
      <path d="M114.3 141C114.3 135.5 117.5 133 121.5 132.5C121 137 118.2 140 114.3 141Z" fill="#FFFFFF" />

      {/* Top Accent App Badge */}
      <g transform="translate(174 18)">
        <rect x="0" y="0" width="34" height="34" rx="10" fill="#246B4B" />
        <circle cx="17" cy="10" r="2.5" fill="#FFFFFF" />
        <path d="M16.7 24.5C16.7 18.5 13 14.5 8 13.5C8.5 19.2 12 23.2 16.7 24.5Z" fill="#FFFFFF" fillOpacity="0.88" />
        <path d="M17.3 24.5C17.3 18.5 21 14.5 26 13.5C25.5 19.2 22 23.2 17.3 24.5Z" fill="#FFFFFF" />
      </g>
    </svg>
  );
};
