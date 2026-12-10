import React from 'react';

// The four tile marks of the start menu: plain shapes in ink, like the Pastel blocks design.
const box = (size: number) => ({ width: size, height: size, viewBox: '0 0 28 28', 'aria-hidden': true as const });

export const ListIcon: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg {...box(size)}><rect x="2" y="4" width="24" height="4" rx="2" fill="currentColor" /><rect x="2" y="12" width="24" height="4" rx="2" fill="currentColor" /><rect x="2" y="20" width="24" height="4" rx="2" fill="currentColor" /></svg>
);
export const FindIcon: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg {...box(size)}><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M18 18 L25 25" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
);
export const GuessIcon: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg {...box(size)}><path d="M14 2 A12 12 0 0 1 14 26 Z" fill="currentColor" /><circle cx="14" cy="14" r="12" fill="none" stroke="currentColor" strokeWidth="3" /></svg>
);
export const PairIcon: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg {...box(size)}><circle cx="9" cy="14" r="7" fill="currentColor" /><circle cx="19" cy="14" r="7" fill="none" stroke="currentColor" strokeWidth="3" /></svg>
);
export const PlayDisc: React.FC<{ size?: number; fill: string }> = ({ size = 44, fill }) => (
  <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="21" fill="currentColor" /><path d="M18 14 L29 22 L18 30 Z" fill={fill} /></svg>
);
