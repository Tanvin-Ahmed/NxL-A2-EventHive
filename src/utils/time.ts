export function toInt(value: number | string): number {
  return typeof value === "number" ? value : Number(value);
}

export function toPrice(value: number | string): string {
  return Number(value).toFixed(2);
}
