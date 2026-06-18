// ============================================================
// UTILITY FUNCTIONS
// ============================================================
// Pure helper functions used across the entire game.
// None of these functions modify any state — they just compute & return.

/**
 * Return a random integer between min and max (inclusive).
 * Example: rand(1, 6) → 3
 */
export function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Pick a random element from an array.
 * Example: pick(['a', 'b', 'c']) → 'b'
 */
export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Clamp a number between min and max (inclusive).
 * Example: clamp(150, 0, 100) → 100
 */
export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Get the hex color string for a political party.
 * Used in UI rendering for party-colored elements.
 */
export function getPartyColor(party) {
  switch (party) {
    case 'Democrat':     return '#2980b9';
    case 'Republican':   return '#c0392b';
    case 'Independent':  return '#f39c12';
    default:             return '#888';
  }
}

/**
 * Convert a numerical ideology score into a human-readable label.
 *   0-24:  Liberal
 *  25-39:  Moderate-Liberal
 *  40-59:  Moderate
 *  60-74:  Moderate-Conservative
 *  75-100: Conservative
 */
export function getMemberIdeologyLabel(score) {
  if (score < 25) return 'Liberal';
  if (score < 40) return 'Moderate-Liberal';
  if (score < 60) return 'Moderate';
  if (score < 75) return 'Moderate-Conservative';
  return 'Conservative';
}

/**
 * Look up a member by name in the congress array.
 * Checks the player first (since the player object has a different shape).
 *
 * @param {string} name - The member's full name
 * @param {object} gameState - The current GameState object
 * @returns {object|null} The member object, or null if not found
 */
export function getMemberByName(name, gameState) {
  if (name === gameState.player.name) return gameState.player;
  return gameState.congress.find(m => m.name === name) || null;
}

/**
 * Quick alias for Math.round with a fixed number of decimal places.
 * Example: roundTo(3.14159, 2) → 3.14
 */
export function roundTo(num, decimals) {
  const factor = Math.pow(10, decimals);
  return Math.round(num * factor) / factor;
}