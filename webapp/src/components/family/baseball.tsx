import { useId } from "react";

const SEAMS = "M-73.6 -67.7A85 85 0 0 1 -73.6 67.7M73.6 -67.7A85 85 0 0 0 73.6 67.7";
const STITCHES =
  "M-75.0 -68.8l-1.2 10.2M-75.0 -68.8l9.3 -4.3M-64.9 -60.1l-2.8 9.9M-64.9 -60.1l9.9 -2.8M-56.2 -50.0l-4.3 9.3M-56.2 -50.0l10.2 -1.2M-49.3 -38.6l-5.7 8.5M-49.3 -38.6l10.3 0.4M-44.2 -26.3l-7.0 7.5M-44.2 -26.3l10.1 2.0M-41.0 -13.3l-8.1 6.3M-41.0 -13.3l9.7 3.5M-40.0 0.0l-9.0 5.0M-40.0 0.0l9.0 5.0M-41.0 13.3l-9.7 3.5M-41.0 13.3l8.1 6.3M-44.2 26.3l-10.1 2.0M-44.2 26.3l7.0 7.5M-49.3 38.6l-10.3 0.4M-49.3 38.6l5.7 8.5M-56.2 50.0l-10.2 -1.2M-56.2 50.0l4.3 9.3M-64.9 60.1l-9.9 -2.8M-64.9 60.1l2.8 9.9M-75.0 68.8l-9.3 -4.3M-75.0 68.8l1.2 10.2" +
  "M75.0 -68.8l1.2 10.2M75.0 -68.8l-9.3 -4.3M64.9 -60.1l2.8 9.9M64.9 -60.1l-9.9 -2.8M56.2 -50.0l4.3 9.3M56.2 -50.0l-10.2 -1.2M49.3 -38.6l5.7 8.5M49.3 -38.6l-10.3 0.4M44.2 -26.3l7.0 7.5M44.2 -26.3l-10.1 2.0M41.0 -13.3l8.1 6.3M41.0 -13.3l-9.7 3.5M40.0 0.0l9.0 5.0M40.0 0.0l-9.0 5.0M41.0 13.3l9.7 3.5M41.0 13.3l-8.1 6.3M44.2 26.3l10.1 2.0M44.2 26.3l-7.0 7.5M49.3 38.6l10.3 0.4M49.3 38.6l-5.7 8.5M56.2 50.0l10.2 -1.2M56.2 50.0l-4.3 9.3M64.9 60.1l9.9 -2.8M64.9 60.1l-2.8 9.9M75.0 68.8l9.3 -4.3M75.0 68.8l-1.2 10.2";

/** Gravitt family fork: a plain baseball, drawn here for the Rays baseball palette (tampabay.css). */
export function Baseball({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="-102 -102 204 204" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-leather`} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.6" stopColor="#f6f2e8" />
          <stop offset="1" stopColor="#c9c3b4" />
        </radialGradient>
        <clipPath id={`${id}-edge`}>
          <circle r="100" />
        </clipPath>
      </defs>
      <circle r="100" fill={`url(#${id}-leather)`} />
      <g clipPath={`url(#${id}-edge)`} transform="rotate(24)" fill="none" stroke="#c8202f" strokeLinecap="round">
        <path d={SEAMS} strokeWidth="2" opacity="0.55" />
        <path d={STITCHES} strokeWidth="4" />
      </g>
    </svg>
  );
}
