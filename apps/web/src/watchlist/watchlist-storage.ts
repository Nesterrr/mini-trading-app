// The only module that touches `localStorage` (see eslint.config.js). What it reads was
// written by an older or newer app, another tab or the user, so it is checked like any input.
import { SymbolSchema } from '@mini-trading/contracts';
import { z } from 'zod';

const key = 'mini-trading:watchlist';

/**
 * The stored watchlist. It stays in `apps/web` rather than `contracts`: storage does not cross
 * the network. The version lets a later app change the shape and still read this one.
 */
const StoredWatchlistSchema = z.object({
  version: z.literal(1),
  symbols: z.array(SymbolSchema),
});

type StoredWatchlist = z.infer<typeof StoredWatchlistSchema>;

/**
 * The watchlist saved in this browser. Anything that does not parse, even one bad symbol or an
 * unknown version, gives an empty watchlist: guessing at the rest could show the wrong stocks.
 */
export function readWatchlist(): string[] {
  const stored = readStored();
  if (stored === null) return [];
  const parsed = StoredWatchlistSchema.safeParse(parseJson(stored));
  // A stock stored twice keeps its first place.
  return parsed.success ? [...new Set(parsed.data.symbols)] : [];
}

/**
 * Saves the watchlist. Blocked or full storage keeps it in memory only, with no message yet;
 * the note that it will not be saved comes in #30.
 */
export function writeWatchlist(symbols: readonly string[]) {
  const stored: StoredWatchlist = { version: 1, symbols: [...symbols] };
  try {
    localStorage.setItem(key, JSON.stringify(stored));
  } catch {
    // Kept in memory; see above.
  }
}

/** The stored text, or null when there is none or storage is blocked. */
function readStored(): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
