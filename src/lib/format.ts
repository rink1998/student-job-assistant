export function formatHourlyPay(amount: number | null): string {
  if (amount === null) return "Pay not listed";
  return `$${amount.toFixed(2)}/hr`;
}

export function formatPostedDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
