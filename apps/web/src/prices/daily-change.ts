import type { Quote } from '@mini-trading/contracts';
import { formatPrice } from './format.ts';

export type Direction = 'rising' | 'falling' | 'flat';

export type DailyChange = {
  /** In the stock's currency, rounded to cents. */
  amount: number;
  /** Rounded to two decimals, as shown. */
  percent: number;
  direction: Direction;
};

function roundToHundredths(value: number): number {
  // `|| 0` turns -0 into 0, so a change that rounds to zero is never shown as negative.
  return Math.round(value * 100) / 100 || 0;
}

/**
 * The difference between a quote's price and its reference price. The direction is taken
 * from the percentage after rounding, so whatever shows "0.00%" is flat, and the amount
 * shares it: a list and a detail cannot disagree about whether a stock is rising.
 */
export function dailyChange({ price, referencePrice }: Quote): DailyChange {
  const percent = roundToHundredths(((price - referencePrice) / referencePrice) * 100);
  const direction: Direction = percent > 0 ? 'rising' : percent < 0 ? 'falling' : 'flat';
  return {
    amount: direction === 'flat' ? 0 : roundToHundredths(price - referencePrice),
    percent,
    direction,
  };
}

const percentFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function signOf(direction: Direction): string {
  return direction === 'rising' ? '+' : direction === 'falling' ? '−' : '';
}

/** "+1.23%", "−1.23%" with a true minus sign, or "0.00%". */
export function formatPercentChange({ percent, direction }: DailyChange): string {
  return `${signOf(direction)}${percentFormat.format(Math.abs(percent))}%`;
}

/** "+$1.23", "−$1.23" with a true minus sign, or "$0.00", in the stock's currency. */
export function formatAmountChange({ amount, direction }: DailyChange, currency: string): string {
  return `${signOf(direction)}${formatPrice(Math.abs(amount), currency)}`;
}
