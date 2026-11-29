/**
 * Aegis Claims System - Currency Standardization Utility (INR)
 * Standardizes all financial formatting across the platform to Indian Rupees (₹)
 * using the official 'en-IN' locale conventions.
 */

export const formatINR = (
  value: number | string | undefined | null,
  options: { showDecimals?: boolean } = { showDecimals: false }
): string => {
  if (value === undefined || value === null || value === '') return '₹0';
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) return '₹0';

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: options.showDecimals ? 2 : 0,
    maximumFractionDigits: options.showDecimals ? 2 : 0,
  }).format(num);
};

/**
 * Compact Indian Currency Formatter for Charts and Micro-widgets
 * Formats figures into K (Thousands), L (Lakhs), and Cr (Crores).
 * e.g. 50,000 -> ₹50K, 2,00,000 -> ₹2L, 1,50,00,000 -> ₹1.5Cr
 */
export const formatCompactINR = (value: number | string | undefined | null): string => {
  if (value === undefined || value === null || value === '') return '₹0';
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) return '₹0';

  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  if (abs >= 10000000) {
    const cr = abs / 10000000;
    const formatted = cr % 1 === 0 ? cr.toString() : cr.toFixed(1);
    return `${sign}₹${formatted}Cr`;
  }
  if (abs >= 100000) {
    const l = abs / 100000;
    const formatted = l % 1 === 0 ? l.toString() : l.toFixed(1);
    return `${sign}₹${formatted}L`;
  }
  if (abs >= 1000) {
    const k = abs / 1000;
    const formatted = k % 1 === 0 ? k.toString() : k.toFixed(0);
    return `${sign}₹${formatted}K`;
  }

  return `${sign}₹${abs.toLocaleString('en-IN')}`;
};

export default { formatINR, formatCompactINR };
