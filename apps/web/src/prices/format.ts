const formats = new Map<string, Intl.NumberFormat>();

/**
 * A price in its currency, such as "$187.34". Always `en-US`, like the rest of the UI,
 * whatever the browser's language.
 */
export function formatPrice(price: number, currency: string): string {
  let format = formats.get(currency);
  if (!format) {
    format = new Intl.NumberFormat('en-US', { style: 'currency', currency });
    formats.set(currency, format);
  }
  return format.format(price);
}
