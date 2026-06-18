// ============================================================
// SPEAKERSHIP & LEADERSHIP SYSTEM
// ============================================================
// Handles the Speaker of the House race, elections, no-confidence
// votes, and candidate management. Winning the speakership is
// the ultimate win condition.

import { rand, clamp, pick } from './utils.js';
import { RANKS } from './gameState.js';

/**
 * Declare the player as a candidate for Speaker.
 * Generates NPC candidates from each party's most influential members.
 */
export function declareSpeakerCandidacy(gameState) {
  if (gameState.speakerRaceActive) {
    return { success: false, message: 'A speaker election is already in progress.' };
  }

  gameState.speakerRaceActive = true;
  gameState.candidates = [gameState.player.name];

  // Generate NPC candidates from each party
  const parties = ['Democrat', 'Republican'];
  parties.forEach(party => {
    const candidates = gameState.congress
      .filter(m => m.party === party && m.name !== gameState.player.name)
      .sort((a, b) => b.influence - a.influence)
      .slice(0, 1);
    if (candidates.length > 0) {
      gameState.candidates.push(candidates[0].name);
    }
  });

  // Add Independent candidate if high influence
  const indCands = gameState.congress
    .filter(m => m.party === 'Independent' && m.name !== gameState.player.name)
    .sort((a, b) => b.influence - a.influence)
    .slice(0, 1);
  if (indCands.length > 0) {
    gameState.candidates.push(indCands[0].name);
  }

  const candidateNames = gameState.candidates.join(', ');
  return {
    success: true,
    message: `${gameState.player.name} declares candidacy for Speaker! Candidates: ${candidateNames}`
  };
}

/**
 * Count the player's projected speaker votes based on alliances,
 * party loyalty, and influence.
 *
 * @param {object} gameState - Current game state
 * @returns {number} Projected vote count
 */
export function countSpeakerVotes(gameState) {
  let votes = 0;

  gameState.congress.forEach(member => {
    let supports = 0;

    // Party alignment
    if (member.party === gameState.player.party) supports += 0.4;

    // Ideology alignment
    const ideologyDiff = Math.abs(member.ideology - gameState.player.ideology);
    if (ideologyDiff < 20) supports += 0.2;

    // Personal relationships
    if (member.favorWithPlayer > 30) supports += 0.3;
    if (member.favorWithPlayer > 60) supports += 0.2;

    // Alliances
    if (gameState.alliances[member.name] && gameState.alliances[member.name].loyal) {
      supports += 0.4;
    }

    // Speaker deals
    const deal = gameState.speakerDeals.find(d => d.memberName === member.name);
    if (deal && deal.fulfilled) supports += 0.3;

    if (Math.random() < supports) votes++;
  });

  return votes;
}

/**
 * Run the full speaker election.
 * Counts votes for all candidates. If the player wins, game is won.
 *
 * @param {object} gameState - Current game state
 * @returns {object} { winner: string, playerVotes: number, totalVotes: number, won: boolean }
 */
export function runSpeakerElection(gameState) {
  if (!gameState.speakerRaceActive) return null;

  const totalMembers = gameState.congress.length + 1; // +1 for player
  const playerVotes = countSpeakerVotes(gameState);
  const half = totalMembers / 2;

  // NPC candidates get some baseline votes (party loyalty, etc.)
  const npcVotes = {};
  gameState.candidates.forEach(name => {
    if (name === gameState.player.name) return;
    const candidateMember = gameState.congress.find(m => m.name === name);
    const candidateParty = candidateMember ? candidateMember.party : null;
    let votes = 0;
    gameState.congress.forEach(member => {
      if (candidateParty && member.party === candidateParty) votes += Math.random() * 0.3;
    });
    npcVotes[name] = Math.round(votes);
  });

  // Find winner
  let winner = gameState.player.name;
  let maxVotes = playerVotes;
  Object.entries(npcVotes).forEach(([name, votes]) => {
    if (votes > maxVotes) {
      maxVotes = votes;
      winner = name;
    }
  });

  // If player wins with majority, game is won
  if (winner === gameState.player.name && playerVotes > half) {
    gameState.won = true;
    gameState.speaker = gameState.player.name;
    gameState.speakerRaceActive = false;
    return { winner: gameState.player.name, playerVotes, totalVotes: totalMembers, won: true };
  }

  // NPC wins — reset race for next election
  gameState.speaker = winner;
  gameState.speakerRaceActive = false;
  gameState.speakerElectionTurn = gameState.turn + 10;

  return { winner, playerVotes, totalVotes: totalMembers, won: false };
}

/**
 * Call a no-confidence vote against the current Speaker.
 * If successful, triggers a new speaker election.
 */
export function callNoConfidence(gameState) {
  if (gameState.speakerRaceActive) {
    return { success: false, message: 'An election is already in progress.' };
  }

  // Calculate support for no-confidence
  let supportCount = 0;
  const total = gameState.congress.length;

  gameState.congress.forEach(member => {
    let chance = 0.3;
    if (member.party !== getSpeakerParty(gameState)) chance += 0.2;
    if (member.favorWithPlayer > 30) chance += 0.15;
    if (gameState.alliances[member.name]?.loyal) chance += 0.2;
    if (Math.random() < chance) supportCount++;
  });

  const majority = Math.floor(total / 2) + 1;

  if (supportCount >= majority) {
    gameState.speakerRaceActive = true;
    gameState.candidates = [gameState.player.name];
    return {
      success: true,
      message: `No-confidence vote passes! The speakership is vacant. A new election begins.`
    };
  } else {
    return {
      success: false,
      message: `No-confidence vote fails. Only ${supportCount}/${majority} members supported it.`
    };
  }
}

/**
 * Get the party of the current speaker.
 */
function getSpeakerParty(gameState) {
  if (gameState.speaker === gameState.player.name) return gameState.player.party;
  const member = gameState.congress.find(m => m.name === gameState.speaker);
  return member ? member.party : 'Unknown';
}

/**
 * Check if the player has enough influence to advance to the next rank.
 * If so, promote them and return the new rank name.
 */
export function checkRank(gameState) {
  const currentRank = gameState.player.rank;
  const nextRank = RANKS[currentRank + 1];

  if (nextRank && gameState.player.influence >= nextRank.req) {
    gameState.player.rank = currentRank + 1;
    return RANKS[currentRank + 1].name;
  }
  return RANKS[currentRank].name;
}
