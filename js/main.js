// ============================================================
// MAIN ENTRY POINT
// ============================================================
// This file is the single entry point for the game.
// It sets up all event listeners, initializes the game state,
// and coordinates the turn loop.
//
// Loaded via <script type="module" src="js/main.js"> in index.html

import { createGameState, RANKS } from './gameState.js';
import { generateCongress } from './congressGen.js';
import { initCommittees, processCommitteeMarkup } from './committees.js';
import { fulfillAlliancePromises, checkUnfulfilledPromises } from './alliances.js';
import { runSpeakerElection, checkRank } from './speakership.js';
import { triggerRandomEvent } from './events.js';
import { calculateSupport } from './votes.js';
import { pick, rand, clamp } from './utils.js';
import { BILL_TEMPLATES } from './billData.js';

import {
  setGameStateRef,
  selectParty,
  getSelectedParty,
  updateUI,
  addLog,
  showModal,
  closeModal,
  showCommitteeModal,
  closeCommitteeModal,
  showCoalitionModal,
  closeCoalitionModal,
  openIntroduceBillModal,
  openCallForVoteModal,
  openLobbyModal,
  openSpeechModal,
  openSpeakerRaceView,
  openCommitteeBoard,
  openCoalitionView,
  viewStats,
  viewMembers,
  showWinScreen,
  openAdminPanel
} from './ui.js';

// ============================================================
// GAME STATE (module-scoped, not global)
// ============================================================
let gameState = null;

// ============================================================
// SETUP (called once when DOM is ready)
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  console.log('🏛️ Congress Simulator — Module system loaded');

  // --- Wire up setup screen events ---
  document.querySelectorAll('.party-btn').forEach(btn => {
    btn.addEventListener('click', () => selectParty(btn));
  });

  document.getElementById('start-btn').addEventListener('click', startGame);
  document.getElementById('restart-btn').addEventListener('click', () => {
    location.reload();
  });

  // --- Wire up game screen events ---
  document.getElementById('next-turn-btn').addEventListener('click', nextTurn);

  // Action buttons — wired by ID (no more inline onclick)
  document.getElementById('btn-introduce-bill')?.addEventListener('click', () => {
    if (gameState) openIntroduceBillModal(gameState);
  });
  document.getElementById('btn-call-vote')?.addEventListener('click', () => {
    if (gameState) openCallForVoteModal(gameState);
  });
  document.getElementById('btn-lobby')?.addEventListener('click', () => {
    if (gameState) openLobbyModal(gameState);
  });
  document.getElementById('btn-speech-chamber')?.addEventListener('click', () => {
    if (gameState) openSpeechModal('chamber', gameState);
  });
  document.getElementById('btn-media')?.addEventListener('click', () => {
    if (gameState) openSpeechModal('media', gameState);
  });
  document.getElementById('btn-trade-favor')?.addEventListener('click', () => {
    if (gameState) openLobbyModal(gameState); // tradeFavor is part of the lobby modal
  });
  document.getElementById('btn-view-congress')?.addEventListener('click', () => {
    if (gameState) viewMembers(gameState);
  });
  document.getElementById('btn-view-stats')?.addEventListener('click', () => {
    if (gameState) viewStats(gameState);
  });
  document.getElementById('btn-committees')?.addEventListener('click', () => {
    if (gameState) openCommitteeBoard(gameState);
  });
  document.getElementById('btn-coalition')?.addEventListener('click', () => {
    if (gameState) openCoalitionView(gameState);
  });
  document.getElementById('btn-speaker-race')?.addEventListener('click', () => {
    if (gameState) openSpeakerRaceView(gameState);
  });
  document.getElementById('btn-no-confidence')?.addEventListener('click', () => {
    if (gameState) callNoConfidenceFromUI();
  });
  document.getElementById('btn-admin-panel')?.addEventListener('click', () => {
    if (gameState) openAdminPanel(gameState);
  });

  // Modal close buttons
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.getElementById('committee-modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeCommitteeModal();
  });
  document.getElementById('coalition-modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeCoalitionModal();
  });
  document.getElementById('admin-overlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) window.closeAdminPanel();
  });
  document.getElementById('admin-close-btn')?.addEventListener('click', () => {
    window.closeAdminPanel();
  });
  document.querySelectorAll('.admin-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      window.switchAdminTab(tab.dataset.tab);
    });
  });

  // Chamber vote skip button
  document.getElementById('chamber-skip-btn')?.addEventListener('click', () => {
    document.getElementById('chamber-overlay').classList.remove('active');
  });
});

// ============================================================
// START GAME
// ============================================================

function startGame() {
  const nameInput = document.getElementById('player-name').value.trim();
  const stateSelect = document.getElementById('player-state');
  const state = stateSelect.value || pick([
    'Alabama','California','Texas','New York','Florida','Pennsylvania',
    'Ohio','Illinois','Virginia','Arizona'
  ]);

  const party = getSelectedParty();
  if (!party) {
    alert('Please select a political party!');
    return;
  }

  // Determine player ideology based on party
  const ideology = party === 'Democrat' ? rand(15, 35) :
                   party === 'Republican' ? rand(65, 85) :
                   rand(35, 65);

  // Create game state
  gameState = createGameState({
    name: nameInput || "Representative Smith",
    party,
    state,
    ideology
  });

  // Generate congress and committees
  gameState.congress = generateCongress(party, ideology);
  initCommittees(gameState);

  // Start as Speaker (testing option)
  if (document.getElementById('start-as-speaker').checked) {
    gameState.speaker = gameState.player.name;
    gameState.player.influence = 150;
    gameState.player.rank = 7; // Speaker of the House
    addLog('event', '⚡ Speaker Mode', 'You start as Speaker of the House for testing.', gameState);
  }

  // Expose gameState reference for UI onclick handlers
  setGameStateRef(gameState);

  // Show game screen
  document.getElementById('setup-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.add('active');

  // Initial UI update
  updateUI(gameState);

  // Welcome log
  addLog('event', 'Welcome to the House',
    `${gameState.player.name} takes their seat representing ${gameState.player.state}. ` +
    `As a ${gameState.player.party}, the journey through Congress begins.`,
    gameState);

  addLog('headline', 'The Daily Chronicle',
    'A new congressional session begins. The nation watches.',
    gameState);

  const speakerMem = gameState.congress.find(m => m.name === gameState.speaker);
  if (speakerMem) {
    const speakerPartyTag = speakerMem.party.toLowerCase();
    addLog('event', '🗳️ Speaker of the House',
      `<strong>${gameState.speaker}</strong> <span class="member-party-tag ${speakerPartyTag}">${speakerMem.party}</span> presides as Speaker. ` +
      `The next election will be at Turn ${gameState.speakerElectionTurn}.`,
      gameState);
  }
}

// ============================================================
// NEXT TURN
// ============================================================

function nextTurn() {
  if (!gameState) return;

  // Check if player won
  if (gameState.won) {
    showWinScreen();
    return;
  }

  // Turn end processing
  processCommitteeMarkup(gameState, addLog);
  fulfillAlliancePromises(gameState);

  // Check for broken promises
  const brokenCount = checkUnfulfilledPromises(gameState);
  if (brokenCount > 0) {
    addLog('failure', '⚠️ Broken Promises',
      `You failed to fulfill ${brokenCount} promise(s). Reputation and relationships damaged.`,
      gameState);
  }

  // Run speaker election if race is active
  if (gameState.speakerRaceActive) {
    const electionResult = runSpeakerElection(gameState);
    if (electionResult && electionResult.won) {
      gameState.won = true;
      showWinScreen();
      updateUI(gameState);
      return;
    }
    if (electionResult) {
      addLog('headline', '🗳️ Speaker Election',
        electionResult.winner === gameState.player.name
          ? `You won the speaker election with ${electionResult.playerVotes}/${electionResult.totalVotes} votes!`
          : `${electionResult.winner} won the speaker election. You got ${electionResult.playerVotes} votes.`,
        gameState);
    }
  }

  // Advance turn and reset actions
  gameState.turn++;
  gameState.actionsLeft = gameState.maxActions;

  // Decay pressure relations
  Object.keys(gameState.pressureRelations).forEach(name => {
    gameState.pressureRelations[name]--;
    if (gameState.pressureRelations[name] <= 0) {
      delete gameState.pressureRelations[name];
    }
  });

  // Leadership bonuses
  if (gameState.leadership) {
    if (gameState.leadership.majorityLeader === gameState.player.name) {
      gameState.player.influence = Math.min(200, gameState.player.influence + 2);
    }
    if (gameState.leadership.majorityWhip === gameState.player.name) {
      gameState.player.influence = Math.min(200, gameState.player.influence + 1);
    }
  }

  // Trigger random event (70% chance)
  if (Math.random() < 0.7) {
    triggerRandomEvent(gameState, addLog);
  }

  // Check rank advancement
  const rankName = checkRank(gameState);
  if (rankName === 'Speaker of the House') {
    gameState.won = true;
    showWinScreen();
  }

  // Trigger floor vote bill every 3 turns
  if (gameState.turn % 3 === 0 && !gameState.won) {
    if (!gameState.speakerElectionTurn || gameState.turn !== gameState.speakerElectionTurn - 1) {
      setTimeout(() => triggerFloorVoteBill(), 400);
    }
  }

  updateUI(gameState);
  addLog('event', '📅 New Turn',
    `Turn ${gameState.turn} begins. You have ${gameState.maxActions} action points.`,
    gameState);
}

// ============================================================
// NO-CONFIDENCE (accesses speakership module)
// ============================================================

function callNoConfidenceFromUI() {
  if (!gameState) return;
  import('./speakership.js').then(mod => {
    const result = mod.callNoConfidence(gameState);
    if (result.success) {
      addLog('headline', '⚡ No Confidence Vote Passes', result.message, gameState);
    } else {
      addLog('failure', '❌ No Confidence Fails', result.message, gameState);
    }
    updateUI(gameState);
  });
}

// ============================================================
// FLOOR VOTE BILL (every 3 turns, except last before election)
// ============================================================
let pendingFloorVoteBill = null;

function triggerFloorVoteBill() {
  if (!gameState || gameState.won) return;

  const categories = Object.keys(BILL_TEMPLATES);
  const category = pick(categories);
  const bill = pick(BILL_TEMPLATES[category]);

  const leaningLabel = bill.left > 0.3 ? 'Progressive' : bill.left < -0.3 ? 'Conservative' : 'Moderate';
  const leaningColor = bill.left > 0.3 ? '#2ecc71' : bill.left < -0.3 ? '#e74c3c' : '#f39c12';

  const displayProvs = bill.provisions ? bill.provisions.slice(0, 3) : [];

  let html = `<h2>📜 Floor Vote: ${bill.name}</h2>`;
  html += `<div style="background:#0f3460; border-radius:8px; padding:16px; margin:12px 0;">
    <p style="color:#f39c12; margin-bottom:4px;">Category: ${category}</p>
    <p style="color:#888; font-size:0.85em; margin-bottom:12px;">A bill has reached the floor! Your vote will affect how other members and the public view you.</p>
    <h4 style="color:#3498db; margin-bottom:6px;">Key Provisions:</h4>`;
  displayProvs.forEach(p => {
    html += `<div style="padding:2px 0; font-size:0.82em; color:#ccc;">• ${p.name}</div>`;
  });
  html += `<p style="margin-top:12px; font-size:0.9em;">Leaning: <span style="color:${leaningColor}; font-weight:600;">${leaningLabel}</span></p>`;
  html += `</div>`;

  html += `<div style="display:flex; gap:12px; margin-top:16px;">
    <button class="modal-btn primary" onclick="castFloorVote(${bill.left}, 'yes')" style="flex:1; background:#2ecc71;">✅ Vote Yea</button>
    <button class="modal-btn primary" onclick="castFloorVote(${bill.left}, 'no')" style="flex:1; background:#e74c3c;">❌ Vote Nay</button>
  </div>`;

  pendingFloorVoteBill = bill.name;
  showModal(html);
}

window.castFloorVote = function(billLeaning, vote) {
  closeModal();

  const billName = pendingFloorVoteBill || 'Unknown Bill';
  pendingFloorVoteBill = null;

  const playerIdeology = gameState.player.ideology;

  const isLeftBill = billLeaning > 0.2;
  const isRightBill = billLeaning < -0.2;
  const playerIsLeft = playerIdeology < 40;
  const playerIsRight = playerIdeology > 60;

  let votedWithIdeology = false;
  if (vote === 'yes') {
    votedWithIdeology = (isLeftBill && playerIsLeft) || (isRightBill && playerIsRight) || (!isLeftBill && !isRightBill && !playerIsLeft && !playerIsRight);
  } else {
    votedWithIdeology = (isLeftBill && playerIsRight) || (isRightBill && playerIsLeft);
  }

  let repChange = 0, approvalChange = 0, popChange = 0, inflChange = 0;

  repChange += votedWithIdeology ? rand(2, 5) : -rand(0, 2);
  approvalChange += votedWithIdeology ? rand(1, 3) : -rand(1, 2);

  gameState.congress.forEach(m => {
    const mIsLeft = m.ideology < 40;
    const mIsRight = m.ideology > 60;

    if (vote === 'yes') {
      if ((isLeftBill && mIsLeft) || (isRightBill && mIsRight) || (!isLeftBill && !isRightBill && !mIsLeft && !mIsRight)) {
        m.favorWithPlayer += rand(3, 8);
      } else {
        m.favorWithPlayer = Math.max(0, m.favorWithPlayer - rand(2, 5));
      }
    } else {
      if ((isLeftBill && mIsRight) || (isRightBill && mIsLeft)) {
        m.favorWithPlayer += rand(3, 8);
      } else {
        m.favorWithPlayer = Math.max(0, m.favorWithPlayer - rand(1, 4));
      }
    }
  });

  popChange = vote === 'yes' ? rand(3, 8) : -rand(2, 5);
  inflChange = vote === 'yes' ? rand(1, 3) : rand(0, 2);

  gameState.player.reputation = Math.max(0, gameState.player.reputation + repChange);
  gameState.player.approval = clamp(gameState.player.approval + approvalChange, 0, 100);
  gameState.player.populationSupport = clamp((gameState.player.populationSupport || 0) + popChange, 0, 150);
  gameState.player.influence = Math.max(0, gameState.player.influence + inflChange);

  if (!gameState.floorVotes) gameState.floorVotes = [];
  gameState.floorVotes.push({ billName, vote, turn: gameState.turn, leaning: billLeaning });

  const voteLabel = vote === 'yes' ? 'FOR' : 'AGAINST';
  addLog('action', `🗳️ Floor Vote: ${voteLabel}`,
    `You voted ${voteLabel} on <strong>${billName}</strong>.<br>` +
    `<span style="color:#888;">Rep ${repChange >= 0 ? '+' : ''}${repChange} | ` +
    `Approv ${approvalChange >= 0 ? '+' : ''}${approvalChange}% | ` +
    `Support ${popChange >= 0 ? '+' : ''}${popChange}</span>`,
    gameState);

  updateUI(gameState);
};

// ============================================================
// EXPOSE WINDOW HELPERS FOR DYNAMIC HTML onclick
// ============================================================
// The bill wizard generates HTML with onclick attributes that need
// module-scoped functions. We expose what's needed on window.

window.openIntroduceBillModal = () => {
  if (gameState) openIntroduceBillModal(gameState);
};
window.closeModal = () => closeModal();
