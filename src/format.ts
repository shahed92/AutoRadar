const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 2026-12-16 becomes "Dec 16, 2026". Read as plain text so time zones cannot shift the day. */
export function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return `${months[month - 1]} ${day}, ${year}`;
}

/** Whole dollars stay short ($50); anything else shows cents ($1,057.50). */
export function formatMoney(amount: number) {
  const digits = amount.toFixed(Number.isInteger(amount) ? 0 : 2);
  return `$${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

/** A moment in time, shown in the person's own time zone: "Dec 22, 9:05 PM". */
export function formatWhen(moment: string) {
  const date = new Date(moment);
  const hour = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const time = `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'AM' : 'PM'}`;
  return `${months[date.getMonth()]} ${date.getDate()}, ${time}`;
}

const longMonths = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const monthNames = months;

/** 2027-06-15 becomes "June 15, 2027", or "June 2027" when only the month is known. */
export function formatLongDate(date: string, monthOnly = date.length === 7) {
  const [year, month, day] = date.split('-').map(Number);
  return monthOnly ? `${longMonths[month - 1]} ${year}` : `${longMonths[month - 1]} ${day}, ${year}`;
}
