// The price function: a price is calculated from seed, symbol and time, and nothing is stored.
// It is a sum of sine waves on the logarithm of a base price, plus a little noise per tick.
// The movement is periodic, which is fine for a demo; issue #3 explains the choice.

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

/** Period and size of each wave, as a fraction of the log price at volatility 1. */
const waves: readonly (readonly [periodMs: number, amplitude: number])[] = [
  [minute, 0.003],
  [hour, 0.01],
  [day, 0.02],
  [7 * day, 0.04],
  [91 * day, 0.1],
  [730 * day, 0.25],
];

/** Size of the per-tick noise, so the shown price changes on most ticks. */
const noiseAmplitude = 0.001;

const minBasePrice = 20;
const maxBasePrice = 500;

export interface PriceFunctionSettings {
  seed: number;
  /** Quotes a second per stock. */
  tickRate: number;
  /** Multiplies every amplitude. */
  volatility: number;
}

export interface PriceFunction {
  /** The price of the tick that `time` falls in, rounded to cents, and that tick's start. */
  priceAt(time: number): { price: number; time: number };
}

export function createPriceFunction(
  symbol: string,
  { seed, tickRate, volatility }: PriceFunctionSettings,
): PriceFunction {
  const key = mix(seed >>> 0, hashString(symbol));
  const tickMs = 1000 / tickRate;
  const basePrice = minBasePrice * (maxBasePrice / minBasePrice) ** unit(mix(key, 0));
  const phases = waves.map((_, index) => 2 * Math.PI * unit(mix(key, index + 1)));

  return {
    priceAt(time) {
      const tick = Math.floor(time / tickMs);
      const tickStart = Math.ceil(tick * tickMs);
      let logChange = noiseAmplitude * (2 * unit(mix(key, 1000, tick)) - 1);
      waves.forEach(([periodMs, amplitude], index) => {
        logChange +=
          amplitude * Math.sin((2 * Math.PI * tickStart) / periodMs + (phases[index] ?? 0));
      });
      const price = Math.max(
        0.01,
        Math.round(basePrice * Math.exp(volatility * logChange) * 100) / 100,
      );
      return { price, time: tickStart };
    },
  };
}

/** FNV-1a, 32 bits. */
function hashString(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Mixes whole numbers into one 32-bit hash (murmur3's finaliser after each step).
 * Numbers above 32 bits, such as tick counts, are fed in as two halves.
 */
function mix(...values: number[]): number {
  let hash = 0x9e3779b9;
  for (const value of values) {
    for (const part of [value >>> 0, Math.floor(value / 2 ** 32) >>> 0]) {
      hash = Math.imul(hash ^ part, 0x85ebca6b);
      hash ^= hash >>> 13;
      hash = Math.imul(hash, 0xc2b2ae35);
      hash ^= hash >>> 16;
    }
  }
  return hash >>> 0;
}

/** Maps a 32-bit hash to [0, 1). */
function unit(hash: number): number {
  return hash / 2 ** 32;
}
