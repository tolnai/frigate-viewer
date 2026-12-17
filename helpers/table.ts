export const formatSize = (mb: number) => `${(mb / 1024).toFixed(2)} GB`;
export const formatBandwidth = (mb: number) => `${(mb / 1024).toFixed(2)} GB/h`;
export const formatPercent = (value?: number) =>
  value ? `${value.toFixed(1)}%` : '-';
