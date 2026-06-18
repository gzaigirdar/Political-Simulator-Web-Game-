// ============================================================
// COMMITTEES SYSTEM
// ============================================================
// Logic for committee initialization, membership, chair challenges,
// markup votes, and in-committee bill negotiation.
//
// Bills get assigned to committees by category upon introduction.
// While in committee, players can negotiate with members to
// modify provisions, amend the bill, or build support before
// the markup vote.

import { rand, clamp, getMemberByName, pick } from './utils.js';
import { runCommitteeVote } from './votes.js';
import { BILL_TEMPLATES, AMENDMENTS } from './billData.js';

// ============================================================
// COMMITTEE DEFINITIONS
// ============================================================
// Each committee maps to one of the bill categories.
// Bills in a category get assigned to the matching committee.
export const COMMITTEE_DEFS = [
  { id: 'healthcare', name: 'Healthcare', icon: '🏥', category: 'healthcare', seats: 7 },
  { id: 'defense', name: 'Defense', icon: '🛡️', category: 'defense', seats: 7 },
  { id: 'education', name: 'Education & Labor', icon: '📚', category: 'education', seats: 7 },
  { id: 'taxes', name: 'Ways & Means', icon: '🧾', category: 'taxes', seats: 7 },
  { id: 'environment', name: 'Energy & Environment', icon: '🌿', category: 'environment', seats: 7 },
  { id: 'economy', name: 'Economic Affairs', icon: '💰', category: 'economy', seats: 7 },
  { id: 'immigration', name: 'Homeland Security & Immigration', icon: '🌍', category: 'immigration', seats: 7 },
  { id: 'social', name: 'Judiciary & Social Policy', icon: '🤝', category: 'social', seats: 7 }
];

export const COMMITTEE_IDS = COMMITTEE_DEFS.map(c => c.id);

// ============================================================
// INITIALIZATION
// ============================================================

/**
 * Initialize all committees and seed them with members.
 * Called once at game start after congress is generated.
 */
export function initCommittees(gameState) {
  gameState.committees = {};
  COMMITTEE_DEFS.forEach(def => {
    gameState.committees[def.id] = {
      id: def.id,
      name: def.name,
      icon: def.icon,
      category: def.category,
      seats: def.seats,
      chair: null,
      members: [],
      pendingBills: [],
      killedBills: []
    };
  });

  seedCommittees(gameState);

  // Pick initial speaker from most influential NPCs
  const candidatePool = gameState.congress.filter(m => m.name !== gameState.player.name);
  const sortedByInfl = [...candidatePool].sort((a, b) => b.influence - a.influence);
  const topTier = sortedByInfl.slice(0, Math.max(3, Math.ceil(sortedByInfl.length * 0.3)));
  gameState.speaker = pick(topTier).name;
}

// ============================================================
// COMMITTEE MEMBER CALCULATION
// ============================================================

/**
 * Calculate how relevant a member is for a committee.
 * Party bonuses: Democrats favor healthcare/education/environment,
 * Republicans favor defense/taxes. Economy is neutral.
 */
export function getCommitteeRelevance(member, comDef) {
  if (!member) return 0;
  let score = member.influence * 0.3 + (member.loyalty || 0) * 0.1;

  if (comDef.id === 'defense' && member.party === 'Republican') score += 5;
  if (comDef.id === 'taxes' && member.party === 'Republican') score += 5;
  if (comDef.id === 'immigration' && member.party === 'Republican') score += 5;
  if (comDef.id === 'healthcare' && member.party === 'Democrat') score += 5;
  if (comDef.id === 'education' && member.party === 'Democrat') score += 5;
  if (comDef.id === 'environment' && member.party === 'Democrat') score += 5;
  if (comDef.id === 'social' && member.party === 'Democrat') score += 5;
  if (comDef.id === 'economy') score += 3;

  return score;
}

// ============================================================
// SEEDING (internal)
// ============================================================

function seedCommittees(gameState) {
  COMMITTEE_DEFS.forEach(def => {
    const cm = gameState.committees[def.id];
    const candidates = [...gameState.congress];

    candidates.sort((a, b) => getCommitteeRelevance(b, def) - getCommitteeRelevance(a, def));

    const toAssign = Math.min(def.seats, candidates.length);
    const assigned = candidates.slice(0, toAssign);
    cm.members = assigned.map(m => m.name);

    const sortedByInfl = assigned.sort((a, b) => b.influence - a.influence);
    if (sortedByInfl.length > 0) {
      cm.chair = sortedByInfl[0].name;
    }
  });

  ensurePlayerOnCommittee(gameState);
}

function ensurePlayerOnCommittee(gameState) {
  const playerName = gameState.player.name;
  const onAny = Object.values(gameState.committees).some(c => c.members.includes(playerName));
  if (onAny) return;

  for (const cm of Object.values(gameState.committees)) {
    if (cm.members.length < cm.seats) {
      cm.members.push(playerName);
      return;
    }
  }

  let bestCm = null;
  let bestScore = -1;
  Object.values(gameState.committees).forEach(cm => {
    const lowest = cm.members
      .map(name => ({
        name,
        relevance: getCommitteeRelevance(getMemberByName(name, gameState),
          COMMITTEE_DEFS.find(d => d.id === cm.id))
      }))
      .sort((a, b) => a.relevance - b.relevance)[0];

    const playerRel = getCommitteeRelevance(gameState.player,
      COMMITTEE_DEFS.find(d => d.id === cm.id));
    if (playerRel > lowest.relevance && playerRel > bestScore) {
      bestScore = playerRel;
      bestCm = { cm, replaceName: lowest.name };
    }
  });

  if (bestCm) {
    bestCm.cm.members = bestCm.cm.members.filter(n => n !== bestCm.replaceName);
    bestCm.cm.members.push(playerName);
  }
}

// ============================================================
// COMMITTEE ACTIONS
// ============================================================

/**
 * Attempt to join a committee. Costs influence and favor with the chair.
 */
export function requestCommitteeJoin(comId, gameState) {
  const cm = gameState.committees[comId];
  if (!cm) return { success: false, message: 'Committee not found.' };
  if (cm.members.includes(gameState.player.name)) return { success: false, message: 'Already a member.' };
  if (cm.members.length >= cm.seats) return { success: false, message: 'Committee is full.' };

  const chairMember = getMemberByName(cm.chair, gameState);
  const chairFavor = chairMember ? chairMember.favorWithPlayer || 0 : 50;
  const influenceCheck = gameState.player.influence > rand(10, 30);
  const favorCheck = chairFavor > rand(20, 50);

  if (influenceCheck && favorCheck) {
    cm.members.push(gameState.player.name);
    if (chairMember) chairMember.favorWithPlayer += 5;
    return { success: true, message: `You've been assigned to the ${cm.name} committee.` };
  } else {
    if (chairMember) chairMember.favorWithPlayer -= 3;
    return { success: false, message: `The ${cm.name} committee chair has denied your request. Build more influence or improve relations.` };
  }
}

/**
 * Challenge the current committee chair for their position.
 * Committee members vote — winner becomes the new chair.
 */
export function challengeChair(comId, gameState) {
  const cm = gameState.committees[comId];
  if (!cm) return { success: false, message: 'Committee not found.' };
  if (!cm.members.includes(gameState.player.name)) return { success: false, message: 'You must be on the committee.' };
  if (cm.chair === gameState.player.name) return { success: false, message: 'You are already the chair.' };

  const chairMember = getMemberByName(cm.chair, gameState);
  if (!chairMember) return { success: false, message: 'No chair to challenge.' };

  const members = cm.members.filter(n => n !== gameState.player.name && n !== cm.chair);
  let votesForPlayer = 0;
  let votesForChair = 0;

  members.forEach(name => {
    const m = getMemberByName(name, gameState);
    if (!m) return;
    let supports = 0;
    if (m.party === gameState.player.party) supports += 0.4;
    if (m.party === chairMember.party) supports += 0.3;
    if (m.favorWithPlayer > 30) supports += 0.3;
    if (gameState.alliances[name] && gameState.alliances[name].loyal) supports += 0.4;
    if (Math.random() < supports) votesForPlayer++;
    else votesForChair++;
  });

  votesForChair++;

  if (votesForPlayer > votesForChair) {
    cm.chair = gameState.player.name;
    chairMember.favorWithPlayer = Math.max(0, chairMember.favorWithPlayer - 20);
    gameState.player.influence += 10;
    return { success: true, message: `You have been elected Chair of the ${cm.name} committee! Influence +10.` };
  } else {
    gameState.player.influence = Math.max(0, gameState.player.influence - 5);
    chairMember.favorWithPlayer = Math.max(0, chairMember.favorWithPlayer - 5);
    return { success: false, message: `Your challenge for the ${cm.name} chair failed. Influence -5.` };
  }
}

// ============================================================
// COMMITTEE NEGOTIATION SYSTEM (NEW)
// ============================================================

/**
 * Get the committee that has a specific bill pending.
 * Returns null if the bill is not in any committee.
 */
export function findCommitteeForBill(billId, gameState) {
  for (const cm of Object.values(gameState.committees)) {
    if (cm.pendingBills.includes(billId)) return cm;
  }
  return null;
}

/**
 * Calculate a committee member's estimated support for a bill.
 * Returns a number 0-1 representing how likely they are to vote yes.
 * Used by the negotiation UI to show member stances.
 */
export function estimateMemberCommitteeSupport(member, bill, player, alliances) {
  let chance = 0.5;

  // Chair influence
  // (chair bonus applied dynamically in committee context)

  // Party alignment
  if (member.party === player.party) chance += 0.15;
  else chance -= 0.1;

  // Ideology match with bill
  const billLeft = bill.left || 0;
  if (billLeft > 0.3 && member.ideology < 40) chance += 0.15;
  else if (billLeft < -0.3 && member.ideology > 60) chance += 0.15;

  // Player influence
  chance += (player.influence / 500) * 0.2;

  // Favor with player
  chance += (member.favorWithPlayer || 0) / 300;

  // Alliance
  if (alliances[member.name] && alliances[member.name].loyal) chance += 0.2;

  // Bill difficulty reduces support
  chance -= (bill.difficulty || 0.5) * 0.1;

  // Amount of provisions (more provisions = more controversial)
  const provisionCount = bill.provisions ? bill.provisions.length : 0;
  chance -= provisionCount * 0.02;

  // Lobbying result from player
  if (member.lobbied && member.lobbyResult === 'support' && member.lobbiedBillId === bill.id) {
    chance += 0.2;
  } else if (member.lobbied && member.lobbyResult === 'oppose' && member.lobbiedBillId === bill.id) {
    chance -= 0.2;
  }

  return clamp(chance, 0.05, 0.95);
}

/**
 * Get the stance label for a member based on their estimated support.
 */
export function getMemberStanceLabel(supportChance) {
  if (supportChance >= 0.75) return { label: 'Strongly Support', color: '#2ecc71', emoji: '✅' };
  if (supportChance >= 0.55) return { label: 'Lean Yes', color: '#27ae60', emoji: '👍' };
  if (supportChance >= 0.40) return { label: 'Undecided', color: '#f39c12', emoji: '🤷' };
  if (supportChance >= 0.25) return { label: 'Lean No', color: '#e67e22', emoji: '👎' };
  return { label: 'Strongly Oppose', color: '#e74c3c', emoji: '❌' };
}

// ============================================================
// MEMBER DEMAND GENERATION
// ============================================================

/**
 * Generate contextual demands for a committee member regarding a bill.
 * Demands can be to add or remove amendments, provisions, or adjust funding.
 * Number and type of demands depend on personality and stance.
 *
 * @param {object} member - The NPC member
 * @param {object} bill - The bill in committee
 * @param {object} player - The player object
 * @returns {Array} Array of demand objects { type, desc, amendment?, provision?, amount? }
 */
export function generateMemberDemands(member, bill, player) {
  const demands = [];
  const supportChance = estimateMemberCommitteeSupport(member, bill, player, {});
  const isOpposed = supportChance < 0.45;
  const isWeak = supportChance < 0.3;

  // Number of demands based on opposition level
  const numDemands = isWeak ? rand(2, 3) : isOpposed ? rand(1, 2) : rand(0, 1);

  if (numDemands === 0) return demands;

  // Available amendments not yet on the bill
  const currentAmendIds = (bill.amendmentIds || []);
  const availableAdds = AMENDMENTS.filter(a => !currentAmendIds.includes(a.id));
  const currentAmends = bill.amendments || [];

  // Available provisions on the bill
  const provisions = bill.provisions || [];
  const fundingProvisions = provisions.filter(p => p.type === 'funding');

  // Party alignment determines demand direction
  const playerLeft = player.ideology < 40;
  const memberLeft = member.ideology < 40;
  const wantsLeftShift = memberLeft && !playerLeft;
  const wantsRightShift = !memberLeft && playerLeft;

  // Personality determines demand style
  if (member.personality.type === 'Corrupt' && fundingProvisions.length > 0) {
    // Corrupt members want more funding
    const prov = pick(fundingProvisions);
    demands.push({
      type: 'increase_funding',
      desc: `Increase funding for "${prov.name}" by $50M`,
      provisionId: prov.id,
      amountMod: 50
    });
  }

  if (member.personality.type === 'Principled' && currentAmends.length > 0) {
    // Principled members want to remove amendments they disagree with
    const unwanted = currentAmends.filter(a => {
      if (wantsLeftShift) return (a.supportMod.right || 0) > 0.05;
      if (wantsRightShift) return (a.supportMod.left || 0) > 0.05;
      return false;
    });
    if (unwanted.length > 0) {
      const amend = pick(unwanted);
      demands.push({
        type: 'remove_amendment',
        desc: `Remove the "${amend.name}" amendment (${amend.icon})`,
        amendmentId: amend.id
      });
    }
  }

  if (member.personality.type === 'Ambitious' && availableAdds.length > 0) {
    // Ambitious members want to add their preferred amendment
    const preferred = availableAdds.filter(a => {
      if (wantsLeftShift) return (a.supportMod.left || 0) > 0.03;
      if (wantsRightShift) return (a.supportMod.right || 0) > 0.03;
      return true;
    });
    if (preferred.length > 0) {
      const amend = pick(preferred);
      demands.push({
        type: 'add_amendment',
        desc: `Add the "${amend.name}" amendment (${amend.icon})`,
        amendmentId: amend.id,
        amendment: amend
      });
    }
  }

  if (provisions.length > 0 && (isOpposed || Math.random() < 0.4)) {
    // Members may want to remove a controversial provision
    const controversial = provisions.filter(p => {
      const lean = p.leftEffect + p.rightEffect;
      if (wantsLeftShift) return lean < -0.05;
      if (wantsRightShift) return lean > 0.05;
      return Math.abs(lean) > 0.08;
    });
    if (controversial.length > 0) {
      const prov = pick(controversial);
      demands.push({
        type: 'remove_provision',
        desc: `Remove the "${prov.name}" provision`,
        provisionId: prov.id
      });
    }
  }

  // Loyal party members may demand party-aligned amendments
  if (member.party === player.party && member.personality.type === 'Loyal Party Member' && availableAdds.length > 0) {
    const partyFit = availableAdds.filter(a => {
      if (memberLeft) return (a.supportMod.left || 0) > 0;
      return (a.supportMod.right || 0) > 0;
    });
    if (partyFit.length > 0 && demands.length < 3) {
      const amend = pick(partyFit);
      demands.push({
        type: 'add_amendment',
        desc: `Add the "${amend.name}" amendment (${amend.icon})`,
        amendmentId: amend.id,
        amendment: amend
      });
    }
  }

  // Fallback: if no demands generated but member is opposed, add a generic one
  if (demands.length === 0 && isOpposed && availableAdds.length > 0) {
    const amend = pick(availableAdds);
    demands.push({
      type: 'add_amendment',
      desc: `Add the "${amend.name}" amendment (${amend.icon})`,
      amendmentId: amend.id,
      amendment: amend
    });
  }

  // Cap at 3 demands
  return demands.slice(0, 3);
}

/**
 * Calculate success chance for a floor vote persuasion approach.
 *
 * @param {string} approach - 'reciprocity' | 'position' | 'pressure'
 * @param {object} member - The NPC member
 * @param {object} player - The player object
 * @param {object} gameState - Game state
 * @returns {number} Success chance 0-1
 */
export function calcFloorVoteApproach(approach, member, player, gameState) {
  let chance = 0.2;

  // Base favor/influence
  chance += (member.favorWithPlayer || 0) / 200;
  chance += (player.influence / 400) * 0.15;

  // Party alignment
  if (member.party === player.party) chance += 0.15;
  else chance -= 0.05;

  // Ideology distance
  const ideologyDiff = Math.abs(member.ideology - player.ideology);
  chance -= (ideologyDiff / 100) * 0.2;

  // Approach-specific modifiers
  if (approach === 'reciprocity') {
    // Promise to vote with them — appeals to transactional members
    if (member.personality.type === 'Ambitious') chance += 0.15;
    if (member.personality.type === 'Corrupt') chance += 0.1;
    if (member.personality.type === 'Principled') chance -= 0.05;
    chance += 0.05; // base trust in reciprocity
  } else if (approach === 'position') {
    // Promise committee seat/chair — appeals to ambitious members
    if (member.personality.type === 'Ambitious') chance += 0.25;
    if (member.personality.type === 'Loyal Party Member') chance += 0.1;
    if (member.personality.type === 'Principled') chance -= 0.1;
    // Already on a committee? Less interested
    const onCommittee = Object.values(gameState.committees).some(c => c.members.includes(member.name));
    if (onCommittee) chance += 0.05;
  } else if (approach === 'pressure') {
    // Threaten to vote against their bills — risky
    if (member.personality.type === 'Principled') chance += 0.1; // respects firm stance
    if (member.personality.type === 'Corrupt') chance += 0.15; // scared of consequences
    if (member.personality.type === 'Swing Voter') chance += 0.1; // easily swayed
    if (member.personality.type === 'Ambitious') chance -= 0.1; // resents threats
    if (member.favorWithPlayer > 50) chance -= 0.15; // allies don't like threats
  }

  // Personality base
  if (member.personality.type === 'Swing Voter') chance += 0.1;
  if (member.personality.type === 'Loyal Party Member' && member.party === player.party) chance += 0.15;

  return clamp(chance, 0.05, 0.9);
}

/**
 * Calculate the base support chance for a member on a committee vote.
 * Used by the interaction modal to show initial stance.
 */
export function getMemberCommitteeStance(member, bill, player, alliances) {
  return estimateMemberCommitteeSupport(member, bill, player, alliances);
}

/**
 * Negotiate with a committee member to change their stance.
 * This is a targeted persuasion that only affects committee markup votes.
 *
 * @param {string} memberName - The committee member's name
 * @param {number} billId - The bill ID
 * @param {object} gameState - Game state
 * @returns {object} { success, message, newStance }
 */
export function negotiateWithCommitteeMember(memberName, billId, gameState) {
  const member = getMemberByName(memberName, gameState);
  if (!member) return { success: false, message: 'Member not found.' };

  const bill = gameState.bills.find(b => b.id === billId);
  if (!bill) return { success: false, message: 'Bill not found.' };

  const cm = findCommitteeForBill(billId, gameState);
  if (!cm) return { success: false, message: 'Bill is not in committee.' };
  if (!cm.members.includes(memberName)) return { success: false, message: 'Member is not on this committee.' };

  if (gameState.actionsLeft <= 0) return { success: false, message: 'No actions left.' };

  // Calculate negotiation success
  let chance = 0.3;
  chance += (member.favorWithPlayer || 0) / 250;
  chance += (gameState.player.influence / 400) * 0.2;
  chance += member.party === gameState.player.party ? 0.15 : -0.05;

  // Personality modifiers
  if (member.personality.type === 'Corrupt') chance += 0.15;
  if (member.personality.type === 'Principled') chance -= 0.1;
  if (member.personality.type === 'Swing Voter') chance += 0.1;

  chance = clamp(chance, 0.1, 0.9);

  gameState.actionsLeft--;

  if (Math.random() < chance) {
    // Mark this member as lobbied in committee context
    member.lobbied = true;
    member.lobbyResult = 'support';
    member.lobbiedBillId = billId;
    member.favorWithPlayer = Math.min(100, (member.favorWithPlayer || 0) + 8);

    return {
      success: true,
      message: `${member.name} agrees to support your bill in committee markup. Favor +8.`
    };
  } else {
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 3);
    return {
      success: false,
      message: `${member.name} is not convinced. Favor -3.`
    };
  }
}

/**
 * Modify a provision in a bill that's currently in committee.
 * Can adjust funding amounts or swap provisions.
 *
 * @param {number} billId - The bill ID
 * @param {number} provisionIdx - Index of the provision to modify
 * @param {object} changes - { amount?: number, enabled?: boolean }
 * @param {object} gameState - Game state
 * @returns {object} { success, message, bill }
 */
export function modifyBillProvision(billId, provisionIdx, changes, gameState) {
  const bill = gameState.bills.find(b => b.id === billId);
  if (!bill) return { success: false, message: 'Bill not found.' };
  if (!bill.provisions || provisionIdx >= bill.provisions.length) {
    return { success: false, message: 'Provision not found.' };
  }

  const cm = findCommitteeForBill(billId, gameState);
  if (!cm) return { success: false, message: 'Bill is not in committee (already passed to floor).' };

  if (gameState.actionsLeft <= 0) return { success: false, message: 'No actions left.' };

  const provision = bill.provisions[provisionIdx];

  // Apply changes
  if (changes.amount !== undefined && provision.type === 'funding') {
    provision.amount = clamp(changes.amount, provision.minAmount, provision.maxAmount);
  }
  if (changes.enabled !== undefined) {
    // Toggling a provision on/off requires adding/removing it from the array
    if (!changes.enabled) {
      bill.provisions.splice(provisionIdx, 1);
    }
  }

  // Recalculate bill difficulty after modification
  recalcBillDifficulty(bill);
  recalcBillProvisionDifficulty(bill);

  gameState.actionsLeft--;

  return {
    success: true,
    message: `Modified "${provision.name}" in ${bill.name}. Difficulty is now ${Math.round(bill.difficulty * 100)}%.`,
    bill
  };
}

// Re-import these locally since the import from votes.js might cause circular issues
function recalcBillDifficulty(bill) {
  let totalDiffMod = 0;
  if (bill.amendments) {
    bill.amendments.forEach(a => { totalDiffMod += a.difficultyMod; });
  }
  bill.difficulty = clamp(bill.baseDifficulty + totalDiffMod, 0.1, 1.0);
}

function recalcBillProvisionDifficulty(bill) {
  let totalDiffMod = 0;
  if (bill.provisions) {
    bill.provisions.forEach(p => { totalDiffMod += p.difficultyMod; });
  }
  bill.difficulty = clamp(bill.difficulty + totalDiffMod, 0.1, 1.0);
}

/**
 * Add an amendment to a bill in committee.
 *
 * @param {number} billId - The bill ID
 * @param {number} amendIdx - Index into the AMENDMENTS array
 * @param {object} gameState - Game state
 * @returns {object} { success, message, bill }
 */
export function addAmendmentToBill(billId, amendIdx, gameState) {
  const bill = gameState.bills.find(b => b.id === billId);
  if (!bill) return { success: false, message: 'Bill not found.' };

  const cm = findCommitteeForBill(billId, gameState);
  if (!cm) return { success: false, message: 'Bill is not in committee.' };

  if (gameState.actionsLeft <= 0) return { success: false, message: 'No actions left.' };

  const amendment = AMENDMENTS[amendIdx];
  if (!amendment) return { success: false, message: 'Amendment not found.' };

  // Check max amendments
  if ((bill.amendments || []).length >= 3) {
    return { success: false, message: 'Bill already has the maximum of 3 amendments.' };
  }

  if (!bill.amendments) bill.amendments = [];
  bill.amendments.push(amendment);
  bill.amendmentIds = bill.amendments.map(a => a.id);

  // Recalculate difficulty after adding amendment
  recalcBillDifficulty(bill);
  recalcBillProvisionDifficulty(bill);

  gameState.actionsLeft--;

  return {
    success: true,
    message: `Added "${amendment.name}" amendment to ${bill.name}. Difficulty is now ${Math.round(bill.difficulty * 100)}%.`,
    bill
  };
}

// ============================================================
// COMMITTEE MARKUP (auto-processed at turn end)
// ============================================================

/**
 * Auto-process all committees at end of turn.
 * Pending bills go through a markup vote — they can pass, be amended,
 * or be killed (blocked for 3 turns).
 */
export function processCommitteeMarkup(gameState, addLog) {
  Object.values(gameState.committees).forEach(cm => {
    const stillPending = [];
    cm.pendingBills.forEach(billId => {
      const bill = gameState.bills.find(b => b.id === billId);
      if (!bill || bill.status === 'passed' || bill.status === 'failed' || bill.status === 'killed' || bill.status === 'withdrawn') return;

      const result = runCommitteeVote(cm, bill, gameState.player, gameState.congress, gameState.alliances, gameState);
      delete gameState.playerCommitteeVotes[billId];
      if (result === 'pass') {
        bill.status = 'lobbying';
        if (addLog) addLog('success', '✅ Committee Passes',
          `The ${cm.name} committee voted to advance ${bill.name} to the floor.`, gameState);
      } else if (result === 'amend') {
        bill.difficulty = clamp(bill.difficulty + 0.05, 0.1, 1.0);
        bill.status = 'lobbying';
        if (addLog) addLog('event', '🔧 Committee Amends',
          `The ${cm.name} committee amended ${bill.name}, increasing difficulty slightly.`, gameState);
      } else {
        bill.committeeStrikes = (bill.committeeStrikes || 0) + 1;
        if (bill.committeeStrikes >= 2) {
          bill.status = 'killed';
          if (addLog) addLog('failure', '💀 Bill Killed',
            `${bill.name} failed markup again in ${cm.name} and has been permanently killed.`, gameState);
        } else {
          cm.killedBills.push({ billId, turnKilled: gameState.turn });
          bill.status = 'blocked';
          if (addLog) addLog('failure', '🚫 Bill Blocked',
            `${bill.name} failed markup in ${cm.name}. Blocked for 3 turns.`, gameState);
        }
      }
    });
    cm.pendingBills = stillPending;

    // Clean up expired killed bills — expired ones re-enter pending
    const expired = cm.killedBills.filter(kb => (gameState.turn - kb.turnKilled) >= 3);
    cm.killedBills = cm.killedBills.filter(kb => (gameState.turn - kb.turnKilled) < 3);
    expired.forEach(kb => {
      const bill = gameState.bills.find(b => b.id === kb.billId);
      if (bill && bill.status === 'blocked' && bill.committeeStrikes === 1) {
        bill.status = 'committee';
        if (!cm.pendingBills.includes(bill.id)) {
          cm.pendingBills.push(bill.id);
        }
        if (addLog) addLog('event', 'Bill Unblocked',
          `${bill.name} is no longer blocked and returns to ${cm.name} for markup.`, gameState);
      }
    });
  });
}

/**
 * Request an immediate markup vote on a bill in committee.
 * The player can trigger this manually from the committee detail view.
 */
export function requestCommitteeVote(billId, gameState) {
  const bill = gameState.bills.find(b => b.id === billId);
  if (!bill) return { success: false, message: 'Bill not found.' };

  let targetCm = null;
  Object.values(gameState.committees).forEach(cm => {
    if (cm.pendingBills.includes(billId)) targetCm = cm;
  });
  if (!targetCm) return { success: false, message: 'Bill is not pending in any committee.' };

  const result = runCommitteeVote(targetCm, bill, gameState.player, gameState.congress, gameState.alliances, gameState);
  delete gameState.playerCommitteeVotes[billId];

  if (result === 'pass') {
    bill.status = 'lobbying';
    targetCm.pendingBills = targetCm.pendingBills.filter(id => id !== billId);
    return { success: true, message: `The ${targetCm.name} committee voted to advance your bill to the floor.` };
  } else if (result === 'amend') {
    bill.difficulty = clamp(bill.difficulty + 0.05, 0.1, 1.0);
    bill.status = 'lobbying';
    targetCm.pendingBills = targetCm.pendingBills.filter(id => id !== billId);
    return { success: true, message: `The ${targetCm.name} committee amended your bill. Difficulty slightly increased.` };
  } else {
    bill.committeeStrikes = (bill.committeeStrikes || 0) + 1;
    targetCm.pendingBills = targetCm.pendingBills.filter(id => id !== billId);
    if (bill.committeeStrikes >= 2) {
      bill.status = 'killed';
      return { success: false, message: `The ${targetCm.name} committee voted down ${bill.name} again. The bill has been permanently killed.` };
    } else {
      targetCm.killedBills.push({ billId, turnKilled: gameState.turn });
      bill.status = 'blocked';
      return { success: false, message: `The ${targetCm.name} committee voted down your bill. Blocked for 3 turns. (1 more strike = permanent kill)` };
    }
  }
}

/**
 * Withdraw a bill from committee or floor consideration.
 * Removes it from any committee's pending/killed lists and marks it as withdrawn.
 */
export function withdrawBill(billId, gameState) {
  const bill = gameState.bills.find(b => b.id === billId);
  if (!bill) return { success: false, message: 'Bill not found.' };
  if (bill.status === 'passed' || bill.status === 'failed' || bill.status === 'killed' || bill.status === 'withdrawn') {
    return { success: false, message: 'This bill cannot be withdrawn.' };
  }

  bill.status = 'withdrawn';
  Object.values(gameState.committees).forEach(cm => {
    cm.pendingBills = cm.pendingBills.filter(id => id !== billId);
    cm.killedBills = cm.killedBills.filter(kb => kb.billId !== billId);
  });
  gameState.player.reputation = Math.max(0, gameState.player.reputation - 3);

  return { success: true, message: `"${bill.name}" has been withdrawn. Reputation -3.` };
}