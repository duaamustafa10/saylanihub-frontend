import React from 'react';

export default function BrandLogo({ variant = 'dark', size = 'md' }) {
  const isLightText = variant === 'dark';
  const iconSize = size === 'lg' ? 32 : 26;
  const textClass =
    size === 'lg'
      ? 'text-[22px] font-bold tracking-tight'
      : 'text-[18px] font-bold tracking-tight';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#299D91" />
        <path
          d="M10.5 11.5C10.5 9.84315 11.8431 8.5 13.5 8.5H21.5V12.5H14.5C13.9477 12.5 13.5 12.9477 13.5 13.5C13.5 14.0523 13.9477 14.5 14.5 14.5H18.5C20.433 14.5 22 16.067 22 18V20.5C22 22.1569 20.6569 23.5 19 23.5H10.5V19.5H17.5C18.0523 19.5 18.5 19.0523 18.5 18.5C18.5 17.9477 18.0523 17.5 17.5 17.5H13.5C11.8431 17.5 10.5 16.1569 10.5 14.5V11.5Z"
          fill="#FFFFFF"
        />
      </svg>
      <span className={`${textClass} ${isLightText ? 'text-white' : 'text-[#191919]'}`}>
        Saylani<span className="text-[#299D91]">Hub</span>
      </span>
    </span>
  );
}
