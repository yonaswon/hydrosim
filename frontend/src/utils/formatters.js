// Formatting utilities for display values

/**
 * Format a number to a fixed number of decimal places.
 * @param {number} value
 * @param {number} decimals
 * @returns {string}
 */
export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined) return '—'
  return Number(value).toFixed(decimals)
}

/**
 * Format a date string to a human-readable format.
 * @param {string} dateStr - ISO date string
 * @returns {string}
 */
export function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Format a session status for display.
 * @param {string} status
 * @returns {{ label: string, color: string }}
 */
export function formatStatus(status) {
  const map = {
    pending: { label: 'Pending', color: 'text-yellow-600 bg-yellow-50' },
    running: { label: 'Running', color: 'text-blue-600 bg-blue-50' },
    completed: { label: 'Completed', color: 'text-green-600 bg-green-50' },
    failed: { label: 'Failed', color: 'text-red-600 bg-red-50' },
  }
  return map[status] || { label: status, color: 'text-gray-600 bg-gray-50' }
}
