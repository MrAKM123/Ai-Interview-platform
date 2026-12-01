import React from 'react';

export const BrandMark = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="32" height="32" rx="8" fill="#18181B" />
    <path
      d="M9.5 10.5V21.5M14.5 10.5V21.5M9.5 16H14.5"
      stroke="#FAF9F6"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19 10.5L21.5 16L24 10.5M21.5 16V21.5"
      stroke="#60A5FA"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default BrandMark;
