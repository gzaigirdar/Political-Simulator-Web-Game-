// ============================================================
// LOBBYING & FAVOR TRADING
// ============================================================
// Logic for persuading fellow representatives to support or
// oppose bills, trading favors, and building political capital.
//
// These functions handle the dice-rolling and state mutation.
// UI rendering for lobby modals is in ui.js.

import { rand, clamp, getMemberByName } from './utils.js';

/**
 * Attempt to lobby a single member to support or oppose a bill.
 *
 * @param {object} member - The NPC member to lobby
 * @param {object} bill - The bill in question
 * @param {object} player - The player object
 * @param {string} target - 'support' or 'oppose'
 * @returns {object} { success: boolean, message: string, result: 'support'|'oppose'|null }
 */
export function lobbyMember(member, bill, player, target) {
  let chance = 0.3;

  // Party alignment bonus
  if (member.party === player.party) chance += 0.2;
  else chance -= 0.1;

  // Ideological alignment
  const ideologyDiff = Math.abs(member.ideology - player.ideology);
  chance -= (ideologyDiff / 100) * 0.2;

  // Favor with player
  chance += (member.favorWithPlayer || 0) / 200;

  // Player influence
  chance += (player.influence / 200) * 0.15;

  // Personality modifiers
  if (member.personality.type === 'Corrupt') chance += 0.1;
  if (member.personality.type === 'Principled') chance -= 0.1;
  if (member.personality.type === 'Loyal Party Member' && member.party === player.party) chance += 0.15;

  // Bill difficulty makes it harder to lobby for support
  if (target === 'support') chance -= bill.difficulty * 0.1;
  if (target === 'oppose') chance += bill.difficulty * 0.05;

  chance = clamp(chance, 0.05, 0.9);

  const success = Math.random() < chance;

  if (success) {
    member.favorWithPlayer = Math.min(100, (member.favorWithPlayer || 0) + 10);
    return {
      success: true,
      result: target,
      message: `${member.name} agrees to ${target === 'support' ? 'support' : 'oppose'} ${bill.name}.`
    };
  } else {
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 5);
    return {
      success: false,
      result: null,
      message: `${member.name} declines to change their position. Favor -5.`
    };
  }
}

