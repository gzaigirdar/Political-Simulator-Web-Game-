// ============================================================
// SPEECH & MEDIA APPEARANCE SYSTEM
// ============================================================
// Handles floor addresses (chamber speeches) and media appearances
// (TV interviews, press conferences, rallies).
// Each speech type affects influence, reputation, and approval differently.

import { rand, clamp } from './utils.js';

/**
 * Make a speech on the chamber floor or to the media.
 *
 * @param {object} topic - Topic object from TOPIC_CATEGORIES
 * @param {string} venue - 'chamber' or 'media'
 * @param {object} player - The player object (mutated directly)
 * @returns {object} { message: string, influenceGain: number, reputationGain: number, approvalGain: number }
 */
export function processSpeech(topic, venue, player) {
  const baseGain = venue === 'chamber' ? 3 : 4;
  const influenceGain = Math.round(baseGain * (topic.inflBonus || 1.0) * (0.8 + Math.random() * 0.4));
  const reputationGain = Math.round((baseGain - 1) * (topic.repBonus || 1.0) * (0.8 + Math.random() * 0.4));
  const approvalGain = Math.round(baseGain * (topic.appBonus || 1.0) * (0.8 + Math.random() * 0.4));

  // Apply gains (bounded 0-200 for influence/reputation, 0-100 for approval)
  player.influence = Math.min(200, player.influence + influenceGain);
  player.reputation = Math.min(200, player.reputation + reputationGain);
  player.approval = Math.min(100, player.approval + approvalGain);
  player.speechesGiven = (player.speechesGiven || 0) + 1;

  const venueLabel = venue === 'chamber' ? 'chamber floor' : 'media';
  const emoji = topic.emoji || '🎤';

  return {
    message: `${emoji} You address the ${venueLabel} on <strong>${topic.name}</strong>. Influence +${influenceGain}, Reputation +${reputationGain}, Approval +${approvalGain}.`,
    influenceGain,
    reputationGain,
    approvalGain
  };
}

/**
 * Generate a speech description based on the topic and venue.
 * Pure flavor text — no game effect.
 */
export function getSpeechFlavorText(topicId, venue) {
  const flavors = {
    economy: 'discussing economic growth and fiscal responsibility',
    healthcare: 'advocating for healthcare access and cost reduction',
    education: 'championing education investment and student support',
    infrastructure: 'calling for infrastructure modernization and jobs',
    security: 'emphasizing national security and defense readiness',
    immigration: 'addressing immigration reform and border policy',
    unity: 'appealing for bipartisanship and unity',
    reform: 'pushing for government reform and transparency',
    jobs: 'fighting for workers rights and fair wages',
    future: 'painting a vision for America\'s future',
    taxes: 'laying out tax policy priorities',
    climate: 'urging action on climate and clean energy'
  };

  const base = flavors[topicId] || 'speaking on an important issue';
  return venue === 'chamber'
    ? `You take the floor and deliver a passionate speech ${base}.`
    : `You appear before the media, ${base}.`;
}