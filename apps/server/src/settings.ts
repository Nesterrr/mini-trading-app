export interface Settings {
  port: number;
  /**
   * How many stocks the simulator lists. The maximum, 100, is the size of the
   * simulator's catalogue. It is written here rather than imported, because
   * server modules may not import the simulator (see eslint.config.js).
   * The test "lists up to 100 stocks" fails if the catalogue gets smaller.
   */
  stockCount: number;
  /** The same seed gives the same prices at the same time. */
  seed: number;
  /** Quotes a second per stock. */
  tickRate: number;
  /** Multiplies the size of every price movement. */
  volatility: number;
  /** How often the socket sends a batch of changed quotes. */
  batchIntervalMs: number;
}

type Environment = Readonly<Record<string, string | undefined>>;

interface NumberRule {
  name: string;
  min: number;
  max: number;
  fallback: number;
  /** Allows a decimal point; otherwise only whole numbers pass. */
  decimal?: boolean;
}

const rules = {
  port: { name: 'PORT', min: 1, max: 65535, fallback: 3001 },
  stockCount: { name: 'STOCK_COUNT', min: 1, max: 100, fallback: 50 },
  seed: { name: 'SEED', min: 0, max: 4_294_967_295, fallback: 1 },
  tickRate: { name: 'TICK_RATE', min: 1, max: 5, fallback: 2 },
  volatility: { name: 'VOLATILITY', min: 0.1, max: 10, fallback: 1, decimal: true },
  batchIntervalMs: { name: 'BATCH_INTERVAL_MS', min: 50, max: 5000, fallback: 250 },
} satisfies Record<keyof Settings, NumberRule>;

/**
 * Reads the settings from environment variables. An empty value counts as not set.
 * Throws an error that names every invalid variable, so the server stops before it listens.
 */
export function readSettings(env: Environment): Settings {
  const problems: string[] = [];

  const read = ({ name, min, max, fallback, decimal = false }: NumberRule): number => {
    const raw = env[name];
    if (raw === undefined || raw === '') return fallback;
    const pattern = decimal ? /^\d+(\.\d+)?$/ : /^\d+$/;
    const value = pattern.test(raw) ? Number(raw) : Number.NaN;
    if (value >= min && value <= max) return value;
    const kind = decimal ? 'a number' : 'a whole number';
    problems.push(`  ${name} must be ${kind} from ${min} to ${max}, got ${JSON.stringify(raw)}`);
    return fallback;
  };

  const settings: Settings = {
    port: read(rules.port),
    stockCount: read(rules.stockCount),
    seed: read(rules.seed),
    tickRate: read(rules.tickRate),
    volatility: read(rules.volatility),
    batchIntervalMs: read(rules.batchIntervalMs),
  };

  if (problems.length > 0) throw new Error(['Invalid settings:', ...problems].join('\n'));
  return settings;
}
