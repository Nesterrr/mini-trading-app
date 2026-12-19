/** Time and timers, passed in so that tests can move time by hand. */
export interface Clock {
  /** UTC epoch milliseconds. */
  now(): number;
  /** Calls `callback` every `ms` milliseconds until the returned function is called. */
  setInterval(callback: () => void, ms: number): () => void;
}

export const systemClock: Clock = {
  now: () => Date.now(),
  setInterval(callback, ms) {
    const timer = setInterval(callback, ms);
    return () => clearInterval(timer);
  },
};
