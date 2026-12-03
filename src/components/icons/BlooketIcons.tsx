import type { SVGProps } from 'react';
import { assetUrl } from '../../utils/assetUrl';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function TokenIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" {...rest}>
      <circle cx="16" cy="16" r="14" fill="#f59e0b" stroke="#b45309" strokeWidth="2.5" />
      <circle cx="16" cy="16" r="10.2" fill="#ffd43b" />
      <path
        d="M16 9.5l2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7L16 9.5z"
        fill="#f59e0b"
      />
    </svg>
  );
}

export function CheckeredFlagIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...rest}>
      <rect x="4" y="3" width="3" height="22" rx="1.5" fill="currentColor" />
      <path
        d="M7 4h17c.6 0 1 .4 1 1v11c0 .6-.4 1-1 1H7V4z"
        fill="#ffffff"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect x="7" y="4" width="4.5" height="4.3" fill="#0f172a" />
      <rect x="16" y="4" width="4.5" height="4.3" fill="#0f172a" />
      <rect x="11.5" y="8.3" width="4.5" height="4.4" fill="#0f172a" />
      <rect x="20.5" y="8.3" width="4.5" height="4.4" fill="#0f172a" />
      <rect x="7" y="12.7" width="4.5" height="4.3" fill="#0f172a" />
      <rect x="16" y="12.7" width="4.5" height="4.3" fill="#0f172a" />
    </svg>
  );
}

export function MasteryLeafIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...rest}>
      <path
        d="M23 5C13 5 6 10.5 6 19.5c0 1.3.2 2.5.6 3.5C15.5 23 23 16 23 5z"
        fill="#4bc22e"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 23C10 17.5 14.5 13 21 8.5"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GearIcon({ size = 24 }: { size?: number }) {
  return (
    <img
      src={assetUrl('assets/icons/cog.svg')}
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      style={{ display: 'block', objectFit: 'contain' }}
    />
  );
}

export function SolidCheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M9.55 18.2L3.8 12.45a1.25 1.25 0 0 1 1.77-1.77l3.98 3.98 8.88-8.88a1.25 1.25 0 1 1 1.77 1.77L9.55 18.2z" />
    </svg>
  );
}

export function SolidTimesIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.36 5.64a1.35 1.35 0 0 0-1.91 0L12 10.09 7.55 5.64a1.35 1.35 0 1 0-1.91 1.91L10.09 12l-4.45 4.45a1.35 1.35 0 1 0 1.91 1.91L12 13.91l4.45 4.45a1.35 1.35 0 1 0 1.91-1.91L13.91 12l4.45-4.45a1.35 1.35 0 0 0 0-1.91z" />
    </svg>
  );
}

export function SpeakerIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...rest}>
      <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" />
      <path
        d="M15.54 8.46a5 5 0 0 1 0 7.07M18.36 5.64a9 9 0 0 1 0 12.73"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CheckCircleIcon({ size = 54, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" {...rest}>
      <circle cx="24" cy="24" r="21" fill="rgba(255,255,255,0.2)" stroke="#ffffff" strokeWidth="3.5" />
      <path
        d="M14.5 24.5l6.5 6.5 13-14"
        stroke="#ffffff"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function XCircleIcon({ size = 54, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" {...rest}>
      <circle cx="24" cy="24" r="21" fill="rgba(255,255,255,0.2)" stroke="#ffffff" strokeWidth="3.5" />
      <path
        d="M16 16l16 16M32 16L16 32"
        stroke="#ffffff"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FlameIcon({ size = 18, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...rest}>
      <path
        d="M12.5 2c.5 3.5-2 5.2-2 7.8 0 1.4 1 2.4 2.2 2.4 1.6 0 2.5-1.5 2.2-3.4 2.8 1.8 4.6 4.7 4.6 7.7a7.5 7.5 0 1 1-15 0c0-3.4 2.1-6.9 5.5-9.8.8-.7 1.7-2.2 2.5-4.7z"
        fill="#ffd43b"
        stroke="#f59e0b"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function PlusIcon({ size = 18, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...rest}>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function UploadIcon({ size = 18, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...rest}>
      <path
        d="M12 16V4m0 0l-4.5 4.5M12 4l4.5 4.5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
