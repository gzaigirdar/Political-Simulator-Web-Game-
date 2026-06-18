// ============================================================
// VOTE CALCULATION & BILL DIFFICULTY SYSTEM
// ============================================================
// Pure logic functions for calculating bill support, difficulty
// modifiers, and running floor votes.
// No DOM manipulation here — all functions return results.

import { clamp, getMemberByName } from './utils.js';

/**
 * Recalculate a bill's difficulty based on its amendments.
 * Amendments can make a bill harder or easier to pass.
 */
export function recalcBillDifficulty(bill) {
  let totalDiffMod = 0;
  if (bill.amendments) {
    bill.amendments.forEach(a => { totalDiffMod += a.difficultyMod; });
  }
  bill.difficulty = clamp(bill.baseDifficulty + totalDiffMod, 0.1, 1.0);
}

/**
 * Recalculate a bill's difficulty based on its provisions.
 * Called after recalcBillDifficulty (provisions stack on top of amendments).
 */
export function recalcBillProvisionDifficulty(bill) {
  let totalDiffMod = 0;
  if (bill.provisions) {
    bill.provisions.forEach(p => { totalDiffMod += p.difficultyMod; });
  }
  bill.difficulty = clamp(bill.difficulty + totalDiffMod, 0.1, 1.0);
}

/**
 * Sum all left-effect values from a bill's provisions.
 * Positive = progressive/left leaning.
 */
export function getProvisionLeftEffects(bill) {
  let total = 0;
  if (bill.provisions) {
    bill.provisions.forEach(p => { total += p.leftEffect || 0; });
  }
  return total;
}

/**
 * Sum all right-effect values from a bill's provisions.
 * Positive = conservative/right leaning.
 */
export function getProvisionRightEffects(bill) {
  let total = 0;
  if (bill.provisions) {
    bill.provisions.forEach(p => { total += p.rightEffect || 0; });
  }
  return total;
}

/**
 * Calculate ideological support bonuses from a bill's amendments and provisions.
 * Returns an object with left, center, and right modifier values.
 */
export function getAmendmentBonuses(bill) {
  const bonuses = { left: 0, center: 0, right: 0 };

  if (bill.amendments) {
    bill.amendments.forEach(amend => {
      bonuses.left += amend.supportMod.left || 0;
      bonuses.center += amend.supportMod.center || 0;
      bonuses.right += amend.supportMod.right || 0;
    });
  }

  // Add provision effects to ideological bonuses
  if (bill.provisions) {
    bill.provisions.forEach(prov => {
      bonuses.left += prov.leftEffect || 0;
      bonuses.right += prov.rightEffect || 0;
    });
  }

  return bonuses;
}

/**
 * Calculate what percentage of Congress would vote for a bill.
 * Used for displaying estimated support and for the actual vote roll.
 *
 * @param {object} bill - The bill to calculate support for
 * @param {object} player - The player object
 * @param {Array} congress - Array of NPC members
 * @param {object} alliances - GameState.alliances
 * @returns {number} Support count (votes in favor, not percentage)
 */
export function calculateSupport(bill, player, congress, alliances) {
  let supportCount = 0;
  const amendmentBonuses = getAmendmentBonuses(bill);

  congress.forEach(member => {
    let chance = 0.5;

    // Party alignment
    if (member.party === player.party) {
      chance += 0.3;
    } else {
      chance -= 0.2;
    }

    // Ideology bonuses from amendments/provisions
    let ideologyBonus = 0;
    if (member.ideology < 40) {
      ideologyBonus = amendmentBonuses.left || 0;
    } else if (member.ideology > 60) {
      ideologyBonus = amendmentBonuses.right || 0;
    } else {
      ideologyBonus = (amendmentBonuses.center || 0) +
        ((amendmentBonuses.left || 0) + (amendmentBonuses.right || 0)) * 0.3;
    }
    chance += ideologyBonus;

    // Ideology distance penalty
    const ideologyDiff = Math.abs(member.ideology - player.ideology);
    chance -= (ideologyDiff / 100) * 0.4;

    // Personality modifiers
    if (member.personality.type === 'Loyal Party Member' && member.party === player.party) {
      chance += 0.2;
    }
    if (member.personality.type === 'Corrupt' && member.favorWithPlayer > 30) {
      chance += 0.25;
    }
    if (member.personality.type === 'Principled') {
      chance += (1 - bill.difficulty) * 0.1;
    }
    if (member.personality.type === 'Swing Voter') {
      chance += (member.favorWithPlayer / 100) * 0.2;
    }
    if (member.personality.type === 'Ambitious') {
      chance += (player.influence / 200) * 0.15;
    }

    // Alliance bonus
    if (alliances[member.name] && alliances[member.name].loyal) {
      chance += 0.25;
    }

    // Favor with player
    chance += (member.favorWithPlayer || 0) / 200;

    // Bill difficulty makes passing harder
    chance -= bill.difficulty * 0.15;

    // Lobbying result bonus
    if (member.lobbied && member.lobbyResult === 'support' && member.lobbiedBillId === bill.id) {
      chance += 0.3;
    } else if (member.lobbied && member.lobbyResult === 'oppose' && member.lobbiedBillId === bill.id) {
      chance -= 0.3;
    }

    chance = clamp(chance, 0.05, 0.95);
    if (Math.random() < chance) supportCount++;
  });

  return supportCount;
}

/**
 * Estimate yea/nay/undecided counts for a bill (no randomness).
 * Uses the same per-member logic as calculateSupport but categorizes by chance thresholds.
 */
export function estimateBillSupportBreakdown(bill, player, congress, alliances) {
  let yea = 0, nay = 0, undecided = 0;
  const amendmentBonuses = getAmendmentBonuses(bill);

  congress.forEach(member => {
    let chance = 0.5;

    if (member.party === player.party) {
      chance += 0.3;
    } else {
      chance -= 0.2;
    }

    let ideologyBonus = 0;
    if (member.ideology < 40) {
      ideologyBonus = amendmentBonuses.left || 0;
    } else if (member.ideology > 60) {
      ideologyBonus = amendmentBonuses.right || 0;
    } else {
      ideologyBonus = (amendmentBonuses.center || 0) +
        ((amendmentBonuses.left || 0) + (amendmentBonuses.right || 0)) * 0.3;
    }
    chance += ideologyBonus;

    const ideologyDiff = Math.abs(member.ideology - player.ideology);
    chance -= (ideologyDiff / 100) * 0.4;

    if (member.personality.type === 'Loyal Party Member' && member.party === player.party) {
      chance += 0.2;
    }
    if (member.personality.type === 'Corrupt' && member.favorWithPlayer > 30) {
      chance += 0.25;
    }
    if (member.personality.type === 'Principled') {
      chance += (1 - bill.difficulty) * 0.1;
    }
    if (member.personality.type === 'Swing Voter') {
      chance += (member.favorWithPlayer / 100) * 0.2;
    }
    if (member.personality.type === 'Ambitious') {
      chance += (player.influence / 200) * 0.15;
    }

    if (alliances[member.name] && alliances[member.name].loyal) {
      chance += 0.25;
    }

    chance += (member.favorWithPlayer || 0) / 200;
    chance -= bill.difficulty * 0.15;

    if (member.lobbied && member.lobbyResult === 'support' && member.lobbiedBillId === bill.id) {
      chance += 0.3;
    } else if (member.lobbied && member.lobbyResult === 'oppose' && member.lobbiedBillId === bill.id) {
      chance -= 0.3;
    }

    chance = clamp(chance, 0.05, 0.95);

    if (chance >= 0.55) yea++;
    else if (chance <= 0.40) nay++;
    else undecided++;
  });

  return { yea, nay, undecided };
}

/**
 * Run a floor vote — count support across the full congress.
 */
export function runFloorVote(bill, player, congress, alliances) {
  const votesFor = calculateSupport(bill, player, congress, alliances);
  const total = congress.length;
  const half = total / 2;

  return {
    passed: votesFor > half,
    votesFor,
    votesAgainst: total - votesFor,
    abstains: 0
  };
}

/**
 * Run a committee markup vote (smaller group, different dynamics).
 * Returns 'pass', 'amend', or 'kill'.
 *
 * @param {object} cm - The committee object
 * @param {object} bill - The bill being voted on
 * @param {object} player - The player object
 * @param {Array} congress - Full congress array
 * @param {object} alliances - GameState.alliances
 * @param {object} gameState - GameState (for player committee votes)
 * @returns {string} 'pass' | 'amend' | 'kill'
 */
export function runCommitteeVote(cm, bill, player, congress, alliances, gameState) {
  const members = cm.members;
  let yesVotes = 0;
  let noVotes = 0;

  members.forEach(name => {
    // Player vote handling
    if (name === player.name) {
      const storedVote = gameState && gameState.playerCommitteeVotes && gameState.playerCommitteeVotes[bill.id];
      if (storedVote === 'yea') { yesVotes++; return; }
      if (storedVote === 'nay') { noVotes++; return; }
      // No explicit vote — calculate based on ideology
      let playerChance = 0.5;
      const billLeft = bill.left || 0;
      if (billLeft > 0.3 && player.ideology < 40) playerChance += 0.25;
      else if (billLeft < -0.3 && player.ideology > 60) playerChance += 0.25;
      else if (Math.abs(billLeft) <= 0.3) playerChance += 0.1;

      playerChance = clamp(playerChance, 0.1, 0.9);
      if (Math.random() < playerChance) yesVotes++;
      else noVotes++;
      return;
    }

    const m = congress.find(mem => mem.name === name);
    if (!m) return;
    let chance = 0.5;

    // Chair influence
    if (name === cm.chair) chance += 0.15;

    // Party alignment
    if (m.party === player.party) chance += 0.15;
    else chance -= 0.1;

    // Ideology match with bill
    const billLeft = bill.left || 0;
    if (billLeft > 0.3 && m.ideology < 40) chance += 0.15;
    else if (billLeft < -0.3 && m.ideology > 60) chance += 0.15;

    // Player influence on committee
    if (cm.members.includes(player.name)) {
      chance += (player.influence / 500) * 0.2;
    }

    // Favor with player
    chance += (m.favorWithPlayer || 0) / 300;

    // Player alliance
    if (alliances[name] && alliances[name].loyal) chance += 0.2;

    // Bill difficulty
    chance -= (bill.difficulty || 0.5) * 0.1;

    chance = clamp(chance, 0.1, 0.9);
    if (Math.random() < chance) yesVotes++;
    else noVotes++;
  });

  // Chair breaks ties
  if (yesVotes === noVotes) {
    return Math.random() < 0.6 ? 'pass' : 'kill';
  }

  if (yesVotes > noVotes) {
    return Math.random() < 0.3 ? 'amend' : 'pass';
  }
  return 'kill';
}
