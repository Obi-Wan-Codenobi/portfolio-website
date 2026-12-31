import type { ReactNode } from "react";

const Icon = ({ children, size = 28 }: { children: ReactNode; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);

export const HeartIcon = ({ filled }: { filled: boolean }) => (
  <Icon size={32}>
    <path
      d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4z"
      fill={filled ? "currentColor" : "none"}
    />
  </Icon>
);

export const CommentIcon = () => (
  <Icon size={32}>
    <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.6L3 20.5l1.5-5A8.5 8.5 0 1 1 21 11.5z" />
  </Icon>
);

export const ShareIcon = () => (
  <Icon size={32}>
    <path d="M14 4l7 7-7 7v-4c-5 0-8.5 1.5-11 5 1-5 4-10 11-11V4z" />
  </Icon>
);

export const DownloadIcon = () => (
  <Icon size={32}>
    <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
  </Icon>
);

export const BackIcon = () => (
  <Icon size={22}>
    <path d="M15 5l-7 7 7 7" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon size={22}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

export const PlayIcon = () => (
  <svg width={64} height={64} viewBox="0 0 24 24" aria-hidden>
    <path d="M8 5.5v13l10.5-6.5L8 5.5z" fill="currentColor" />
  </svg>
);

export const SoundOffIcon = () => (
  <Icon size={16}>
    <path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6" />
  </Icon>
);

export const Logo = () => (
  <svg width={22} height={22} viewBox="0 0 24 24" aria-hidden>
    <rect x="3" y="3" width="18" height="18" rx="6" fill="url(#spool-logo)" />
    <circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" strokeWidth="2" />
    <circle cx="12" cy="12" r="1.2" fill="#fff" />
    <defs>
      <linearGradient id="spool-logo" x1="3" y1="3" x2="21" y2="21">
        <stop offset="0" stopColor="#ff9f43" />
        <stop offset="1" stopColor="#7b5cff" />
      </linearGradient>
    </defs>
  </svg>
);
