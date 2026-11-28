export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function sumAmounts(amounts: number[]): number {
  const totalCents = amounts.reduce((sum, val) => sum + toCents(val), 0);
  return fromCents(totalCents);
}
