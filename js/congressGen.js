// ============================================================
// CONGRESS GENERATION
// ============================================================
// Handles creating the 45 NPC members of Congress at game start.
// Each member gets a name, party, ideology score, personality,
// influence level, and initial loyalty/favor values.
//
// The player's party and ideology influence how loyal NPCs
// of the same party will be toward the player.

import { rand, pick } from './utils.js';
import { PERSONALITIES } from './gameState.js';

/** Name pools for generating unique member names */
const FIRST_NAMES = [
  'James','Mary','John','Patricia','Robert','Jennifer','Michael','Linda','David','Elizabeth',
  'William','Barbara','Richard','Susan','Joseph','Jessica','Sarah','Daniel','Karen','Christopher',
  'Charles','Lisa','Brian','Nancy','Kevin','Betty','Steven','Margaret','Paul','Sandra','Steven','Donna',
  'Andrew','Carol','Joshua','Ruth','Kenneth','Sharon','Steven','Michelle','Kevin','Laura','Brian','Kimberly',
  'George','Deborah','Timothy','Emily','Ronald','Amy','Eric','Anna','Stephen','Katherine','Larry','Christine',
  'Justin','Sarah','Scott','Leah','Benjamin','Hannah','Nathan','Grace'
];

const LAST_NAMES = [
  'Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez',
  'Hernandez','Lopez','Gonzalez','Wilson','Anderson','Thomas','Taylor','Moore','Jackson','Martin',
  'Lee','Perez','Thompson','White','Harris','Sanchez','Clark','Ramirez','Lewis','Robinson',
  'Walker','Young','Allen','King','Wright','Scott','Torres','Nguyen','Hill','Flores',
  'Cruz','Griffin','Morris','Reed','Cook','Morgan','Bell','Murphy','Bailey','Rivera'
];

/**
 * Generate the full 45-member Congress.
 * Party distribution: ~40% Democrat, ~40% Republican, ~20% Independent.
 *
 * @param {string} playerParty - 'Democrat', 'Republican', or 'Independent'
 * @param {number} playerIdeology - 0-100 ideology score
 * @returns {Array} Array of member objects
 */
export function generateCongress(playerParty, playerIdeology) {
  const totalMembers = 45;
  const partyDistribution = {
    Democrat: Math.floor(totalMembers * 0.40),
    Republican: Math.floor(totalMembers * 0.40),
    Independent: totalMembers - Math.floor(totalMembers * 0.40) - Math.floor(totalMembers * 0.40)
  };

  const members = [];
  const usedNames = new Set();

  /**
   * Create a single NPC member with randomized attributes.
   * Ensures unique names across all members.
   */
  function createMember(party) {
    let name;
    do {
      name = pick(FIRST_NAMES) + ' ' + pick(LAST_NAMES);
    } while (usedNames.has(name));
    usedNames.add(name);

    const personality = pick(PERSONALITIES);
    const ideology = party === 'Democrat' ? rand(10, 40) :
                     party === 'Republican' ? rand(60, 95) :
                     rand(30, 70);
    const influence = rand(5, 80);

    return {
      name: name,
      party: party,
      ideology: ideology,
      personality: personality,
      influence: influence,
      // Loyalty to the player — higher if same party
      loyalty: party === playerParty ? rand(60, 100) : rand(10, 50),
      favorWithPlayer: 0,
      lobbied: false,
      lobbyResult: null,
      lobbiedBillId: null
    };
  }

  // Generate members for each party
  for (let i = 0; i < partyDistribution.Democrat; i++) members.push(createMember('Democrat'));
  for (let i = 0; i < partyDistribution.Republican; i++) members.push(createMember('Republican'));
  for (let i = 0; i < partyDistribution.Independent; i++) members.push(createMember('Independent'));

  // Shuffle the array so party blocks are randomized
  for (let i = members.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [members[i], members[j]] = [members[j], members[i]];
  }

  return members;
}