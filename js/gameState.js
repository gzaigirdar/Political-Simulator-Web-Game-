// ============================================================
// GAME STATE CONSTRUCTOR & CONSTANTS
// ============================================================
// This module defines the shape of the GameState object and
// provides a factory function to create a fresh state.
// No game logic here — just structure and defaults.

/**
 * Career rank progression.
 * Each rank has a name and the influence required to achieve it.
 * The player starts at "Freshman Representative" (req: 0).
 */
export const RANKS = [
  { name: "Freshman Representative", req: 0 },
  { name: "Junior Representative", req: 15 },
  { name: "Senior Representative", req: 30 },
  { name: "Committee Chair", req: 50 },
  { name: "Majority Whip", req: 75 },
  { name: "Minority Leader", req: 100 },
  { name: "Majority Leader", req: 125 },
  { name: "Speaker of the House", req: 150 }
];

/**
 * Personality types for NPC members.
 * Each affects how the member votes, responds to lobbying, etc.
 */
export const PERSONALITIES = [
  { type: "Principled", desc: "Votes based on conviction" },
  { type: "Loyal Party Member", desc: "Always follows party line" },
  { type: "Swing Voter", desc: "Cannot be predicted easily" },
  { type: "Corrupt", desc: "Can be swayed with favors" },
  { type: "Ambitious", desc: "Responsive to influence" },
  { type: "Ideological", desc: "Strongly aligned with party base" }
];

/**
 * Speech topic categories for floor addresses and media appearances.
 * Each has modifiers for how it affects influence, reputation, and approval.
 */
export const TOPIC_CATEGORIES = [
  { id: 'economy', name: 'Economy', emoji: '💰', desc: 'Jobs, growth, and fiscal policy', inflBonus: 1.3, repBonus: 0.7, appBonus: 1.0 },
  { id: 'healthcare', name: 'Healthcare', emoji: '🏥', desc: 'Access, costs, and public health', inflBonus: 0.8, repBonus: 1.0, appBonus: 1.2 },
  { id: 'education', name: 'Education', emoji: '📚', desc: 'Schools, funding, and student debt', inflBonus: 0.8, repBonus: 1.2, appBonus: 1.0 },
  { id: 'infrastructure', name: 'Infrastructure', emoji: '🏗️', desc: 'Roads, bridges, and broadband', inflBonus: 1.2, repBonus: 0.8, appBonus: 1.0 },
  { id: 'security', name: 'National Security', emoji: '🛡️', desc: 'Defense, cyber, and homeland', inflBonus: 1.0, repBonus: 0.8, appBonus: 1.0 },
  { id: 'immigration', name: 'Immigration', emoji: '🌍', desc: 'Border policy and reform', inflBonus: 0.8, repBonus: 0.8, appBonus: 1.2 },
  { id: 'unity', name: 'Unity & Bipartisanship', emoji: '🤝', desc: 'Cross-party cooperation', inflBonus: 0.7, repBonus: 1.3, appBonus: 1.0 },
  { id: 'reform', name: 'Government Reform', emoji: '⚖️', desc: 'Ethics, transparency, and voting rights', inflBonus: 0.8, repBonus: 1.2, appBonus: 1.0 },
  { id: 'jobs', name: 'Jobs & Labor', emoji: '👷', desc: 'Wages, unions, and workforce', inflBonus: 1.0, repBonus: 0.7, appBonus: 1.3 },
  { id: 'future', name: 'The Future', emoji: '🔮', desc: 'Innovation, climate, and long-term vision', inflBonus: 1.0, repBonus: 1.0, appBonus: 1.0 },
  { id: 'taxes', name: 'Tax Policy', emoji: '🧾', desc: 'Tax reform and fiscal responsibility', inflBonus: 1.0, repBonus: 0.8, appBonus: 1.0 },
  { id: 'climate', name: 'Climate & Energy', emoji: '🌿', desc: 'Environment and clean energy', inflBonus: 0.8, repBonus: 1.0, appBonus: 1.2 }
];

/**
 * Create a fresh GameState object.
 * Call this when starting a new game. It returns a clean state
 * with all fields initialized to defaults.
 *
 * @param {object} playerConfig - { name, party, state, ideology }
 * @returns {object} A new GameState
 */
export function createGameState(playerConfig) {
  return {
    // --- Player ---
    player: {
      name: playerConfig.name || "Representative Smith",
      party: playerConfig.party,
      state: playerConfig.state || "Unknown",
      ideology: playerConfig.ideology || 50,
      influence: 10,
      reputation: 10,
      approval: 50,
      rank: 0,
      politicalCapital: 0,
      billsPassed: 0,
      billsFailed: 0,
      membersLobbied: 0,
      speechesGiven: 0
    },

    // --- World ---
    congress: [],         // Array of NPC member objects
    bills: [],            // Array of bill objects introduced this game
    turn: 1,
    actionsLeft: 4,
    maxActions: 4,
    logEntries: [],
    won: false,

    // --- Diplomacy ---
    promises: [],         // Vote promises made to members
    pressureRelations: {}, // memberName -> turns remaining under pressure

    // --- Committees ---
    committees: {},       // Committee objects keyed by id

    // --- Alliances ---
    alliances: {},        // memberName -> { loyal, joinedTurn }
    promisedPositions: [], // { memberName, position, committeeId, fulfilled }

    // --- Leadership (Speaker assigns) ---
    leadership: {
      majorityLeader: null,
      majorityWhip: null
    },

    // --- Speakership ---
    candidates: [],
    speaker: null,
    speakerElectionTurn: 10,
    speakerRaceActive: false,
    playerSpeakerVotes: {},
    speakerDeals: [],

    // --- Bill creation wizard (temp state) ---
    pendingBillSelection: null,

    // --- Player committee votes ---
    playerCommitteeVotes: {}  // { billId: 'yea' | 'nay' }
  };
}