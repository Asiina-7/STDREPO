export function BrandLogo({ className = '' }) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Graduation cap */}
        <path
          d="M18 4L4 10.5L18 17L32 10.5L18 4Z"
          fill="#1D4ED8"
          stroke="#0F172A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M9 13V19C9 21 13 23 18 23C23 23 27 21 27 19V13"
          fill="#60A5FA"
          stroke="#0F172A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M30 11.5V19.5" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="30" cy="20.5" r="1.5" fill="#1D4ED8" />
        {/* Open book with code brackets */}
        <path
          d="M5 24.5C5 23.4 6 22.7 7.1 23L18 26L28.9 23C30 22.7 31 23.4 31 24.5V30.5C31 31.3 30.2 31.9 29.4 31.7L18 29L6.6 31.7C5.8 31.9 5 31.3 5 30.5V24.5Z"
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M18 26V31.5" stroke="#1D4ED8" strokeWidth="1.5" />
      </svg>
      <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
        STDREPO
      </span>
    </div>
  );
}
