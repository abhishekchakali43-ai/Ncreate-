export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="ncreateGrad" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="55%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#D946EF" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="28" height="28" rx="9" fill="url(#ncreateGrad)" />
        <path
          d="M12.2 9.8C11.5 9.4 10.6 9.9 10.6 10.7V21.3C10.6 22.1 11.5 22.6 12.2 22.2L21.5 16.9C22.2 16.5 22.2 15.5 21.5 15.1L12.2 9.8Z"
          fill="#FFFFFF"
          fillOpacity="0.95"
        />
        <path
          d="M16.2 11.6L13.6 16.1H16.1L15.1 20.4L18.8 15.2H16.2L17.4 11.6H16.2Z"
          fill="#08080D"
        />
        <path
          d="M23.5 6.8L24.1 8.4L25.7 9L24.1 9.6L23.5 11.2L22.9 9.6L21.3 9L22.9 8.4L23.5 6.8Z"
          fill="#FFFFFF"
        />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-[#111118] dark:text-white">
        ncreate
      </span>
    </span>
  );
}
