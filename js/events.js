// ============================================================
// RANDOM EVENTS & HEADLINE GENERATORS
// ============================================================
// These are triggered at the start of each turn to create
// narrative variety and shift the political landscape.
// The events here are pure data — the trigger logic is in main.js.

/**
 * Random events that can fire at the start of a turn.
 * Each has:
 *   title    - Category label (e.g. "📰 BREAKING NEWS")
 *   headline - The actual news text shown in the log
 *   effect   - Function(gameState) that applies side effects and returns a description string
 */
export const RANDOM_EVENTS = [
  {
    title: "📰 BREAKING NEWS",
    headline: "National crisis grips the nation as economy faces uncertainty",
    effect: (g) => { g.player.approval = Math.max(10, g.player.approval - 5); return "Your approval drops as crisis uncertainty spreads."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Bipartisan coalition forms around infrastructure spending bill",
    effect: (g) => { return "Bipartisan support grows! Your influence in coalition building rises."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Scandal rocks the Capitol as ethics investigation launched",
    effect: (g) => {
      g.player.approval = Math.min(100, g.player.approval + 10);
      return "Scandal creates vacuum. Your relative approval rises.";
    }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Presidential address sets new tone for legislative session",
    effect: (g) => { return "The political climate shifts. New opportunities for legislation emerge."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Midterm election fears energize base voters nationwide",
    effect: (g) => {
      g.player.approval = Math.min(100, g.player.approval + 5);
      return "Base energized! Your approval among core supporters increases.";
    }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Supreme Court ruling reshapes political landscape",
    effect: (g) => { return "New legal precedents create legislative opportunities."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Mass protest movements demand congressional action",
    effect: (g) => {
      g.player.approval = Math.max(10, g.player.approval - 3);
      return "Public pressure intensifies. The political temperature rises.";
    }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Foreign policy crisis demands immediate congressional response",
    effect: (g) => { return "International events test legislative leadership."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Tech giant merger sparks antitrust debate in Washington",
    effect: (g) => { return "New regulatory questions dominate the political conversation."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Historic infrastructure bill gains momentum in both parties",
    effect: (g) => {
      g.player.influence = Math.min(200, g.player.influence + 5);
      return "Infrastructure focus creates opportunities for influence building.";
    }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Healthcare debate intensifies as costs spiral nationwide",
    effect: (g) => { return "Healthcare emerges as the defining issue of the session."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Congressional approval ratings hit historic low",
    effect: (g) => {
      g.player.approval = Math.max(10, g.player.approval - 8);
      return "Public trust in government erodes. All members feel the pressure.";
    }
  }
];

/**
 * Newspaper-style headline prefixes for the game log.
 * Picked randomly to add variety to log entries.
 */
export const HEADLINES = [
  "📰 The Daily Chronicle: ",
  "📰 Washington Post: ",
  "📰 The Capitol Hill Reporter: ",
  "📰 National Times: ",
  "📰 The Federal Register: "
];

/**
 * Trigger a random event and add it to the game log.
 * Called at the beginning of each turn from main.js.
 *
 * @param {object} gameState - The current GameState
 * @param {function} addLogFn - Reference to the UI's addLog function
 */
export function triggerRandomEvent(gameState, addLogFn) {
  const event = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
  const effectDesc = event.effect(gameState);
  addLogFn('headline', event.title, event.headline + ' — ' + effectDesc, gameState);
}