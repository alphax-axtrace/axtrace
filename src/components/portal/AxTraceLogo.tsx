export function AxTraceLogo({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 2.5l8.5 4.9v9.2L12 21.5 3.5 16.6V7.4L12 2.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M7.3 9.2 12 12l4.7-2.8M12 12v5.7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
