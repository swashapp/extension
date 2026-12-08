export const BalanceInitValue = "Loading...";

export function formatSentences(text: string) {
  const parts = text.split(/([.!?]\s+)/);

  for (let i = 0; i < parts.length; i += 2) {
    if (parts[i].length > 0) {
      parts[i] = parts[i].trim();
      parts[i] = parts[i].charAt(0).toUpperCase() + parts[i].slice(1);
    }
  }

  return parts.join("");
}

export function purgeNumber(num: string, precision = 4): string {
  const decimalIndex = num.indexOf(".");
  if (decimalIndex < 0 || precision < 0) return num;
  return num.slice(0, decimalIndex + (precision || -1) + 1);
}

// Groups thousands for display and keeps the value's own decimals:
// 1284.52 -> "1,284.52". Anything that is not a plain number, such as "NaN"
// or "Loading...", comes back unchanged.
export function formatFigure(value: number | string): string {
  const text = String(value);
  const match = /^(-?)(\d+)(\.\d+)?$/.exec(text);
  if (!match) return text;
  const whole = match[2].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${match[1]}${whole}${match[3] ?? ""}`;
}

export function purgeString(str: string, len = 10): string {
  return str.length < len * 2
    ? str
    : str.slice(0, len) + "..." + str.slice(-len);
}
