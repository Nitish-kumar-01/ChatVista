/**
 * Input sanitization helper to strip HTML tags and script blocks (XSS defense)
 * without corrupting standard punctuation (apostrophes, ampersands, quotes) in React text.
 * @param {string} input - Raw user input string
 * @returns {string} Sanitized string
 */
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\0/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim();
};

module.exports = { sanitizeInput };
