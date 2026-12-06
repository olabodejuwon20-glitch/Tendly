import React from 'react';

interface LogoProps {
  className?: string;
}

/**
 * Tendly "Our Pick" brand mark: Forest Green nurturing cradle + child dot + two sprouting leaves.
 */
export const TendlyMark: React.FC<LogoProps> = ({ className = 'h-7 w-7' }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left Fresh Green leaf */}
      <path
        d="M27 32C25 22.5 18 17.5 10 17.5C10.5 25.5 17 31 27 32Z"
        fill="#72B889"
      />
      {/* Right Forest-to-Fresh leaf */}
      <path
        d="M30 33C31 20.5 40 12.5 52 12C51 24 42.5 32 30 33Z"
        fill="#2E7D58"
      />
      {/* Small child/seed dot nestled in the cradle */}
      <circle cx="26.5" cy="36.5" r="3.6" fill="#246B4B" />
      {/* Nurturing Forest Green cradling hand arc */}
      <path
        d="M11 32C11.5 45 21 53.5 33.5 53.5C43.5 53.5 51.5 47.5 52.5 41C47.5 37.5 41.5 38 36 41.5C30.5 45 22.5 43.5 18 37.5C15.8 34.5 13.5 32.5 11 32Z"
        fill="#246B4B"
      />
    </svg>
  );
};

/**
 * Tendly App Icon: Forest Green (#246B4B) rounded squircle with crisp white sprout emblem.
 */
export const TendlyAppIcon: React.FC<LogoProps> = ({ className = 'h-9 w-9' }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#246B4B" />
      <circle cx="32" cy="18" r="5" fill="#FFFFFF" />
      <path
        d="M31.5 47C31.5 34.5 24 27 14 25C14.8 36 21.5 44.5 31.5 47Z"
        fill="#FFFFFF"
        fillOpacity="0.88"
      />
      <path
        d="M32.5 47C32.5 34.5 40 27 50 25C49.2 36 42.5 44.5 32.5 47Z"
        fill="#FFFFFF"
      />
    </svg>
  );
};
