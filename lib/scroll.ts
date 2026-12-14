export function scrollRatio(top: number, scrollHeight: number, clientHeight: number): number {
  const max = scrollHeight - clientHeight;
  if (!(max > 0)) return 0;
  return Math.min(1, Math.max(0, top / max));
}

export function scrollTopFor(ratio: number, scrollHeight: number, clientHeight: number): number {
  const max = Math.max(0, scrollHeight - clientHeight);
  return Math.round(max * Math.min(1, Math.max(0, ratio || 0)));
}
