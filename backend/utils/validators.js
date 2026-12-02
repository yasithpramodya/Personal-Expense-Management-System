/**
 * Shared validation and normalization helpers for the backend.
 */

/**
 * Normalizes a month string ('YYYY-MM' or 'YYYY-MM-DD') to 'YYYY-MM-01'.
 * Returns null if invalid.
 */
function normalizeBudgetMonth(monthInput) {
  if (!monthInput || typeof monthInput !== 'string') return null;
  const trimmed = monthInput.trim();
  const match = /^(\d{4})-(0[1-9]|1[0-2])(?:-\d{2})?$/.exec(trimmed);
  if (!match) return null;
  return `${match[1]}-${match[2]}-01`;
}

/**
 * Validates a 'YYYY-MM-DD' date string and ensures it represents a real calendar date.
 */
function isValidDateString(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Formats a positive integer ID from route params; returns null if invalid.
 */
function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

module.exports = {
  normalizeBudgetMonth,
  isValidDateString,
  parsePositiveInt,
};
