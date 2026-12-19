export interface Settings {
  port: number;
  /**
   * How many stocks the simulator lists. The maximum, 100, is the size of the
   * simulator's catalogue. It is written here rather than imported, because
   * server modules may not import the simulator (see eslint.config.js).
   * The test "lists up to 100 stocks" fails if the catalogue gets smaller.
   */
  stockCount: number;
}

type Environment = Readonly<Record<string, string | undefined>>;

interface WholeNumberRule {
  name: string;
  min: number;
  max: number;
  fallback: number;
}

const rules = {
  port: { name: 'PORT', min: 1, max: 65535, fallback: 3001 },
  stockCount: { name: 'STOCK_COUNT', min: 1, max: 100, fallback: 50 },
} satisfies Record<keyof Settings, WholeNumberRule>;

/**
 * Reads the settings from environment variables. An empty value counts as not set.
 * Throws an error that names every invalid variable, so the server stops before it listens.
 */
export function readSettings(env: Environment): Settings {
  const problems: string[] = [];

  const read = ({ name, min, max, fallback }: WholeNumberRule): number => {
    const raw = env[name];
    if (raw === undefined || raw === '') return fallback;
    const value = /^\d+$/.test(raw) ? Number(raw) : Number.NaN;
    if (value >= min && value <= max) return value;
    problems.push(
      `  ${name} must be a whole number from ${min} to ${max}, got ${JSON.stringify(raw)}`,
    );
    return fallback;
  };

  const settings: Settings = { port: read(rules.port), stockCount: read(rules.stockCount) };

  if (problems.length > 0) throw new Error(['Invalid settings:', ...problems].join('\n'));
  return settings;
}
