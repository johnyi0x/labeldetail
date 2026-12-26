function formatCompactUsd(value: number, divisor: number, suffix: "M" | "B"): string {
  const compact = value / divisor;
  const digits = compact >= 100 ? 0 : compact >= 10 ? 1 : 2;
  const rounded = compact.toFixed(digits).replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1");
  return `$${rounded}${suffix}`;
}

export function formatUsd(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${value < 0 ? "-" : ""}${formatCompactUsd(abs, 1_000_000_000, "B")}`;
  if (abs >= 1_000_000) return `${value < 0 ? "-" : ""}${formatCompactUsd(abs, 1_000_000, "M")}`;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatGradeUsd(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "No sales";
  return formatUsd(value);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
