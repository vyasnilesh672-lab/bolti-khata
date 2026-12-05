const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

export function formatINR(amount: number): string {
  return inrFormatter.format(Math.round(amount));
}

export function formatQty(value: number): string {
  return numberFormatter.format(value);
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatIndianDate(isoDate: string): string {
  const parts = isoDate.split("-");
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const month = MONTHS[monthIdx];
  if (!year || !month || !day) return isoDate;
  return `${String(day).padStart(2, "0")} ${month} ${year}`;
}

export function getDemoTodayIso(): string {
  return "2026-12-05";
}