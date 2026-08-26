import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: string = "IDR"): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function formatShortDate(date: string | Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(new Date(date));
}

export function getMonthRange(date: Date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return {
    start: start.toISOString().split("T")[0],
    end: end.toISOString().split("T")[0],
  };
}

export function parseNaturalAmount(text: string): number | null {
  let cleaned = text.toLowerCase().replace(/[^0-9.,ribujtjt\s]/g, "");
  cleaned = cleaned.replace(/rp\.?\s*/i, "").trim();

  if (cleaned.includes("jt") || cleaned.includes("juta")) {
    const num = parseFloat(cleaned.replace(/[^\d.,]/g, "").replace(",", "."));
    return isNaN(num) ? null : num * 1_000_000;
  }
  if (cleaned.includes("rb") || cleaned.includes("ribu") || cleaned.includes("k")) {
    const num = parseFloat(cleaned.replace(/[^\d.,]/g, "").replace(",", "."));
    return isNaN(num) ? null : num * 1_000;
  }

  const num = parseFloat(cleaned.replace(/[^\d.]/g, ""));
  return isNaN(num) ? null : num;
}
