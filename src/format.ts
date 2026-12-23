const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 2026-12-16 becomes "Dec 16, 2026". Read as plain text so time zones cannot shift the day. */
export function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return `${months[month - 1]} ${day}, ${year}`;
}

/** Whole dollars stay short ($50); anything else shows cents ($57.50). */
export function formatMoney(amount: number) {
  return `$${amount.toFixed(Number.isInteger(amount) ? 0 : 2)}`;
}
