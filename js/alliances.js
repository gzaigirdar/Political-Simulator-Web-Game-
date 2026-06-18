// ============================================================
// ALLIANCE & COALITION SYSTEM
// ============================================================
// Handles the offer-based alliance system where players can
// recruit NPC members into their coalition by offering committee
// seats, chair positions, or vote promises.

import { rand, clamp, getMemberByName } from './utils.js';

/**
 * Weight values for different alliance offer types.
 * Chair positions are most valuable, vote promises least.
 */
export const ALLIANCE_OFFER_WEIGHTS = {
  committee: 0.35,
  chair: 0.45,
  vote: 0.28
};

/**
 * Attempt to form a standard alliance with a member (no special offer).
 * Simple version — just based on influence, favor, and party alignment.
 */
export function proposeAlliance(member, player, gameState) {
  if (gameState.alliances[member.name] && gameState.alliances[member.name].loyal) {
    return { success: false, message: `${member.name} is already part of your coalition.` };
  }

  player.politicalCapital -= 2;

  let successChance = 0.3;
  successChance += (member.favorWithPlayer || 0) / 200;
  successChance += (player.influence / 500) * 0.2;
  successChance += member.party === player.party ? 0.15 : -0.1;

  const ideologyDiff = Math.abs(member.ideology - player.ideology);
  successChance -= (ideologyDiff / 100) * 0.2;

  if (member.personality.type === 'Loyal Party Member') successChance += 0.1;
  if (member.personality.type === 'Principled') successChance += (1 - ideologyDiff / 100) * 0.1;
  if (member.personality.type === 'Corrupt') successChance -= 0.1;

  successChance = clamp(successChance, 0.1, 0.85);

  if (Math.random() < successChance) {
    gameState.alliances[member.name] = { loyal: true, joinedTurn: gameState.turn };
    member.favorWithPlayer += 15;
    member.loyalty = clamp(member.loyalty + 10, 0, 100);
    return { success: true, message: `${member.name} has joined your coalition!` };
  } else {
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 5);
    return { success: false, message: `${member.name} declined your alliance offer.` };
  }
}

/**
 * Process an offer-based alliance attempt.
 * The player picks an offer type (committee seat, chair promise, vote promise)
 * and the member's acceptance is calculated based on offer weight, ideology,
 * favor, and personality.
 */
export function processAllianceOffer(memberIdx, offerType, detail, gameState) {
  const member = gameState.congress[memberIdx];
  if (!member) return { success: false, message: 'Member not found.' };
  if (gameState.alliances[member.name]?.loyal) {
    return { success: false, message: `${member.name} is already part of your coalition.` };
  }

  gameState.player.membersLobbied = (gameState.player.membersLobbied || 0) + 1;

  const partyMatch = member.party === gameState.player.party;
  const ideologyDiff = Math.abs(member.ideology - gameState.player.ideology);
  const ideologyMatch = 1 - ideologyDiff / 100;
  const pressurePenalty = (gameState.pressureRelations[member.name] > 0) ? 0.2 : 0;
  const isSpeakerRace = gameState.speakerRaceActive;

  // Core formula
  let chance = 0.15;
  chance += ALLIANCE_OFFER_WEIGHTS[offerType] || 0;
  chance += ideologyMatch * 0.20;
  chance += (member.favorWithPlayer || 0) / 250;
  chance += (gameState.player.influence / 500) * 0.10;
  chance += partyMatch ? 0.10 : -0.05;

  // Personality modifiers
  if (member.personality.type === 'Loyal Party Member') chance += 0.10;
  if (member.personality.type === 'Corrupt') chance += 0.05;
  if (member.personality.type === 'Principled') {
    chance -= 0.10;
    chance += ideologyMatch * 0.10;
  }
  if (member.personality.type === 'Swing Voter') chance += 0.10;
  if (member.personality.type === 'Ambitious' && offerType === 'chair') chance += 0.12;

  if (offerType === 'chair' && isSpeakerRace) chance += 0.08;

  // Vote promises cost political capital
  if (offerType === 'vote') {
    if (gameState.player.politicalCapital < 3) {
      return { success: false, message: 'Not enough political capital. You need at least 3 for a vote promise.' };
    }
    gameState.player.politicalCapital -= 3;
  }

  chance -= pressurePenalty;
  chance = clamp(chance, 0.05, 0.9);

  if (Math.random() < chance) {
    // SUCCESS
    gameState.alliances[member.name] = { loyal: true, joinedTurn: gameState.turn };
    member.loyalty = clamp(member.loyalty + rand(12, 30), 0, 100);
    member.favorWithPlayer += rand(10, 20);
    gameState.player.influence += rand(2, 5);

    // Handle promise tracking for committee/chair offers
    if (offerType === 'committee' && detail) {
      gameState.promisedPositions.push({
        memberName: member.name,
        position: 'member',
        committeeId: detail,
        fulfilled: false
      });
    } else if (offerType === 'chair' && detail) {
      gameState.promisedPositions.push({
        memberName: member.name,
        position: 'chair',
        committeeId: detail,
        fulfilled: false
      });
    } else if (offerType === 'vote') {
      gameState.promises.push({
        memberName: member.name,
        billName: null,
        turnMade: gameState.turn,
        fulfilled: false,
        ideology: member.ideology,
        playerIdeology: gameState.player.ideology
      });
    }

    return { success: true, message: `${member.name} joined your coalition!` };
  } else {
    // FAILURE
    member.favorWithPlayer = clamp(member.favorWithPlayer - rand(5, 15), 0, 100);
    gameState.player.approval = clamp(gameState.player.approval - rand(2, 4), 0, 100);
    gameState.pressureRelations[member.name] = 3;

    return { success: false, message: `${member.name} declined your offer. Relations strained for 3 turns.` };
  }
}

/**
 * Remove a member from your coalition.
 * Breaks the alliance and lowers favor/loyalty.
 */
export function removeAlliance(memberName, gameState) {
  delete gameState.alliances[memberName];

  const member = getMemberByName(memberName, gameState);
  if (member) {
    member.loyalty = 0;
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 10);
  }

  return { success: true, message: `${memberName} has been removed from your coalition.` };
}

/**
 * Fulfill any outstanding alliance promises (committee seats, chair positions).
 * Called automatically when the player becomes Speaker.
 * Only fulfills promises where committeeId is assigned.
 */
export function fulfillAlliancePromises(gameState) {
  const unfulfilled = gameState.promisedPositions.filter(p => !p.fulfilled && p.committeeId);
  let fulfilledCount = 0;

  unfulfilled.forEach(promise => {
    const member = gameState.congress.find(m => m.name === promise.memberName);
    const cm = gameState.committees[promise.committeeId];
    if (!member || !cm) return;

    if (promise.position === 'chair') {
      cm.chair = member.name;
      promise.fulfilled = true;
      fulfilledCount++;
    } else if (promise.position === 'member') {
      if (!cm.members.includes(member.name) && cm.members.length < cm.seats) {
        cm.members.push(member.name);
        promise.fulfilled = true;
        fulfilledCount++;
      }
    }
  });

  return fulfilledCount;
}

/**
 * Check for unfulfilled vote reciprocity promises and apply penalties.
 * Called at the end of each turn. If a promise has been active for 3+ turns
 * without being fulfilled, it breaks and penalties apply.
 */
export function checkUnfulfilledPromises(gameState) {
  const brokenPromises = [];

  gameState.promises = gameState.promises.filter(promise => {
    if (promise.fulfilled) return true;

    const turnsOld = gameState.turn - promise.turnMade;

    // Vote reciprocity: auto-fulfill after 3 turns (they voted on something)
    if (promise.type === 'vote_reciprocity' && turnsOld >= 3) {
      promise.fulfilled = true;
      const member = getMemberByName(promise.memberName, gameState);
      if (member) {
        member.favorWithPlayer = Math.min(100, (member.favorWithPlayer || 0) + 5);
      }
      return true;
    }

    // Break promises older than 5 turns
    if (turnsOld >= 5) {
      brokenPromises.push(promise);
      return false;
    }

    return true;
  });

  // Apply penalties for broken promises
  brokenPromises.forEach(promise => {
    const member = getMemberByName(promise.memberName, gameState);
    if (member) {
      member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 20);
      member.loyalty = Math.max(0, (member.loyalty || 0) - 15);
      // Remove alliance if they had one
      if (gameState.alliances[promise.memberName]?.loyal) {
        delete gameState.alliances[promise.memberName];
      }
    }
    gameState.player.reputation = Math.max(0, gameState.player.reputation - 5);
    gameState.player.approval = Math.max(0, gameState.player.approval - 3);
  });

  return brokenPromises.length;
}

/**
 * Check if a member's vote reciprocity promise is still valid.
 * Used during floor votes to auto-fulfill.
 */
export function autoFulfillVotePromises(bill, gameState) {
  gameState.promises.forEach(promise => {
    if (promise.fulfilled || promise.type !== 'vote_reciprocity') return;
    if (promise.billName && promise.billName !== bill.name) return;

    const member = getMemberByName(promise.memberName, gameState);
    if (member) {
      promise.fulfilled = true;
      member.favorWithPlayer = Math.min(100, (member.favorWithPlayer || 0) + 5);
    }
  });
}

/**
 * Count how many committees a member shares with the player.
 * Used in coalition UI to show relationship strength.
 */
export function countSharedCommittees(memberName, gameState) {
  const playerCommittees = Object.values(gameState.committees)
    .filter(cm => cm.members.includes(gameState.player.name))
    .map(cm => cm.id);

  const memberCommittees = Object.values(gameState.committees)
    .filter(cm => cm.members.includes(memberName))
    .map(cm => cm.id);

  return playerCommittees.filter(id => memberCommittees.includes(id)).length;
}