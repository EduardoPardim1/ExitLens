export const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export function units(raw: string, percent: number) {
  return (BigInt(raw) * BigInt(percent) / BigInt(100)).toString();
}
export type Quote = { out: string; impact: number | null; time: string };
export function budget(limit: number) {
  const calls: number[] = [];
  return () => {
    const now = Date.now();
    while (calls.length && calls[0] <= now - 60000) calls.shift();
    if (calls.length >= limit) return false;
    calls.push(now);
    return true;
  };
}
