// ============================================================
// UI RENDERING — MODALS, DOM UPDATES, LOG, ANIMATIONS
// ============================================================
// All functions in this file interact with the DOM.
// They import logic functions for calculations but handle
// all the HTML string building and element manipulation here.

import { RANKS, TOPIC_CATEGORIES } from './gameState.js';
import { BILL_TEMPLATES, AMENDMENTS } from './billData.js';
import { calculateSupport, getAmendmentBonuses, runFloorVote, recalcBillDifficulty, recalcBillProvisionDifficulty, estimateBillSupportBreakdown } from './votes.js';
import { COMMITTEE_DEFS, requestCommitteeJoin, challengeChair, requestCommitteeVote, findCommitteeForBill, estimateMemberCommitteeSupport, getMemberStanceLabel, negotiateWithCommitteeMember, modifyBillProvision, addAmendmentToBill, generateMemberDemands, calcFloorVoteApproach, getMemberCommitteeStance, withdrawBill } from './committees.js';
import { ALLIANCE_OFFER_WEIGHTS, countSharedCommittees, processAllianceOffer, removeAlliance } from './alliances.js';
import { countSpeakerVotes, checkRank, declareSpeakerCandidacy } from './speakership.js';
import { rand, pick, clamp, getPartyColor, getMemberIdeologyLabel, getMemberByName } from './utils.js';
import { HEADLINES } from './events.js';
import { lobbyMember } from './lobbying.js';
import { processSpeech, getSpeechFlavorText } from './speeches.js';

// ============================================================
// MODAL HELPERS
// ============================================================

/** Show the main modal overlay with content */
export function showModal(html) {
  document.getElementById('modal-content').innerHTML = html;
  document.getElementById('modal-overlay').classList.add('active');
}

/** Close the main modal overlay */
export function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
}

/** Show the committee modal overlay */
export function showCommitteeModal(html) {
  document.getElementById('committee-modal-content').innerHTML = html;
  document.getElementById('committee-modal-overlay').classList.add('active');
}

/** Close the committee modal overlay */
export function closeCommitteeModal() {
  document.getElementById('committee-modal-overlay').classList.remove('active');
}

/** Show the coalition modal overlay */
export function showCoalitionModal(html) {
  document.getElementById('coalition-modal-content').innerHTML = html;
  document.getElementById('coalition-modal-overlay').classList.add('active');
}

/** Close the coalition modal overlay */
export function closeCoalitionModal() {
  document.getElementById('coalition-modal-overlay').classList.remove('active');
}

// ============================================================
// SETUP SCREEN
// ============================================================

let selectedParty = null;

/** Handle party button click on the setup screen */
export function selectParty(el) {
  document.querySelectorAll('.party-btn').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  selectedParty = el.dataset.party;
}

/** Get the currently selected party */
export function getSelectedParty() {
  return selectedParty;
}

// ============================================================
// MAIN UI UPDATE
// ============================================================

/**
 * Update all UI elements to reflect the current GameState.
 * Called after every action and at the start of each turn.
 */
export function updateUI(gameState) {
  const p = gameState.player;

  // Player identity
  document.getElementById('player-name-display').textContent = p.name;
  document.getElementById('player-party-display').textContent = `${p.party} · ${p.state}`;

  // Avatar
  const avatar = document.getElementById('player-avatar');
  avatar.textContent = p.name.charAt(0);
  avatar.className = p.party.toLowerCase();

  // Stats bars
  updateStat('influence', p.influence, 200);
  updateStat('reputation', p.reputation, 200);
  updateStat('approval', p.approval, 100);

  // Turn display
  document.getElementById('turn-number').textContent = gameState.turn;

  // Actions display
  const actionsEl = document.getElementById('actions-count');
  if (actionsEl) {
    actionsEl.textContent = `${gameState.actionsLeft} / ${gameState.maxActions}`;
  }

  // Rank
  const rankName = checkRank(gameState);
  document.getElementById('player-rank-display').textContent = rankName;

  // Action buttons
  const callVoteBtn = document.getElementById('btn-call-vote');
  const hasVotableBills = gameState.bills.some(b => b.status === 'introduced' || b.status === 'lobbying');
  callVoteBtn.disabled = !hasVotableBills;

  // Admin panel (speaker only)
  const adminBtn = document.getElementById('btn-admin-panel');
  if (adminBtn) {
    const isSpeaker = gameState.speaker === gameState.player.name;
    adminBtn.style.display = isSpeaker ? '' : 'none';
  }

  // Leadership effects (leader/whip bonuses)
  if (gameState.leadership) {
    if (gameState.leadership.majorityLeader) {
      const isPlayer = gameState.leadership.majorityLeader === gameState.player.name;
      if (isPlayer) gameState.player.influence = Math.min(200, gameState.player.influence);
    }
    if (gameState.leadership.majorityWhip) {
      const isPlayer = gameState.leadership.majorityWhip === gameState.player.name;
      if (isPlayer) gameState.player.influence = Math.min(200, gameState.player.influence);
    }
  }

  // Bill trackers in bottom bar
  renderBillTrackers(gameState);
}

/** Update a single stat bar and value display */
function updateStat(name, value, max) {
  const pct = Math.round((value / max) * 100);
  document.getElementById(`${name}-bar`).style.width = Math.min(pct, 100) + '%';
  document.getElementById(`${name}-val`).textContent = Math.round(value);
}

// ============================================================
// GAME LOG
// ============================================================

/**
 * Add an entry to the game log.
 * Log entries are color-coded by category and animate in.
 */
export function addLog(category, title, description, gameState) {
  const log = document.getElementById('game-log');
  const entry = document.createElement('div');
  entry.className = `log-entry ${category}`;

  const turnInfo = `[Turn ${gameState.turn}]`;
  entry.innerHTML = `
    <div class="log-title">${title}</div>
    <div class="log-desc">${description}</div>
    <div class="log-meta">${turnInfo}</div>
  `;

  log.insertBefore(entry, log.firstChild);

  // Limit log to 50 entries to prevent memory issues
  gameState.logEntries.push({ category, title, description, turn: gameState.turn });
  while (log.children.length > 50) {
    log.removeChild(log.lastChild);
  }
}

// ============================================================
// BILL TRACKERS (bottom bar)
// ============================================================

/** Render the active bill cards in the bottom bar */
function renderBillTrackers(gameState) {
  const container = document.getElementById('bill-trackers');
  const activeBills = gameState.bills.filter(b =>
    b.status !== 'passed' && b.status !== 'failed' && b.status !== 'killed' && b.status !== 'withdrawn'
  );

  if (activeBills.length === 0) {
    container.innerHTML = '<div style="color: #666; font-size: 0.85em;">No active bills. Introduce one to get started!</div>';
    return;
  }

  container.innerHTML = activeBills.map(bill => {
    const supportPct = Math.round((calculateSupport(bill, gameState.player, gameState.congress, gameState.alliances) / gameState.congress.length) * 100);
    const categoryEmoji = getCategoryEmoji(bill.category);
    const provisionCount = bill.provisions ? bill.provisions.length : 0;
    const amendCount = bill.amendments ? bill.amendments.length : 0;
    const cm = findCommitteeForBill(bill.id, gameState);
    const cmName = cm ? `${cm.icon} ${cm.name}` : 'Unassigned';
    const breakdown = estimateBillSupportBreakdown(bill, gameState.player, gameState.congress, gameState.alliances);

    let statusLabel = '';
    let statusColor = '';

    // Find committee for blocked bills too (they're in killedBills, not pendingBills)
    let displayCm = cm;
    if (!displayCm && (bill.status === 'blocked' || bill.status === 'introduced')) {
      displayCm = Object.values(gameState.committees).find(c =>
        c.killedBills.some(kb => kb.billId === bill.id) || c.category === bill.category
      );
    }
    const displayCmName = displayCm ? `${displayCm.icon} ${displayCm.name}` : 'Unassigned';

    if (bill.status === 'introduced' || bill.status === 'committee') {
      statusLabel = '📋 Pending in Committee';
      statusColor = '#3498db';
    } else if (bill.status === 'blocked') {
      const blockCm = Object.values(gameState.committees).find(c => c.killedBills.some(kb => kb.billId === bill.id));
      const kb = blockCm ? blockCm.killedBills.find(kb => kb.billId === bill.id) : null;
      const turnsLeft = kb ? 3 - (gameState.turn - kb.turnKilled) : 0;
      statusLabel = `🚫 Blocked (${Math.max(0, turnsLeft)} turn${turnsLeft !== 1 ? 's' : ''} remaining)`;
      statusColor = '#e67e22';
    } else if (bill.status === 'lobbying') {
      statusLabel = '📜 On Floor';
      statusColor = '#2ecc71';
    } else {
      statusLabel = bill.status.toUpperCase();
      statusColor = '#888';
    }

    const canWithdraw = bill.status !== 'lobbying' && bill.status !== 'passed' && bill.status !== 'failed'
      && bill.status !== 'killed' && bill.status !== 'withdrawn';

    return `
      <div class="bill-card">
        <div class="bill-name">${categoryEmoji} ${bill.name}</div>
        <div class="bill-status ${bill.status}" style="color:${statusColor}">${statusLabel}</div>
        <div class="bill-stats">Support: ${supportPct}% | Est. ${gameState.congress.length - Math.floor(supportPct * gameState.congress.length / 100)} votes needed</div>
        <div class="bill-stats">Yea: ${breakdown.yea} | Nay: ${breakdown.nay} | Undecided: ${breakdown.undecided}</div>
        ${provisionCount > 0 ? `<div class="bill-provisions">📋 ${provisionCount} provision(s)${amendCount > 0 ? ` | 📝 ${amendCount} amendment(s)` : ''}</div>` : ''}
        <div class="bill-category">${bill.category} | ${displayCmName} | Difficulty: ${Math.round(bill.difficulty * 100)}%</div>
        ${canWithdraw ? `<div style="margin-top:6px;"><button class="bill-modify-btn" onclick="withdrawBillFromUI(${bill.id})" style="color:#e74c3c; font-size:0.78em;">🗑️ Withdraw Bill</button></div>` : ''}
        <div class="bill-progress"><div class="bill-progress-fill" style="width:${supportPct}%"></div></div>
      </div>
    `;
  }).join('');
}

/** Get an emoji for a bill category */
function getCategoryEmoji(category) {
  const map = {
    healthcare: '🏥', defense: '🛡️', education: '📚', taxes: '🧾',
    environment: '🌿', immigration: '🌍', economy: '💰', social: '🤝'
  };
  return map[category] || '📜';
}

// ============================================================
// BILL INTRODUCTION WIZARD
// ============================================================

/**
 * Open the "Introduce Bill" modal showing all categories and bill templates.
 */
export function openIntroduceBillModal(gameState) {
  if (gameState.actionsLeft <= 0) {
    addLog('failure', 'No Actions Left', 'You need at least 1 action point.', gameState);
    updateUI(gameState);
    return;
  }

  const activeCount = gameState.bills.filter(b => b.status !== 'passed' && b.status !== 'failed').length;
  if (activeCount >= 2) {
    showModal('<h2>⚠️ Limit Reached</h2><p>You can only have 2 active bills at a time.</p><button class="modal-close" onclick="closeModal()">OK</button>');
    return;
  }

  const categories = Object.keys(BILL_TEMPLATES);
  let html = '<h2>📜 Introduce New Bill</h2>';

  categories.forEach(cat => {
    html += `<h4 style="color:${getPartyColor('')}; margin:12px 0 8px 0; text-transform:capitalize;">${cat}</h4>`;
    BILL_TEMPLATES[cat].forEach((bill, idx) => {
      const isLeft = bill.left > 0;
      const isRight = bill.left < 0;
      const label = isLeft ? '🔵 Left' : isRight ? '🔴 Right' : '⚪ Center';
      html += `<div class="modal-option" onclick="selectBillAndShowAmendments('${cat}', ${idx})">
        <div class="opt-name">${bill.name}</div>
        <div class="opt-detail">Policy: ${label} | Difficulty: ${'⭐'.repeat(Math.ceil(bill.difficulty * 5))} | Leaning: ${bill.left > 0.3 ? 'Progressive' : bill.left < -0.3 ? 'Conservative' : 'Moderate'}</div>
      </div>`;
    });
  });

  html += '<button class="modal-close" onclick="closeModal()">Cancel</button>';
  showModal(html);
}

/**
 * Show amendment selection step of the bill wizard.
 * Called from onclick in the bill selection modal.
 */
window.selectBillAndShowAmendments = function(category, idx) {
  const template = BILL_TEMPLATES[category][idx];
  window.__pendingBillSelection = { category, idx, template };
  window.__pendingAmendments = [];
  window.__pendingProvisions = [];

  let html = '<h2>📝 Step 1 — Select Style Amendments</h2>';
  html += `<p style="color:#3498db; margin-bottom:16px; font-size:0.9em;">📜 <strong>${template.name}</strong></p>`;
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Amendments affect bill difficulty and broad ideology support. Select up to 3.</p>';

  AMENDMENTS.forEach((amend, i) => {
    const supportDesc = [];
    if (amend.supportMod.center > 0) supportDesc.push(`+${amend.supportMod.center*100}% center`);
    if (amend.supportMod.center < 0) supportDesc.push(`${amend.supportMod.center*100}% center`);
    if (amend.supportMod.right > 0) supportDesc.push(`+${amend.supportMod.right*100}% right`);
    if (amend.supportMod.right < 0) supportDesc.push(`${amend.supportMod.right*100}% right`);
    if (amend.supportMod.left > 0) supportDesc.push(`+${amend.supportMod.left*100}% left`);
    if (amend.supportMod.left < 0) supportDesc.push(`${amend.supportMod.left*100}% left`);
    const diffText = amend.difficultyMod > 0 ? `+${amend.difficultyMod}` : amend.difficultyMod;
    const diffColor = amend.difficultyMod > 0 ? '#e74c3c' : amend.difficultyMod < 0 ? '#2ecc71' : '#888';

    html += `<div class="amendment-option" onclick="toggleAmendment(this, ${i})" data-idx="${i}">
      <input type="checkbox" style="display:none;">
      <div class="amendment-header">
        <span class="amendment-icon">${amend.icon}</span>
        <span class="amendment-name">${amend.name}</span>
        <span class="amendment-diff" style="color:${diffColor}">Difficulty: ${diffText}</span>
      </div>
      <div class="amendment-desc">${amend.desc}</div>
      <div class="amendment-effects">${supportDesc.join(' | ')}</div>
    </div>`;
  });

  html += '<div class="amendment-actions"><span id="amendment-count">0</span> / 3 selected</div>';
  html += '<div class="modal-actions"><button class="modal-btn secondary" onclick="openIntroduceBillModal()">← Back</button><button class="modal-btn primary" id="amend-next-btn" onclick="showProvisionSelection()">Next: Select Provisions →</button></div>';
  html += '<button class="modal-close" onclick="closeModal(); window.__pendingBillSelection=null;">Cancel</button>';
  showModal(html);
};

/**
 * Toggle an amendment on/off in the wizard (max 3 selected).
 */
window.toggleAmendment = function(el, amendIdx) {
  const checkbox = el.querySelector('input[type="checkbox"]');
  checkbox.checked = !checkbox.checked;
  el.classList.toggle('selected', checkbox.checked);

  const selectedCount = document.querySelectorAll('.amendment-option.selected').length;
  document.getElementById('amendment-count').textContent = selectedCount;
};

/**
 * Show the provision selection step of the bill wizard.
 */
window.showProvisionSelection = function() {
  const pending = window.__pendingBillSelection;
  if (!pending) return;

  const template = pending.template;
  const provisions = template.provisions || [];

  let html = '<h2>📋 Step 2 — Select Bill Provisions</h2>';
  html += `<p style="color:#3498db; margin-bottom:4px; font-size:0.9em;">📜 <strong>${template.name}</strong></p>`;
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Toggle provisions on/off and set funding amounts where applicable.</p>';

  provisions.forEach((prov, i) => {
    const isFunding = prov.type === 'funding';
    const defaultChecked = i < 3 ? 'checked' : '';
    const selectedClass = i < 3 ? ' selected' : '';
    const fundingColor = prov.leftEffect + prov.rightEffect > 0.1 ? '#2ecc71' : prov.leftEffect + prov.rightEffect < -0.05 ? '#e74c3c' : '#888';

    html += `<div class="provision-option${selectedClass}" onclick="toggleProvision(this, ${i})" data-idx="${i}">
      <input type="checkbox" style="display:none;" ${defaultChecked}>
      <div class="provision-header">
        <span class="provision-icon">${isFunding ? '💰' : '📋'}</span>
        <span class="provision-name">${prov.name}</span>
        <span class="provision-type-tag" style="background:${isFunding ? '#2ecc71' : '#3498db'}; color:#fff; font-size:0.7em; padding:2px 6px; border-radius:4px;">${isFunding ? 'FUNDING' : 'POLICY'}</span>
      </div>
      <div class="provision-desc">${prov.desc}</div>
      <div class="provision-effects" style="color:${fundingColor};">
        Left: ${prov.leftEffect > 0 ? '+' : ''}${prov.leftEffect} | Right: ${prov.rightEffect > 0 ? '+' : ''}${prov.rightEffect} | Difficulty: ${prov.difficultyMod > 0 ? '+' : ''}${prov.difficultyMod}
      </div>
      ${isFunding ? `
      <div class="provision-funding">
        <label style="color:#888; font-size:0.8em;">Funding Amount ($${prov.minAmount}M – $${prov.maxAmount}M):</label>
        <input type="range" class="funding-slider" min="${prov.minAmount}" max="${prov.maxAmount}" value="${prov.defaultAmount}" step="50" oninput="updateFundingDisplay(this, ${i})" onclick="event.stopPropagation();">
        <span class="funding-value" style="color:#f39c12; font-weight:bold;">$${prov.defaultAmount}M</span>
      </div>` : ''}
    </div>`;
  });

  html += '<div class="modal-actions" style="margin-top:12px;">';
  html += '<button class="modal-btn secondary" onclick="window.__pendingBillSelection && selectBillAndShowAmendments(window.__pendingBillSelection.category, window.__pendingBillSelection.idx)">← Back to Amendments</button>';
  html += '<button class="modal-btn primary" onclick="confirmIntroduceBillWithProvisions()">Introduce Bill →</button></div>';
  html += '<button class="modal-close" onclick="closeModal(); window.__pendingBillSelection=null;">Cancel</button>';

  showModal(html);
};

window.toggleProvision = function(el) {
  const checkbox = el.querySelector('input[type="checkbox"]');
  checkbox.checked = !checkbox.checked;
  el.classList.toggle('selected', checkbox.checked);
};

window.updateFundingDisplay = function(input) {
  const parent = input.closest('.provision-option');
  if (parent) {
    const display = parent.querySelector('.funding-value');
    if (display) display.textContent = '$' + input.value + 'M';
  }
};

/**
 * Finalize the bill creation with selected amendments and provisions.
 */
window.confirmIntroduceBillWithProvisions = function() {
  const pending = window.__pendingBillSelection;
  if (!pending) return;

  const selectedAmendEls = document.querySelectorAll('.amendment-option.selected');
  const selectedAmendIds = Array.from(selectedAmendEls).map(el => parseInt(el.dataset.idx));
  const selectedAmendments = selectedAmendIds.map(idx => AMENDMENTS[idx]);

  const provEls = document.querySelectorAll('.provision-option.selected');
  const selectedProvisions = Array.from(provEls).map(el => {
    const idx = parseInt(el.dataset.idx);
    const prov = { ...pending.template.provisions[idx] };
    if (prov.type === 'funding') {
      const slider = el.querySelector('.funding-slider');
      prov.amount = slider ? parseInt(slider.value) : prov.defaultAmount;
    }
    return prov;
  });

  const template = pending.template;

  // Build the bill object
  const bill = {
    id: Date.now(),
    name: template.name,
    category: pending.category,
    left: template.left,
    difficulty: template.difficulty,
    baseDifficulty: template.difficulty,
    support: 0,
    status: 'introduced',
    votesFor: 0,
    votesAgainst: 0,
    abstains: 0,
    introTurn: window.__gameState.turn,
    amendments: selectedAmendments,
    amendmentIds: selectedAmendIds,
    provisions: selectedProvisions,
    provisionIds: selectedProvisions.map(p => p.id),
    committeeStrikes: 0
  };

  // Calculate difficulty
  let totalDiffMod = 0;
  selectedAmendments.forEach(a => { totalDiffMod += a.difficultyMod; });
  bill.difficulty = clamp(bill.baseDifficulty + totalDiffMod, 0.1, 1.0);
  selectedProvisions.forEach(p => { totalDiffMod += p.difficultyMod; });
  bill.difficulty = clamp(bill.difficulty + (selectedProvisions.reduce((s, p) => s + p.difficultyMod, 0)), 0.1, 1.0);

  // Add bill to the game
  window.__gameState.bills.push(bill);
  window.__gameState.actionsLeft--;

  // Auto-assign bill to its matching committee
  const autoCm = Object.values(window.__gameState.committees).find(c => c.category === bill.category);
  if (autoCm && !autoCm.pendingBills.includes(bill.id)) {
    autoCm.pendingBills.push(bill.id);
  }

  // Log the introduction
  const amendNames = selectedAmendments.map(a => `${a.icon} ${a.name}`).join(', ') || 'None';
  const provNames = selectedProvisions.map(p =>
    `${p.type === 'funding' ? '💰' : '📋'} ${p.name}${p.amount ? ' ($' + p.amount + 'M)' : ''}`
  ).join('<br>') || 'None';

  addLog('action', '📜 Bill Introduced',
    `${bill.name}<br>` +
    `<span style="color:#888;">Category: ${pending.category}</span><br>` +
    `<span style="color:#f39c12;">Amendments: ${amendNames}</span><br>` +
    `<span style="color:#3498db;">Provisions:<br>${provNames}</span>`,
    window.__gameState);

  window.__pendingBillSelection = null;
  updateUI(window.__gameState);
  closeModal();
};

// ============================================================
// VOTE / LOBBY MODALS
// ============================================================

/** Open the "Call for Vote" modal listing active bills */
export function openCallForVoteModal(gameState) {
  const activeBills = gameState.bills.filter(b => b.status === 'introduced' || b.status === 'lobbying');
  if (activeBills.length === 0) {
    addLog('failure', 'No Bills to Vote On', 'Lobby members first, then call for a vote.', gameState);
    updateUI(gameState);
    return;
  }

  let html = '<h2>🗳️ Call for Vote</h2><p>Select a bill to put to a vote:</p>';
  activeBills.forEach(bill => {
    const supportPct = Math.round((calculateSupport(bill, gameState.player, gameState.congress, gameState.alliances) / gameState.congress.length) * 100);
    html += `<div class="modal-option" onclick="showChamberVoteAnimation(${bill.id})">
      <div class="opt-name">${bill.name}</div>
      <div class="opt-detail">Estimated support: ${supportPct}% | Status: ${bill.status}</div>
    </div>`;
  });
  html += '<button class="modal-close" onclick="closeModal()">Cancel</button>';
  showModal(html);
}

/** Open the lobby modal showing all members */
export function openLobbyModal(gameState) {
  if (gameState.actionsLeft <= 0) {
    addLog('failure', 'No Actions Left', 'You need at least 1 action point.', gameState);
    updateUI(gameState);
    return;
  }

  let html = '<h2>🤝 Lobby Members</h2>';
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Select a member to persuade, trade favors, or propose an alliance.</p>';

  gameState.congress.forEach((member, idx) => {
    const partyTag = `<span class="member-party-tag ${member.party.toLowerCase()}">${member.party}</span>`;
    const alignmentLabel = getMemberIdeologyLabel(member.ideology);
    const isAllied = gameState.alliances[member.name]?.loyal;
    const alliedTag = isAllied ? ' <span style="color:#2ecc71; font-size:0.8em;">🤝 Allied</span>' : '';

    html += `<div class="member-card">
      <div class="member-header">
        <span class="member-name">${member.name} ${partyTag}${alliedTag}</span>
        <span class="member-influence">Infl: ${member.influence}</span>
      </div>
      <div class="member-info">${alignmentLabel} | ${member.personality.type} | Favor: ${member.favorWithPlayer}%</div>
      <div class="lobby-actions">
        <button class="lobby-btn" onclick="openMemberInteractionModal('${member.name}')">💬 Talk</button>
      </div>
    </div>`;
  });

  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showModal(html);
}

/** Lobby a member for support/opposition on a bill (called from lobby modal) */
window.lobbyForBill = function(memberIdx, target) {
  const gameState = window.__gameState;
  const member = gameState.congress[memberIdx];
  const activeBills = gameState.bills.filter(b => b.status === 'introduced' || b.status === 'lobbying');
  if (activeBills.length === 0) {
    addLog('failure', 'No Active Bills', 'Introduce a bill first before lobbying.', gameState);
    updateUI(gameState);
    return;
  }

  // Pick the most recently introduced bill
  const bill = activeBills[activeBills.length - 1];
  const result = lobbyMember(member, bill, gameState.player, target);

  if (result.success) {
    member.lobbied = true;
    member.lobbyResult = target;
    member.lobbiedBillId = bill.id;
    addLog('success', '🤝 Lobbying Success', result.message, gameState);
  } else {
    addLog('failure', '🤝 Lobbying Failed', result.message, gameState);
  }

  gameState.actionsLeft--;
  updateUI(gameState);
  closeModal();
};


// ============================================================
// SPEECH MODALS
// ============================================================

/** Open the speech topic selection modal */
export function openSpeechModal(venue, gameState) {
  if (gameState.actionsLeft <= 0) {
    addLog('failure', 'No Actions Left', 'You need at least 1 action point.', gameState);
    updateUI(gameState);
    return;
  }

  const venueLabel = venue === 'chamber' ? 'Address Colleagues' : 'Media Appearance';
  const venueEmoji = venue === 'chamber' ? '🎤' : '📺';

  let html = `<h2>${venueEmoji} ${venueLabel}</h2>`;
  html += `<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Choose a topic to address:</p>`;

  TOPIC_CATEGORIES.forEach(topic => {
    html += `<div class="modal-option" onclick="deliverSpeech('${topic.id}', '${venue}')">
      <div class="opt-name">${topic.emoji} ${topic.name}</div>
      <div class="opt-detail">${topic.desc} | Influence: x${topic.inflBonus} Rep: x${topic.repBonus} App: x${topic.appBonus}</div>
    </div>`;
  });

  html += '<button class="modal-close" onclick="closeModal()">Cancel</button>';
  showModal(html);
}

/** Deliver a speech and apply its effects */
window.deliverSpeech = function(topicId, venue) {
  const gameState = window.__gameState;
  const topic = TOPIC_CATEGORIES.find(t => t.id === topicId);
  if (!topic) return;

  const result = processSpeech(topic, venue, gameState.player);
  gameState.actionsLeft--;

  addLog('action', venue === 'chamber' ? '🎤 Floor Speech' : '📺 Media Appearance',
    result.message, gameState);
  updateUI(gameState);
  closeModal();
};

// ============================================================
// ALLIANCE OFFER MODAL
// ============================================================

/** Open the alliance offer modal for a specific member */
window.openAllianceOfferModal = function(memberIdx) {
  const gameState = window.__gameState;
  const member = gameState.congress[memberIdx];
  if (!member) return;
  if (gameState.alliances[member.name]?.loyal) {
    addLog('event', 'Already Allied', `${member.name} is already part of your coalition.`, gameState);
    return;
  }
  if (gameState.actionsLeft <= 0) {
    addLog('failure', 'No Actions Left', 'You need at least 1 action point.', gameState);
    updateUI(gameState);
    return;
  }

  const ideologyDiff = Math.abs(member.ideology - gameState.player.ideology);
  const ideologyMatch = 1 - ideologyDiff / 100;
  const alignmentLabel = ideologyMatch > 0.7 ? 'Strongly Aligned' : ideologyMatch > 0.4 ? 'Somewhat Aligned' : 'Poorly Aligned';
  const alignmentColor = ideologyMatch > 0.7 ? '#2ecc71' : ideologyMatch > 0.4 ? '#f39c12' : '#e74c3c';

  let html = `<h2>🤝 Alliance Offer</h2>`;
  html += `<div class="member-card" style="margin-bottom:16px;">
    <div class="member-header">
      <span class="member-name">${member.name}</span>
      <span class="member-party-tag ${member.party.toLowerCase()}">${member.party}</span>
    </div>
    <div class="member-info">
      ${getMemberIdeologyLabel(member.ideology)} | ${member.personality.type}<br>
      Influence: ${member.influence} | Favor: ${member.favorWithPlayer}%
    </div>
    <div style="font-size:0.8em; margin-top:6px;">
      Alignment: <span style="color:${alignmentColor};">${alignmentLabel}</span>
      <span style="color:#888;"> (${Math.round(ideologyMatch * 100)}%)</span>
    </div>
  </div>`;
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Choose what to offer:</p>';

  // Committee seat offer
  const availableCommittees = Object.values(gameState.committees)
    .filter(c => !c.members.includes(member.name) && c.members.length < c.seats);
  if (availableCommittees.length > 0) {
    const commOptions = availableCommittees.map(c =>
      `<option value="${c.id}">${c.icon} ${c.name} (${c.members.length}/${c.seats} seats)</option>`
    ).join('');
    html += `<div class="offer-card">
      <div class="offer-header"><span class="offer-icon">🏛️</span> Committee Seat</div>
      <div class="offer-tag high">Weight: +${Math.round(ALLIANCE_OFFER_WEIGHTS.committee * 100)}%</div>
      <div class="offer-desc">Offer a seat on a committee.</div>
      <select id="offer-committee-select" class="offer-select">${commOptions}</select>
      <button class="lobby-btn" onclick="processAllianceOfferFromUI(${memberIdx}, 'committee', document.getElementById('offer-committee-select').value)">🏛️ Make Offer</button>
    </div>`;
  }

  // Chair leadership offer
  const memberCommittees = Object.values(gameState.committees)
    .filter(c => c.members.includes(member.name) && c.chair !== member.name);
  if (memberCommittees.length > 0) {
    const chairOptions = memberCommittees.map(c =>
      `<option value="${c.id}">${c.icon} ${c.name}</option>`
    ).join('');
    html += `<div class="offer-card">
      <div class="offer-header"><span class="offer-icon">👑</span> Committee Chair</div>
      <div class="offer-tag very-high">Weight: +${Math.round(ALLIANCE_OFFER_WEIGHTS.chair * 100)}%</div>
      <div class="offer-desc">Promise to make them chair when you become Speaker.</div>
      <select id="offer-chair-select" class="offer-select">${chairOptions}</select>
      <button class="lobby-btn" onclick="processAllianceOfferFromUI(${memberIdx}, 'chair', document.getElementById('offer-chair-select').value)">👑 Make Offer</button>
    </div>`;
  }

  // Vote promise
  html += `<div class="offer-card">
    <div class="offer-header"><span class="offer-icon">📜</span> Vote Promise</div>
    <div class="offer-tag medium">Weight: +${Math.round(ALLIANCE_OFFER_WEIGHTS.vote * 100)}%</div>
    <div class="offer-desc">Promise to vote with them on their next bill. Costs 3 political capital.</div>
    <button class="lobby-btn" onclick="processAllianceOfferFromUI(${memberIdx}, 'vote', null)">📜 Make Offer</button>
  </div>`;

  html += '<button class="modal-close" onclick="closeModal()">Cancel</button>';
  showModal(html);
};

/** Process an alliance offer from the UI */
window.processAllianceOfferFromUI = function(memberIdx, offerType, detail) {
  const gameState = window.__gameState;
  const result = processAllianceOffer(memberIdx, offerType, detail, gameState);

  if (result.success) {
    addLog('success', '✅ Alliance Formed', result.message, gameState);
  } else {
    addLog('failure', '❌ Offer Rejected', result.message, gameState);
  }

  updateUI(gameState);
  closeModal();
};

// ============================================================
// SPEAKERSHIP UI
// ============================================================

/** Open the speaker race view */
export function openSpeakerRaceView(gameState) {

  if (!gameState.speakerRaceActive) {
    if (gameState.speaker && gameState.turn < gameState.speakerElectionTurn) {
      const turnsLeft = gameState.speakerElectionTurn - gameState.turn;
      let html = '<h2>🗳️ Speaker of the House</h2>';
      html += `<p style="color:#888; font-size:0.85em;">Current Speaker: <strong>${gameState.speaker}</strong></p>`;
      html += `<p style="color:#f39c12;">Next election in ${turnsLeft} turn(s) (Turn ${gameState.speakerElectionTurn})</p>`;
      html += `<p style="color:#888; font-size:0.85em; margin-top:8px;">Build your coalition before the election!</p>`;
      if (!gameState.candidates.includes(gameState.player.name)) {
        html += `<button class="modal-btn primary" onclick="declareSpeakerCandidacyFromUI()" style="margin-top:12px;">🗳️ Declare Candidacy</button>`;
      }
      html += '<button class="modal-close" onclick="closeModal()">Close</button>';
      showCommitteeModal(html);
      return;
    }

    let html = '<h2>🗳️ Speaker of the House</h2>';
    html += '<p style="color:#888; font-size:0.85em;">The House needs a Speaker! The next election is at Turn 10.</p>';
    html += `<p style="color:#f39c12;">Current turn: ${gameState.turn} | Election: Turn ${gameState.speakerElectionTurn}</p>`;
    html += '<button class="modal-btn primary" onclick="declareSpeakerCandidacyFromUI()" style="margin-top:12px;">🗳️ Declare Candidacy</button>';
    html += '<button class="modal-close" onclick="closeModal()">Close</button>';
    showCommitteeModal(html);
    return;
  }

  // Race is active — show vote counts
  const myVotes = countSpeakerVotes(gameState);
  let html = '<h2>🗳️ Speaker Race</h2>';
  html += '<p style="color:#f39c12; margin-bottom:12px;">An election is in progress!</p>';

  html += '<div style="margin:12px 0; padding:16px; background:rgba(52,152,219,0.1); border-radius:8px; border:1px solid #3498db;">';
  html += `<div style="font-size:1.2em; font-weight:700;">Your Projected Votes: <span style="color:#2ecc71;">${myVotes}</span>/45</div>`;
  html += '</div>';

  html += '<div style="margin:12px 0;">';
  gameState.candidates.forEach(name => {
    if (name === gameState.player.name) return;
    const member = getMemberByName(name, gameState);
    const partyTag = member ? `<span class="member-party-tag ${member.party.toLowerCase()}">${member.party}</span>` : '';
    const infl = member ? member.influence : 0;
    html += `<div style="padding:8px; background:rgba(0,0,0,0.2); border-radius:4px; margin-bottom:4px; display:flex; justify-content:space-between;">
      <span>${name} ${partyTag}</span>
      <span style="color:#888;">Infl: ${infl}</span>
    </div>`;
  });
  html += '</div>';

  html += '<button class="modal-close" onclick="closeCommitteeModal()">Close</button>';
  showCommitteeModal(html);
}

/** Declare speaker candidacy from UI */
window.declareSpeakerCandidacyFromUI = function() {
  const gameState = window.__gameState;
  const result = declareSpeakerCandidacy(gameState);

  if (result.success) {
    addLog('headline', '🗳️ Speaker Race Begins!', result.message, gameState);
  } else {
    addLog('failure', '❌ Cannot Declare', result.message, gameState);
  }
  updateUI(gameState);
  openSpeakerRaceView(gameState);
};

// ============================================================
// COMMITTEE NEGOTIATION UI (NEW)
// ============================================================

/**
 * Open the negotiation panel for a bill that's in committee.
 * Shows member stances and allows negotiating/modifying provisions.
 */
export function openNegotiationModal(billId, gameState) {
  if (!gameState) gameState = window.__gameState;
  const bill = gameState.bills.find(b => b.id === billId);
  if (!bill) return;
  const cm = findCommitteeForBill(billId, gameState);
  if (!cm) {
    addLog('failure', 'Not in Committee', 'This bill is no longer in committee — it may have progressed to the floor.', gameState);
    return;
  }

  const cmDef = COMMITTEE_DEFS.find(d => d.id === cm.id);

  let html = `<h2>🤝 Negotiate: ${cmDef.icon} ${cm.name}</h2>`;
  html += `<p style="color:#3498db; font-size:0.9em; margin-bottom:4px;">📜 <strong>${bill.name}</strong></p>`;
  html += `<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Difficulty: ${Math.round(bill.difficulty * 100)}% | Actions left: ${gameState.actionsLeft}</p>`;

  // Section 1: Member stances
  html += '<h4 style="color:#f39c12; margin:12px 0 8px 0;">👥 Committee Member Stances</h4>';
  html += '<p style="color:#888; font-size:0.8em; margin-bottom:8px;">Negotiate with members to secure their support before the markup vote.</p>';

  cm.members.forEach(name => {
    const member = getMemberByName(name, gameState);
    if (!member) return;

    if (name === gameState.player.name) {
      const pVote = gameState.playerCommitteeVotes[bill.id];
      const voteLabel = pVote === 'yea' ? '<span style="color:#2ecc71; font-weight:600;">✅ Voting Yea</span>'
        : pVote === 'nay' ? '<span style="color:#e74c3c; font-weight:600;">❌ Voting Nay</span>'
        : '<span style="color:#888; font-weight:600;">⬜ Vote Not Set</span>';
      html += `<div class="member-card" style="display:flex; justify-content:space-between; align-items:center; padding:10px; border-left:3px solid #e94560;">
        <div style="flex:1;">
          <span style="font-weight:600; color:#e94560;">${gameState.player.name} (You)</span>
          <span class="member-party-tag ${gameState.player.party.toLowerCase()}">${gameState.player.party}</span>
          <div style="font-size:0.78em; color:#888; margin-top:2px;">Infl: ${gameState.player.influence}</div>
        </div>
        <div style="text-align:right; min-width:120px;">
          ${voteLabel}
          <div style="margin-top:4px; display:flex; gap:4px; justify-content:flex-end;">
            <button class="lobby-btn" onclick="setNegotiationPlayerVote(${billId}, 'yea')" style="padding:4px 8px; font-size:0.75em;${pVote === 'yea' ? ' background:#2ecc71; color:#fff;' : ''}">✅ Yea</button>
            <button class="lobby-btn" onclick="setNegotiationPlayerVote(${billId}, 'nay')" style="padding:4px 8px; font-size:0.75em;${pVote === 'nay' ? ' background:#e74c3c; color:#fff;' : ''}">❌ Nay</button>
          </div>
        </div>
      </div>`;
      return;
    }

    const supportChance = estimateMemberCommitteeSupport(member, bill, gameState.player, gameState.alliances);
    const stance = getMemberStanceLabel(supportChance);
    const partyTag = `<span class="member-party-tag ${member.party.toLowerCase()}">${member.party}</span>`;
    const isAllied = gameState.alliances[name]?.loyal;

    html += `<div class="member-card" style="display:flex; justify-content:space-between; align-items:center; padding:10px;">
      <div style="flex:1;">
        <span style="font-weight:600;">${member.name}</span> ${partyTag}
        ${isAllied ? '<span style="color:#2ecc71; font-size:0.8em;">🤝</span>' : ''}
        <div style="font-size:0.78em; color:#888; margin-top:2px;">Infl: ${member.influence} | Favor: ${member.favorWithPlayer}%</div>
      </div>
      <div style="text-align:right; min-width:120px;">
        <span style="color:${stance.color}; font-weight:600;">${stance.emoji} ${stance.label}</span>
        <div style="margin-top:4px;">
          <button class="lobby-btn" onclick="negotiateCommitteeMemberFromUI('${name}', ${billId})" style="padding:4px 8px; font-size:0.75em;">🤝 Negotiate</button>
        </div>
      </div>
    </div>`;
  });

  // Section 2: Provisions (modify funding / remove)
  if (bill.provisions && bill.provisions.length > 0) {
    html += '<h4 style="color:#3498db; margin:16px 0 8px 0;">📋 Provisions</h4>';
    html += '<p style="color:#888; font-size:0.8em; margin-bottom:8px;">Modify provisions to adjust the bill and sway committee members.</p>';

    bill.provisions.forEach((prov, i) => {
      const isFunding = prov.type === 'funding';
      const catColor = isFunding ? '#2ecc71' : '#3498db';
      html += `<div class="provision-option selected" style="padding:10px 14px;">
        <div class="provision-header">
          <span class="provision-icon">${isFunding ? '💰' : '📋'}</span>
          <span class="provision-name" style="font-size:0.85em;">${prov.name}</span>
          <span class="provision-type-tag" style="background:${catColor}; color:#fff; font-size:0.65em; padding:2px 6px; border-radius:4px;">${isFunding ? 'FUNDING' : 'POLICY'}</span>
        </div>
        <div class="provision-desc" style="margin-left:38px;">${prov.desc}</div>
        ${isFunding ? `
        <div class="provision-funding" style="margin-left:38px;">
          <label style="color:#888; font-size:0.75em;">Funding:</label>
          <input type="range" class="funding-slider" min="${prov.minAmount}" max="${prov.maxAmount}" value="${prov.amount || prov.defaultAmount}" step="50" oninput="updateNegotiationFunding(this, ${billId}, ${i})" style="max-width:140px;">
          <span class="funding-value" id="neg-fund-${billId}-${i}" style="color:#f39c12; font-weight:bold; font-size:0.85em;">$${(prov.amount || prov.defaultAmount)}M</span>
          <button class="lobby-btn" onclick="applyProvisionFundingFromUI(${billId}, ${i})" style="padding:2px 8px; font-size:0.7em; margin-left:6px;">Apply</button>
        </div>` : ''}
      </div>`;
    });
  }

  // Section 3: Add amendment
  html += '<h4 style="color:#9b59b6; margin:16px 0 8px 0;">📝 Add Amendment</h4>';
  html += '<p style="color:#888; font-size:0.8em; margin-bottom:8px;">Add an amendment to change difficulty and support dynamics (max 3 total).</p>';

  const currentAmendCount = bill.amendments ? bill.amendments.length : 0;
  if (currentAmendCount < 3) {
    const availableAmends = AMENDMENTS.filter(a => !bill.amendmentIds || !bill.amendmentIds.includes(a.id));
    if (availableAmends.length > 0) {
      html += `<select id="neg-amend-select-${billId}" class="offer-select" style="margin-bottom:8px;">`;
      availableAmends.forEach((amend, i) => {
        html += `<option value="${AMENDMENTS.indexOf(amend)}">${amend.icon} ${amend.name} (diff: ${amend.difficultyMod > 0 ? '+' : ''}${amend.difficultyMod})</option>`;
      });
      html += '</select>';
      html += `<button class="lobby-btn" onclick="addAmendmentFromUI(${billId})" style="padding:6px 14px;">➕ Add Amendment</button>`;
    } else {
      html += '<div style="color:#888; font-size:0.8em;">All amendments have been applied.</div>';
    }
  } else {
    html += '<div style="color:#888; font-size:0.8em;">Maximum 3 amendments reached.</div>';
  }

  html += '<div style="margin-top:16px;">';
  html += `<button class="modal-btn primary" onclick="requestCommitteeVoteFromUI(${billId})" style="margin-right:8px;">🗳️ Call Committee Vote</button>`;
  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  html += '</div>';

  showModal(html);
}

/** Negotiate with a committee member */
window.negotiateCommitteeMemberFromUI = function(memberName, billId) {
  const gameState = window.__gameState;
  if (gameState.actionsLeft <= 0) {
    addLog('failure', 'No Actions Left', 'You need at least 1 action point.', gameState);
    updateUI(gameState);
    return;
  }
  const result = negotiateWithCommitteeMember(memberName, billId, gameState);
  if (result.success) {
    addLog('success', '🤝 Negotiation Success', result.message, gameState);
  } else {
    addLog('failure', '🤝 Negotiation Failed', result.message, gameState);
  }
  updateUI(gameState);
  openNegotiationModal(billId, gameState);
};

/** Track pending funding changes */
window.__negFundingChanges = {};

window.updateNegotiationFunding = function(input, billId, provIdx) {
  const display = document.getElementById(`neg-fund-${billId}-${provIdx}`);
  if (display) display.textContent = '$' + input.value + 'M';
  if (!window.__negFundingChanges) window.__negFundingChanges = {};
  if (!window.__negFundingChanges[billId]) window.__negFundingChanges[billId] = {};
  window.__negFundingChanges[billId][provIdx] = parseInt(input.value);
};

/** Apply a funding change to a provision */
window.applyProvisionFundingFromUI = function(billId, provIdx) {
  const gameState = window.__gameState;
  const amount = window.__negFundingChanges?.[billId]?.[provIdx];
  if (!amount) {
    addLog('failure', 'No Change', 'Adjust the slider first, then click Apply.', gameState);
    return;
  }
  const result = modifyBillProvision(billId, provIdx, { amount }, gameState);
  if (result.success) {
    addLog('success', '💰 Funding Adjusted', result.message, gameState);
  } else {
    addLog('failure', '❌ Modification Failed', result.message, gameState);
  }
  updateUI(gameState);
  openNegotiationModal(billId, gameState);
};

/** Set player's vote from the negotiation modal */
window.setNegotiationPlayerVote = function(billId, vote) {
  const gameState = window.__gameState;
  if (gameState.playerCommitteeVotes[billId] === vote) {
    delete gameState.playerCommitteeVotes[billId];
  } else {
    gameState.playerCommitteeVotes[billId] = vote;
  }
  openNegotiationModal(billId, gameState);
};

/** Add an amendment from the negotiation modal */
window.addAmendmentFromUI = function(billId) {
  const gameState = window.__gameState;
  const select = document.getElementById(`neg-amend-select-${billId}`);
  if (!select) return;
  const amendIdx = parseInt(select.value);
  const result = addAmendmentToBill(billId, amendIdx, gameState);
  if (result.success) {
    addLog('success', '📝 Amendment Added', result.message, gameState);
  } else {
    addLog('failure', '❌ Amendment Failed', result.message, gameState);
  }
  updateUI(gameState);
  openNegotiationModal(billId, gameState);
};

// ============================================================
// COMMITTEE UI
// ============================================================

/** Open the committee board */
export function openCommitteeBoard(gameState) {
  renderCommitteeBoard(gameState);
}

/** Render the full committee board */
function renderCommitteeBoard(gameState) {
  let html = '<h2>🏛️ House Committee Board</h2>';
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Committees review bills before floor votes.</p>';

  html += '<div class="committee-grid">';
  COMMITTEE_DEFS.forEach(def => {
    const cm = gameState.committees[def.id];
    if (!cm) return;
    const playerOn = cm.members.includes(gameState.player.name);
    const isChair = cm.chair === gameState.player.name;
    const chairName = cm.chair || 'Vacant';
    const chairMember = getMemberByName(cm.chair, gameState);
    const chairParty = chairMember ? chairMember.party : '';
    const chairPartyTag = chairParty ? `<span class="member-party-tag ${chairParty.toLowerCase()}">${chairParty}</span>` : '';
    const pendingCount = cm.pendingBills.length;
    const killedCount = cm.killedBills.length;

    let statusBadge = '';
    if (isChair) statusBadge = '<span style="color:#f39c12; font-weight:700;">⭐ CHAIR</span>';
    else if (playerOn) statusBadge = '<span style="color:#2ecc71;">✅ Member</span>';
    else statusBadge = '<span style="color:#888;">⬜ Not Serving</span>';

    html += `<div class="committee-card" onclick="openCommitteeDetailFromUI('${def.id}')" style="cursor:pointer;">
      <div class="committee-header">
        <span class="committee-icon">${def.icon}</span>
        <span class="committee-name">${def.name}</span>
      </div>
      <div class="committee-chair">Chair: ${chairName} ${chairPartyTag}</div>
      <div class="committee-status">${statusBadge}</div>
      <div class="committee-meta">📋 ${cm.members.length}/${def.seats} seats | 📜 ${pendingCount} pending${killedCount > 0 ? ` | ❌ ${killedCount} blocked` : ''}</div>
    </div>`;
  });
  html += '</div>';

  // Coalition summary
  const allianceCount = Object.values(gameState.alliances).filter(a => a.loyal).length;
  html += `<div style="margin-top:16px; padding:12px; background:rgba(0,0,0,0.3); border-radius:8px; border:1px solid #1a4a8a;">
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <span style="font-weight:600;">🤝 Your Coalition: <span style="color:#3498db;">${allianceCount}</span> allied members</span>
      <span style="color:#888; font-size:0.85em;">+${allianceCount * 2}% vote influence</span>
    </div>
  </div>`;

  // Speaker race summary
  if (gameState.speakerRaceActive) {
    const myVotes = countSpeakerVotes(gameState);
    html += `<div style="margin-top:12px; padding:12px; background:rgba(243,156,18,0.1); border-radius:8px; border:1px solid #f39c12;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-weight:600; color:#f39c12;">🗳️ Speaker Race Active</span>
        <span style="color:#fff;">Your projected votes: ${myVotes}/45</span>
      </div>
      <button class="modal-btn primary" onclick="closeModal(); openSpeakerRaceView(window.__gameState)" style="margin-top:8px; padding:8px 16px; font-size:0.85em;">View Speaker Race →</button>
    </div>`;
  } else if (gameState.speaker) {
    html += `<div style="margin-top:12px; padding:12px; background:rgba(46,204,113,0.05); border-radius:8px; border:1px solid #2ecc71;">
      <span style="font-weight:600;">🏛️ Current Speaker: <span style="color:#f39c12;">${gameState.speaker}</span></span>
      <span style="color:#888; font-size:0.8em; margin-left:12px;">Next election: Turn ${gameState.speakerElectionTurn}</span>
    </div>`;
  }

  html += '<button class="modal-close" onclick="closeModal();">Close</button>';
  showCommitteeModal(html);
}

/** Open a committee detail view */
window.openCommitteeDetailFromUI = function(comId) {
  const gameState = window.__gameState;
  const cm = gameState.committees[comId];
  const def = COMMITTEE_DEFS.find(d => d.id === comId);
  if (!cm || !def) return;

  const playerOn = cm.members.includes(gameState.player.name);
  const isChair = cm.chair === gameState.player.name;
  const chairMember = getMemberByName(cm.chair, gameState);

  let html = `<h2>${def.icon} ${def.name}</h2>`;

  if (chairMember) {
    const partyTag = chairMember.party ? ` <span class="member-party-tag ${chairMember.party.toLowerCase()}">${chairMember.party}</span>` : '';
    html += `<p style="color:#888; font-size:0.85em;">Chair: <strong>${cm.chair}</strong>${partyTag} | Influence: ${chairMember.influence || 'N/A'}</p>`;
  } else {
    html += `<p style="color:#888; font-size:0.85em;">Chair: <em>Vacant</em></p>`;
  }

  html += '<h4 style="color:#3498db; margin:12px 0 8px 0;">👥 Members</h4>';
  cm.members.forEach(name => {
    const m = getMemberByName(name, gameState);
    if (!m) return;
    const isPlayer = name === gameState.player.name;
    const isMemberChair = name === cm.chair;
    const partyTag = m.party ? `<span class="member-party-tag ${m.party.toLowerCase()}">${m.party}</span>` : '';
    const tags = [];
    if (isPlayer) tags.push('<span style="color:#e94560; font-weight:600;">YOU</span>');
    if (isMemberChair) tags.push('<span style="color:#f39c12;">⭐ Chair</span>');

    let stanceHtml = '';
    if (!isPlayer && cm.pendingBills.length > 0) {
      const firstBill = gameState.bills.find(b => b.id === cm.pendingBills[0]);
      if (firstBill) {
        const chance = estimateMemberCommitteeSupport(m, firstBill, gameState.player, gameState.alliances);
        if (chance >= 0.55) stanceHtml = '<span style="color:#2ecc71; font-size:0.78em;">✅ For</span>';
        else if (chance <= 0.40) stanceHtml = '<span style="color:#e74c3c; font-size:0.78em;">❌ Against</span>';
        else stanceHtml = '<span style="color:#f39c12; font-size:0.78em;">🤷 Undecided</span>';
      }
    }

    html += `<div style="display:flex; justify-content:space-between; align-items:center; padding:6px 8px; background:rgba(0,0,0,0.2); border-radius:4px; margin-bottom:4px;">
      <span>${name} ${partyTag} ${stanceHtml}</span>
      <span style="color:#888; display:flex; align-items:center; gap:6px;">
        Infl: ${m.influence} ${tags.join(' ')}
        ${!isPlayer && cm.pendingBills.length > 0 ? `<button class="bill-modify-btn" onclick="closeCommitteeModal(); openMemberInteractionModal('${name}', { type: 'committee', billId: ${cm.pendingBills[0]} })">💬 Chat</button>` : ''}
      </span>
    </div>`;
  });

  // Pending bills
  if (cm.pendingBills.length > 0) {
    html += '<h4 style="color:#f39c12; margin:12px 0 8px 0;">📜 Pending Bills</h4>';
    cm.pendingBills.forEach(billId => {
      const bill = gameState.bills.find(b => b.id === billId);
      if (!bill) return;
      let committeeYea = 0, committeeNay = 0, committeeUndecided = 0;
      cm.members.forEach(name => {
        const m = getMemberByName(name, gameState);
        if (!m) return;
        if (name === gameState.player.name) {
          const pVote = gameState.playerCommitteeVotes[bill.id];
          if (pVote === 'yea') committeeYea++;
          else if (pVote === 'nay') committeeNay++;
          else committeeUndecided++;
          return;
        }
        const chance = estimateMemberCommitteeSupport(m, bill, gameState.player, gameState.alliances);
        if (chance >= 0.55) committeeYea++;
        else if (chance <= 0.40) committeeNay++;
        else committeeUndecided++;
      });
      const pVote = gameState.playerCommitteeVotes[bill.id];
      const pVoteHtml = pVote === 'yea' ? '<span style="color:#2ecc71">✅ Yea</span>'
        : pVote === 'nay' ? '<span style="color:#e74c3c">❌ Nay</span>'
        : '<span style="color:#888">⬜ Not Set</span>';

      html += `<div style="padding:6px 8px; background:rgba(0,0,0,0.15); border-radius:4px; margin-bottom:4px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span>${bill.name}</span>
          <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
            <span style="color:#888; font-size:0.78em;">Your vote: ${pVoteHtml}</span>
            <button class="bill-modify-btn" onclick="setPlayerCommitteeVote(${bill.id}, 'yea')" style="font-size:0.75em;${pVote === 'yea' ? ' background:#2ecc71; color:#fff;' : ''}">✅ Yea</button>
            <button class="bill-modify-btn" onclick="setPlayerCommitteeVote(${bill.id}, 'nay')" style="font-size:0.75em;${pVote === 'nay' ? ' background:#e74c3c; color:#fff;' : ''}">❌ Nay</button>
            <span style="color:#888; font-size:0.78em;">| Yea: ${committeeYea} | Nay: ${committeeNay} | Undecided: ${committeeUndecided}</span>
            <button class="bill-modify-btn" onclick="requestCommitteeVoteFromUI(${bill.id})">🗳️ Call Vote</button>
          </div>
        </div>
      </div>`;
    });
  }

  // Killed bills
  if (cm.killedBills.length > 0) {
    html += '<h4 style="color:#e74c3c; margin:12px 0 8px 0;">❌ Blocked Bills</h4>';
    cm.killedBills.forEach(kb => {
      const bill = gameState.bills.find(b => b.id === kb.billId);
      if (!bill) return;
      const turnsLeft = 3 - (gameState.turn - kb.turnKilled);
      html += `<div style="padding:4px 8px; color:#888; font-size:0.85em;">${bill.name} — unblocked in ${Math.max(0, turnsLeft)} turn(s)</div>`;
    });
  }

  // Actions
  html += '<div style="margin-top:16px; display:flex; gap:8px; flex-wrap:wrap;">';
  if (!playerOn && cm.members.length < def.seats) {
    html += `<button class="modal-btn primary" onclick="requestCommitteeJoinFromUI('${comId}')">📝 Join Committee</button>`;
  } else if (playerOn && !isChair && cm.members.length >= 2) {
    const chairInfluence = chairMember ? chairMember.influence || 0 : 0;
    if (gameState.player.influence > chairInfluence) {
      html += `<button class="modal-btn primary" onclick="challengeChairFromUI('${comId}')">⚔️ Challenge Chair</button>`;
    }
  }
  html += `<button class="modal-btn secondary" onclick="renderCommitteeBoard(window.__gameState)">← Back</button>`;
  html += '</div>';

  html += '<button class="modal-close" onclick="closeCommitteeModal()">Close</button>';
  showCommitteeModal(html);
};

/** Request to join a committee from UI */
window.requestCommitteeJoinFromUI = function(comId) {
  const gameState = window.__gameState;
  const result = requestCommitteeJoin(comId, gameState);

  if (result.success) {
    addLog('success', '✅ Joined Committee', result.message, gameState);
  } else {
    addLog('failure', '❌ Request Denied', result.message, gameState);
  }
  updateUI(gameState);
  openCommitteeDetailFromUI(comId);
};

/** Challenge a committee chair from UI */
window.challengeChairFromUI = function(comId) {
  const gameState = window.__gameState;
  const result = challengeChair(comId, gameState);

  if (result.success) {
    addLog('success', '⭐ New Chair', result.message, gameState);
  } else {
    addLog('failure', '❌ Challenge Failed', result.message, gameState);
  }
  updateUI(gameState);
  openCommitteeDetailFromUI(comId);
};

/** Set the player's committee vote on a pending bill */
window.setPlayerCommitteeVote = function(billId, vote) {
  const gameState = window.__gameState;
  if (gameState.playerCommitteeVotes[billId] === vote) {
    delete gameState.playerCommitteeVotes[billId];
  } else {
    gameState.playerCommitteeVotes[billId] = vote;
  }
  const cm = findCommitteeForBill(billId, gameState);
  if (cm) openCommitteeDetailFromUI(cm.id);
};

/** Withdraw a bill from UI */
window.withdrawBillFromUI = function(billId) {
  const gameState = window.__gameState;
  const result = withdrawBill(billId, gameState);
  if (result.success) {
    addLog('event', '🗑️ Bill Withdrawn', result.message, gameState);
  } else {
    addLog('failure', '❌ Cannot Withdraw', result.message, gameState);
  }
  updateUI(gameState);
};

/** Request a committee vote from UI */
window.requestCommitteeVoteFromUI = function(billId) {
  const gameState = window.__gameState;
  const result = requestCommitteeVote(billId, gameState);

  if (result.success) {
    addLog('success', '✅ Committee Vote', result.message, gameState);
  } else {
    addLog('failure', '❌ Committee Vote Failed', result.message, gameState);
  }
  updateUI(gameState);
  const cm = findCommitteeForBill(billId, gameState);
  if (cm) openCommitteeDetailFromUI(cm.id);
};

// ============================================================
// COALITION VIEW
// ============================================================

/** Open the coalition/ally view */
export function openCoalitionView(gameState) {
  const allies = Object.entries(gameState.alliances).filter(([k, v]) => v.loyal);

  let html = '<h2>🤝 Coalition Members</h2>';

  if (allies.length === 0) {
    html += '<p style="color:#888; font-size:0.85em; margin:12px 0;">You currently have no allies.</p>';
    html += '<button class="modal-close" onclick="closeCoalitionModal()">Close</button>';
    showCoalitionModal(html);
    return;
  }

  const combinedInfluence = allies.reduce((sum, [name, data]) => {
    const member = getMemberByName(name, gameState);
    return sum + (member ? member.influence : 0);
  }, gameState.player.influence);

  html += `<div style="margin:16px 0; padding:16px; background:rgba(52,152,219,0.1); border-radius:8px; border:1px solid #1a4a8a;">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
      <span style="font-weight:600; font-size:1.1em;">🤝 Your Coalition: <span style="color:#3498db;">${allies.length}</span> allied member${allies.length !== 1 ? 's' : ''}</span>
    </div>
    <div style="display:flex; justify-content:space-between;">
      <span style="color:#888; font-size:0.9em;">Combined Influence</span>
      <span style="font-weight:700; color:#2ecc71;">${Math.round(combinedInfluence)}</span>
    </div>
  </div>`;

  allies.sort(([nameA], [nameB]) => nameA.localeCompare(nameB));

  html += '<div style="display:grid; gap:12px; margin:16px 0; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));">';
  allies.forEach(([name, data]) => {
    const member = getMemberByName(name, gameState);
    if (!member) return;
    const partyTag = `<span class="member-party-tag ${member.party.toLowerCase()}">${member.party}</span>`;
    const sharedCommittees = countSharedCommittees(name, gameState);
    const favorPercent = member.favorWithPlayer || 0;

    html += `<div class="coalition-card" style="padding:12px; background:rgba(0,0,0,0.3); border-radius:8px; border:1px solid rgba(255,255,255,0.1);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span style="font-weight:600;">${name} ${partyTag}</span>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:0.85em; color:#888; margin-bottom:4px;">
        <span>Influence: ${Math.round(member.influence)}</span>
      </div>
      <div style="font-size:0.8em; color:#aaa; margin-bottom:8px;">
        Shared committees: <strong>${sharedCommittees}</strong> | Favor: <strong>${favorPercent}%</strong>
      </div>
      <button class="lobby-btn" style="padding:6px 12px; font-size:0.85em;" onclick="removeAllianceFromUI('${name}')">❌ Remove</button>
    </div>`;
  });
  html += '</div>';

  html += '<button class="modal-close" onclick="closeCoalitionModal()">Close</button>';
  showCoalitionModal(html);
}

/** Remove an alliance from UI */
window.removeAllianceFromUI = function(memberName) {
  const gameState = window.__gameState;
  if (!confirm(`Remove ${memberName} from your coalition?`)) return;

  const result = removeAlliance(memberName, gameState);
  addLog('event', 'Alliance Broken', result.message, gameState);
  updateUI(gameState);
  openCoalitionView(gameState);
};

// ============================================================
// STATS & MEMBER VIEWS
// ============================================================

/** View the player's career statistics */
export function viewStats(gameState) {
  const p = gameState.player;
  const rankName = checkRank(gameState);

  let html = '<h2>📊 Your Statistics</h2>';
  html += `<div style="margin:12px 0;">
    <div style="padding:8px 0; border-bottom:1px solid #1a4a8a; display:flex; justify-content:space-between;">
      <span style="color:#888;">Name</span><span>${p.name}</span>
    </div>
    <div style="padding:8px 0; border-bottom:1px solid #1a4a8a; display:flex; justify-content:space-between;">
      <span style="color:#888;">Party</span><span>${p.party}</span>
    </div>
    <div style="padding:8px 0; border-bottom:1px solid #1a4a8a; display:flex; justify-content:space-between;">
      <span style="color:#888;">State</span><span>${p.state}</span>
    </div>
    <div style="padding:8px 0; border-bottom:1px solid #1a4a8a; display:flex; justify-content:space-between;">
      <span style="color:#888;">Rank</span><span style="color:#e94560; font-weight:700;">${rankName}</span>
    </div>
    <div style="padding:8px 0; border-bottom:1px solid #1a4a8a; display:flex; justify-content:space-between;">
      <span style="color:#888;">Influence</span><span style="color:#f39c12;">${Math.round(p.influence)}</span>
    </div>
    <div style="padding:8px 0; border-bottom:1px solid #1a4a8a; display:flex; justify-content:space-between;">
      <span style="color:#888;">Reputation</span><span style="color:#2ecc71;">${Math.round(p.reputation)}</span>
    </div>
    <div style="padding:8px 0; border-bottom:1px solid #1a4a8a; display:flex; justify-content:space-between;">
      <span style="color:#888;">Approval</span><span style="color:#3498db;">${Math.round(p.approval)}%</span>
    </div>
    <div style="padding:8px 0; border-bottom:1px solid #1a4a8a; display:flex; justify-content:space-between;">
      <span style="color:#888;">Bills Passed</span><span>${p.billsPassed}</span>
    </div>
    <div style="padding:8px 0; border-bottom:1px solid #1a4a8a; display:flex; justify-content:space-between;">
      <span style="color:#888;">Bills Failed</span><span>${p.billsFailed}</span>
    </div>
    <div style="padding:8px 0; border-bottom:1px solid #1a4a8a; display:flex; justify-content:space-between;">
      <span style="color:#888;">Members Lobbied</span><span>${p.membersLobbied || 0}</span>
    </div>
    <div style="padding:8px 0; display:flex; justify-content:space-between;">
      <span style="color:#888;">Speeches Given</span><span>${p.speechesGiven || 0}</span>
    </div>
  </div>`;
  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showModal(html);
}

/** View all members of Congress */
export function viewMembers(gameState) {
  let html = '<h2>👥 United States Congress</h2>';
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:12px;">All 45 members of the House of Representatives.</p>';

  // Search bar
  html += `<div style="margin-bottom:12px;">
    <input type="text" id="member-search" placeholder="🔍 Search by name, party, or personality..." oninput="filterMembers()" style="width:100%; padding:8px 12px; background:rgba(0,0,0,0.3); border:1px solid #1a4a8a; border-radius:6px; color:#fff; font-size:0.9em; outline:none; box-sizing:border-box;">
  </div>`;

  // Sort: speaker first, then by influence
  const speakerName = gameState.speaker;
  const sorted = [...gameState.congress].sort((a, b) => {
    if (a.name === speakerName) return -1;
    if (b.name === speakerName) return 1;
    return b.influence - a.influence;
  });

  html += '<div id="member-list">';
  sorted.forEach((member, idx) => {
    const partyTag = `<span class="member-party-tag ${member.party.toLowerCase()}">${member.party}</span>`;
    const isAllied = gameState.alliances[member.name]?.loyal;
    const alliedTag = isAllied ? ' 🤝' : '';
    const isSpeaker = member.name === speakerName;
    const speakerTag = isSpeaker ? ' <span style="color:#f39c12; font-weight:700;">⭐ Speaker</span>' : '';
    const searchStr = `${member.name} ${member.party} ${member.personality.type} ${getMemberIdeologyLabel(member.ideology)}`.toLowerCase();

    html += `<div class="member-card" data-search="${searchStr}">
      <div class="member-header">
        <span class="member-name">${member.name} ${partyTag}${alliedTag}${speakerTag}</span>
        <span class="member-influence">Infl: ${member.influence}</span>
      </div>
      <div class="member-info">${getMemberIdeologyLabel(member.ideology)} | ${member.personality.type} | Favor: ${member.favorWithPlayer}%</div>
      <div class="lobby-actions">
        <button class="lobby-btn" onclick="openMemberInteractionModal('${member.name}')">💬 Talk</button>
      </div>
    </div>`;
  });
  html += '</div>';

  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showModal(html);
}

window.filterMembers = function() {
  const query = document.getElementById('member-search').value.toLowerCase();
  const cards = document.querySelectorAll('#member-list .member-card');
  cards.forEach(card => {
    const searchStr = card.getAttribute('data-search');
    card.style.display = searchStr.includes(query) ? '' : 'none';
  });
};

// ============================================================
// GLOBAL MEMBER INTERACTION MODAL
// ============================================================
// Chat-style modal for interacting with any member.
// Always shows all 3 conversation paths with availability status.
//   1. Convince Floor Vote — promise reciprocity, position, or pressure
//   2. Convince Committee Vote — member demands add/remove changes
//   3. Join Alliance — sequential chain: ask → offer vote → offer position

/**
 * Open the member interaction modal.
 * @param {string} memberName - The member to interact with
 * @param {object} context - { type: 'choice' } shows all options
 *                           { type: 'floor', billId } jumps to floor path
 *                           { type: 'committee', billId } jumps to committee path
 *                           { type: 'alliance' } jumps to alliance path
 */
window.openMemberInteractionModal = function(memberName, context) {
  const gameState = window.__gameState;
  const member = getMemberByName(memberName, gameState);
  if (!member) return;

  if (!context) context = { type: 'choice' };

  const state = {
    memberName,
    member,
    context,
    activePath: null,
    step: 0,
    demands: [],
    demandsAccepted: [],
    demandsRejected: [],
    approachResults: {},
    allianceStep: 0,
    committeeResult: null,
    allianceResult: null,
    chatMessages: [],
    usedOffers: {}
  };

  window.__interactionState = state;
  renderInteractionModal(state);
};

function renderInteractionModal(state) {
  const { member, activePath } = state;
  const gameState = window.__gameState;

  const partyTag = `<span class="member-party-tag ${member.party.toLowerCase()}">${member.party}</span>`;
  const ideologyLabel = getMemberIdeologyLabel(member.ideology);
  const isAllied = gameState.alliances[member.name]?.loyal;

  let html = `<h2>💬 ${member.name} ${partyTag}</h2>`;

  // Member info card
  html += `<div style="padding:12px; background:rgba(0,0,0,0.3); border-radius:8px; border:1px solid rgba(255,255,255,0.1); margin-bottom:16px;">
    <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
      <span>${ideologyLabel} | ${member.personality.type}</span>
      <span>${isAllied ? '🤝 Allied' : ''}</span>
    </div>
    <div style="color:#888; font-size:0.85em;">Influence: ${member.influence} | Favor: ${member.favorWithPlayer}%</div>
  </div>`;

  // Chat history
  html += renderChatHistory(state);

  if (!activePath) {
    html += renderChoiceScreen(state);
  } else if (activePath === 'floor') {
    html += renderFloorVotePath(state);
  } else if (activePath === 'committee') {
    html += renderCommitteeVotePath(state);
  } else if (activePath === 'alliance') {
    html += renderAlliancePath(state);
  }

  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showModal(html);
}

function renderChatHistory(state) {
  const msgs = state.chatMessages || [];
  if (msgs.length === 0) return '';

  const expanded = state._chatExpanded;
  const MAX_VISIBLE = 6;
  const collapsed = !expanded && msgs.length > MAX_VISIBLE;
  const visible = collapsed ? msgs.slice(msgs.length - MAX_VISIBLE) : msgs;

  let html = '<div class="chat-history">';
  if (collapsed) {
    const hidden = msgs.length - MAX_VISIBLE;
    html += `<div class="chat-older" onclick="expandChat()">⋯ ${hidden} earlier message${hidden > 1 ? 's' : ''}</div>`;
  }
  visible.forEach(m => {
    const cls = m.sender === 'member' ? 'chat-message member' : 'chat-message player';
    html += `<div class="${cls}">${m.text}</div>`;
  });
  html += '</div>';
  return html;
}

window.expandChat = function() {
  const state = window.__interactionState;
  state._chatExpanded = true;
  renderInteractionModal(state);
};

// ============================================================
// CHOICE SCREEN — all 3 options with availability
// ============================================================

function renderChoiceScreen(state) {
  const { member } = state;
  const gameState = window.__gameState;
  let html = '';

  // --- Option 1: Convince Floor Vote ---
  const floorBill = gameState.bills.find(b => b.status === 'introduced' || b.status === 'lobbying');
  const floorAvailable = !!floorBill;

  html += `<div class="modal-option" style="border-left:3px solid ${floorAvailable ? '#f39c12' : '#555'}; ${!floorAvailable ? 'opacity:0.5;' : ''}"
    ${floorAvailable ? `onclick="selectInteractionPath('floor', ${floorBill.id})"` : ''}>
    <div class="opt-name">🗳️ Convince Floor Vote</div>
    <div class="opt-detail" style="color:#888; font-size:0.85em;">
      ${floorAvailable
        ? `Persuade ${member.name} to support <strong>${floorBill.name}</strong> on the floor`
        : 'No bill on the floor to vote on'}
    </div>
  </div>`;

  // --- Option 2: Convince Committee Vote ---
  let committeeBill = null;
  let committeeName = '';
  for (const cm of Object.values(gameState.committees)) {
    if (cm.members.includes(member.name) && cm.pendingBills.length > 0) {
      const found = gameState.bills.find(b => b.id === cm.pendingBills[0]);
      if (found) { committeeBill = found; committeeName = cm.name; break; }
    }
  }
  const committeeAvailable = !!committeeBill;

  html += `<div class="modal-option" style="border-left:3px solid ${committeeAvailable ? '#3498db' : '#555'}; ${!committeeAvailable ? 'opacity:0.5;' : ''}"
    ${committeeAvailable ? `onclick="selectInteractionPath('committee', ${committeeBill.id})"` : ''}>
    <div class="opt-name">🏛️ Convince Committee Vote</div>
    <div class="opt-detail" style="color:#888; font-size:0.85em;">
      ${committeeAvailable
        ? `Negotiate with ${member.name} in ${committeeName} on <strong>${committeeBill.name}</strong>`
        : `${member.name} has no pending bills in committee`}
    </div>
  </div>`;

  // --- Option 3: Join Alliance ---
  const isAllied = gameState.alliances[member.name]?.loyal;

  html += `<div class="modal-option" style="border-left:3px solid ${isAllied ? '#2ecc71' : '#9b59b6'}; ${isAllied ? 'opacity:0.5;' : ''}"
    ${!isAllied ? `onclick="selectInteractionPath('alliance')"` : ''}>
    <div class="opt-name">🤝 Join Alliance</div>
    <div class="opt-detail" style="color:#888; font-size:0.85em;">
      ${isAllied
        ? `${member.name} is already part of your coalition`
        : `Recruit ${member.name} into your coalition`}
    </div>
  </div>`;

  return html;
}

window.selectInteractionPath = function(path, billId) {
  const state = window.__interactionState;
  const gameState = window.__gameState;

  state.activePath = path;
  state.step = 0;

  if (path === 'floor' && billId) {
    state.context = { type: 'floor', billId };
  } else if (path === 'committee' && billId) {
    state.context = { type: 'committee', billId };
    // Pre-generate demands
    const bill = gameState.bills.find(b => b.id === billId);
    if (bill) {
      state.demands = generateMemberDemands(state.member, bill, gameState.player);
    }
  } else if (path === 'alliance') {
    state.context = { type: 'alliance' };
  }

  renderInteractionModal(state);
};

window.backToChoiceScreen = function() {
  const state = window.__interactionState;
  state.activePath = null;
  state.step = 0;
  state.demandsAccepted = [];
  state.demandsRejected = [];
  state.allianceStep = 0;
  state.chatMessages = [];
  state.usedOffers = {};
  state._chatExpanded = false;
  state.approachResults = {};
  state.committeeResult = null;
  state.allianceResult = null;
  renderInteractionModal(state);
};

// ============================================================
// CHAT RESPONSE GENERATOR — personality-driven dialogue
// ============================================================

function generateChatResponse(member, context, success, offerType) {
  const p = member.personality.type;
  const lines = RESPONSES[context]?.[offerType]?.[success ? 'success' : 'failure'];
  if (lines && lines[p]) {
    return lines[p][Math.floor(Math.random() * lines[p].length)];
  }
  if (lines && lines.default) {
    return lines.default[Math.floor(Math.random() * lines.default.length)];
  }
  return success ? '"Alright."' : '"No."';
}

const RESPONSES = {
  alliance: {
    ask: {
      success: {
        Principled: ['"Your convictions align with mine. I\'m in."', '"I respect your approach. Count me in."'],
        Corrupt: ['"I like the sound of that. What\'s the real play?"', '"Fine. This better be worth my while."'],
        Ambitious: ['"This coalition has potential. I\'m interested."', '"I\'ve been looking for allies. Deal."'],
        'Loyal Party Member': ['"For the party. Always."', '"If it strengthens our party, I\'m with you."'],
        'Swing Voter': ['"You\'ve convinced me. Let\'s do this."', '"Alright, I\'ll give this a shot."'],
        Ideological: ['"Our values align. I\'ll join you."', '"This is the right path. I\'m in."'],
        default: ['"Alright, you\'ve got me. I\'m in."']
      },
      failure: {
        Principled: ['"I cannot compromise my principles."', '"Not now. Maybe never."'],
        Corrupt: ['"You\'ll need to sweeten the pot."', '"I\'m not convinced this benefits me enough."'],
        Ambitious: ['"Not impressed. Try harder."', '"I don\'t see what\'s in this for me."'],
        'Loyal Party Member': ['"You haven\'t earned my trust yet."', '"The party needs to see more from you first."'],
        'Swing Voter': ['"I\'m not sure about this yet."', '"Ask me again later."'],
        Ideological: ['"We clearly disagree on fundamentals."', '"I can\'t support this direction."'],
        default: ['"No. Not interested."']
      }
    },
    vote: {
      success: {
        Principled: ['"A fair exchange. You have my vote."', '"Mutual support — I can agree to that."'],
        Corrupt: ['"Deal. You vote mine, I vote yours."', '"Quid pro quo. I like it."'],
        Ambitious: ['"A vote trade? Smart. I accept."', '"Reciprocity works for me."'],
        'Loyal Party Member': ['"For party unity. I agree."', '"Solidarity. You have my support."'],
        'Swing Voter': ['"You help me, I help you. Fair."', '"I can work with that."'],
        Ideological: ['"If it advances our shared goals, yes."', '"A strategic partnership. Agreed."'],
        default: ['"Alright, a vote swap. Deal."']
      },
      failure: {
        Principled: ['"I vote based on principle, not deals."', '"That\'s not how this should work."'],
        Corrupt: ['"A vote promise? I need more than that."', '"What else can you offer?"'],
        Ambitious: ['"I need something more substantial."', '"Vote trades aren\'t enough."'],
        'Loyal Party Member': ['"Prove yourself first."', '"The party comes before personal deals."'],
        'Swing Voter': ['"I\'ll decide when the time comes."', '"Not comfortable committing yet."'],
        Ideological: ['"I won\'t trade my vote like currency."', '"No. I stand by my own judgment."'],
        default: ['"Not interested in vote trading."']
      }
    },
    seat: {
      success: {
        Principled: ['"A committee seat would let me do real work. I accept."', '"A position where I can make a difference? Yes."'],
        Corrupt: ['"A seat at the table. Now you\'re talking."', '"I like where this is going. Deal."'],
        Ambitious: ['"A committee seat? That\'s more like it."', '"I\'ve wanted a spot on that committee. Done."'],
        'Loyal Party Member': ['"For the party\'s strength in committee. I accept."', '"A seat to advance our agenda. Yes."'],
        'Swing Voter': ['"A committee seat changes things. I\'m in."', '"Alright, that\'s a real offer."'],
        Ideological: ['"A position to push our values. I agree."', '"A seat to fight for what matters. Deal."'],
        default: ['"A committee seat? You have a deal."']
      },
      failure: {
        Principled: ['"I don\'t trust you to deliver that seat."', '"Empty promises won\'t work."'],
        Corrupt: ['"I want it in writing before I commit."', '"Promises are cheap. Show me proof."'],
        Ambitious: ['"I\'ve been promised seats before. Prove it."', '"Talk is cheap. Get it done first."'],
        'Loyal Party Member': ['"You\'re not in position to promise that yet."', '"When you\'re Speaker, we\'ll talk."'],
        'Swing Voter': ['"That\'s a big promise. I\'ll believe it when I see it."', '"I need more certainty."'],
        Ideological: ['"I won\'t sell my principles for a position."', '"No. Position or not, I vote my conscience."'],
        default: ['"I don\'t believe you can deliver."']
      }
    },
    chair: {
      success: {
        Principled: ['"Chair? I can guide policy from there. Absolutely."', '"Leading a committee is my calling. Deal."'],
        Corrupt: ['"CHAIR? Oh, you have my full attention. Done."', '"Now THAT is an offer I can\'t refuse."'],
        Ambitious: ['"Chair?! You just made this very interesting."', '"I\'ve dreamed of that chair. You have my loyalty."'],
        'Loyal Party Member': ['"As chair I can serve the party best. I accept."', '"A chair to lead our agenda. Yes."'],
        'Swing Voter': ['"Chair? That\'s... wow. You have my vote."', '"I didn\'t expect that offer. I\'m in."'],
        Ideological: ['"A chair to drive real change. I\'m with you."', '"Leading from the front. I accept."'],
        default: ['"Chair? Deal. Absolute deal."']
      },
      failure: {
        Principled: ['"Even a chair can\'t buy my principles."', '"I won\'t be swayed by titles."'],
        Corrupt: ['"I\'ll believe it when I\'m sitting in it."', '"Too good to be true. Prove it."'],
        Ambitious: ['"That\'s a huge promise you can\'t keep."', '"Everyone promises chairs. No one delivers."'],
        'Loyal Party Member': ['"The party should decide chairs, not deals."', '"I won\'t trade my integrity for a title."'],
        'Swing Voter': ['"That seems unlikely. I\'ll believe it later."', '"Too much uncertainty."'],
        Ideological: ['"I won\'t be bought with a title."', '"No. Power shouldn\'t corrupt my judgment."'],
        default: ['"I don\'t trust you can make that happen."']
      }
    }
  },
  floor: {
    reciprocity: {
      success: {
        Principled: ['"Fair is fair. You support mine, I support yours."', '"Mutual respect. You have my vote."'],
        Corrupt: ['"Quid pro quo. I respect that. Deal."', '"You scratch my back..."'],
        Ambitious: ['"Smart trade. I accept."', '"A strategic alliance on this vote. Done."'],
        'Loyal Party Member': ['"For the party\'s cohesion. Yes."', '"Party unity matters. I\'ll support it."'],
        'Swing Voter': ['"You help me, I help you. Fair enough."', '"Alright, I can work with that."'],
        Ideological: ['"If our goals align on this, yes."', '"A principled agreement. I\'m in."'],
        default: ['"Alright, you have my vote."']
      },
      failure: {
        Principled: ['"I vote based on the bill, not on deals."', '"No trade. I decide each vote on its merits."'],
        Corrupt: ['"That offer doesn\'t do much for me."', '"I need something more tangible."'],
        Ambitious: ['"I want more than a vote promise."', '"Not enough. Try something else."'],
        'Loyal Party Member': ['"I need to see how the party feels first."', '"Not yet. Let me think about it."'],
        'Swing Voter': ['"I\'m not comfortable with vote trading."', '"I\'ll pass for now."'],
        Ideological: ['"I don\'t trade votes. Period."', '"No. My vote isn\'t currency."'],
        default: ['"No deal."']
      }
    },
    position: {
      success: {
        Principled: ['"A committee seat would let me do more good. I accept."', '"A position to effect change? Yes."'],
        Corrupt: ['"A seat at the table. I like it. Deal."', '"Now THAT is an offer. You have my vote."'],
        Ambitious: ['"A committee position? You have my support."', '"I\'ve been wanting a spot. Done."'],
        'Loyal Party Member': ['"To better serve the party. I accept."', '"A seat to advance our agenda. Yes."'],
        'Swing Voter': ['"A position? That changes things. I\'m in."', '"Alright, that\'s meaningful. Deal."'],
        Ideological: ['"A seat to push our shared values. I agree."', '"A position to fight for what\'s right. Yes."'],
        default: ['"A position? You have a deal."']
      },
      failure: {
        Principled: ['"I don\'t trade votes for positions."', '"That\'s not why I\'m here."'],
        Corrupt: ['"Promises are cheap. Show me."', '"I\'ve heard that before. No."'],
        Ambitious: ['"Prove you can deliver first."', '"When you\'re Speaker, we\'ll negotiate."'],
        'Loyal Party Member': ['"Let\'s see what the party leadership says."', '"I\'m not comfortable with that arrangement."'],
        'Swing Voter': ['"That\'s a big if. I\'ll pass."', '"Too uncertain for me."'],
        Ideological: ['"I won\'t be bought with titles."', '"No. Power shouldn\'t sway my judgment."'],
        default: ['"Not good enough."']
      }
    },
    pressure: {
      success: {
        Principled: ['"Fine. But I won\'t forget this."', '"You leave me no choice. One time."'],
        Corrupt: ['"Alright, you\'ve made your point. I\'ll comply."', '"Fine. But you owe me."'],
        Ambitious: ['"Careful. I have a long memory. But fine."', '"You play hardball. I respect that. One vote."'],
        'Loyal Party Member': ['"For party harmony. But don\'t push again."', '"Fine. This once."'],
        'Swing Voter': ['"Whoa, okay. I\'ll vote your way."', '"No need for threats. I\'ll do it."'],
        Ideological: ['"I yield. But this doesn\'t change my principles."', '"Fine. But only because I pick my battles."'],
        default: ['"Fine. You win this round."']
      },
      failure: {
        Principled: ['"You think you can bully me? Get out."', '"Threats won\'t work on me. Leave."'],
        Corrupt: ['"You threaten me? I have ways of making you regret that."', '"Big mistake. I don\'t respond to threats."'],
        Ambitious: ['"You think pressure works on me? Wrong move."', '"I don\'t forget enemies. Walk away."'],
        'Loyal Party Member': ['"The party won\'t stand for strong-arm tactics."', '"This isn\'t how we operate. No."'],
        'Swing Voter': ['"Wow. That\'s not how you get my vote."', '"Threatening me? Really? No."'],
        Ideological: ['"I won\'t be intimidated. Ever."', '"Pressure reveals your true character. And it\'s ugly."'],
        default: ['"No. And I won\'t forget this."']
      }
    }
  }
};

// ============================================================
// PATH 1: CONVINCE FLOOR VOTE
// ============================================================

function renderFloorVotePath(state) {
  const { member } = state;
  const gameState = window.__gameState;
  const bill = gameState.bills.find(b => b.id === state.context.billId);
  let html = '';

  // Bill context banner
  if (bill) {
    const stance = getMemberCommitteeStance(member, bill, gameState.player, gameState.alliances);
    const stanceLabel = getMemberStanceLabel(stance);
    html += `<div style="padding:8px 12px; background:rgba(52,152,219,0.1); border-radius:6px; border-left:3px solid #3498db; margin-bottom:12px;">
      <div style="font-weight:600;">📜 ${bill.name}</div>
      <div style="color:${stanceLabel.color}; font-size:0.85em; margin-top:4px;">${stanceLabel.emoji} ${stanceLabel.label}</div>
    </div>`;
  }

  if (member.lobbied && member.lobbiedBillId === state.context.billId) {
    html += `<div style="padding:16px; background:rgba(46,204,113,0.1); border-radius:8px; border:1px solid #2ecc71; margin-bottom:12px;">
      <div style="font-weight:600; color:#2ecc71;">✅ Already Convinced</div>
      <p style="color:#888; margin-top:4px;">${member.name} has already agreed to support this bill on the floor.</p>
    </div>`;
    html += `<button class="modal-btn secondary" onclick="backToChoiceScreen()">← Back</button>`;
    return html;
  }

  const used = state.usedOffers || {};
  const approaches = buildFloorApproaches(member, bill, gameState);
  const untried = approaches.filter(a => !used[a.id]);

  if (untried.length === 0) {
    html += `<div style="padding:16px; background:rgba(231,76,60,0.1); border-radius:8px; border:1px solid #e74c3c; margin-bottom:12px;">
      <div style="font-weight:600; color:#e74c3c;">All Approaches Failed</div>
      <p style="color:#888; margin-top:4px;">${member.name} has rejected every approach. You can't sway them on this bill.</p>
    </div>`;
    html += `<button class="modal-btn secondary" onclick="backToChoiceScreen()">← Back</button>`;
    return html;
  }

  html += '<h4 style="color:#f39c12; margin:12px 0 8px 0;">🗳️ Convince Floor Vote</h4>';
  html += `<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Choose how to persuade ${member.name}:</p>`;

  untried.forEach(a => {
    html += `<div class="modal-option" onclick="resolveFloorOffer('${a.id}')" style="border-left:3px solid ${a.color};">
      <div class="opt-name">${a.icon} ${a.label}</div>
      <div class="opt-detail" style="color:#888; font-size:0.85em;">${a.desc}</div>
      <div style="color:${a.pct >= 50 ? '#2ecc71' : a.pct >= 30 ? '#f39c12' : '#e74c3c'}; font-size:0.8em; margin-top:4px;">~${a.pct}% chance</div>
    </div>`;
  });

  html += `<button class="modal-btn secondary" onclick="backToChoiceScreen()" style="margin-top:12px;">← Back</button>`;
  return html;
}

function buildFloorApproaches(member, bill, gameState) {
  const approaches = [];

  const recChance = calcFloorVoteApproach('reciprocity', member, gameState.player, gameState);
  approaches.push({
    id: 'reciprocity', icon: '🤝', label: 'Promise Reciprocity',
    desc: '"I\'ll vote with you on your next bill"',
    chance: recChance, pct: Math.round(recChance * 100), color: '#2ecc71'
  });

  const posChance = calcFloorVoteApproach('position', member, gameState.player, gameState);
  approaches.push({
    id: 'position', icon: '👑', label: 'Promise Position',
    desc: '"I\'ll give you a committee seat if I become Speaker"',
    chance: posChance, pct: Math.round(posChance * 100), color: '#9b59b6'
  });

  const presChance = calcFloorVoteApproach('pressure', member, gameState.player, gameState);
  approaches.push({
    id: 'pressure', icon: '⚡', label: 'Apply Pressure',
    desc: '"I\'ll vote against your bills if you don\'t help me"',
    chance: presChance, pct: Math.round(presChance * 100), color: '#e74c3c'
  });

  return approaches;
}

window.resolveFloorOffer = function(approach) {
  const state = window.__interactionState;
  const gameState = window.__gameState;
  const { member, context } = state;

  if (gameState.actionsLeft <= 0) {
    addLog('failure', 'No Actions Left', 'You need at least 1 action point.', gameState);
    updateUI(gameState);
    return;
  }

  if (state.usedOffers[approach]) return;
  if (member.lobbied && member.lobbiedBillId === context.billId) return;

  const chance = calcFloorVoteApproach(approach, member, gameState.player, gameState);
  const success = Math.random() < chance;

  gameState.actionsLeft--;
  state.usedOffers[approach] = true;

  const playerMsg = approach === 'reciprocity' ? '"I\'ll vote with you on your next bill. Support me on this one."'
    : approach === 'position' ? '"I can get you a committee position when I\'m Speaker. Help me here."'
    : '"I\'ll remember who helped me — and who didn\'t."';

  state.chatMessages.push({ sender: 'player', text: playerMsg });

  if (success) {
    const respText = generateChatResponse(member, 'floor', true, approach);
    state.chatMessages.push({ sender: 'member', text: respText });

    member.lobbied = true;
    member.lobbyResult = 'support';
    member.lobbiedBillId = context.billId;
    member.favorWithPlayer = Math.min(100, (member.favorWithPlayer || 0) + 5);

    if (approach === 'reciprocity') {
      const bill = gameState.bills.find(b => b.id === context.billId);
      gameState.promises.push({
        memberName: member.name,
        type: 'vote_reciprocity',
        billName: bill ? bill.name : 'unknown',
        turnMade: gameState.turn,
        fulfilled: false
      });
    } else if (approach === 'position') {
      gameState.promisedPositions.push({
        memberName: member.name,
        position: 'member',
        committeeId: null,
        fulfilled: false
      });
    }
  } else {
    const respText = generateChatResponse(member, 'floor', false, approach);
    state.chatMessages.push({ sender: 'member', text: respText });
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 3);
  }

  updateUI(gameState);
  renderInteractionModal(state);
};

// ============================================================
// PATH 2: CONVINCE COMMITTEE VOTE
// ============================================================

function renderCommitteeVotePath(state) {
  const { member, step, context, demands, demandsAccepted } = state;
  const gameState = window.__gameState;
  const bill = gameState.bills.find(b => b.id === context.billId);
  let html = '';

  // Bill context banner
  if (bill) {
    const stance = getMemberCommitteeStance(member, bill, gameState.player, gameState.alliances);
    const stanceLabel = getMemberStanceLabel(stance);
    html += `<div style="padding:8px 12px; background:rgba(52,152,219,0.1); border-radius:6px; border-left:3px solid #3498db; margin-bottom:12px;">
      <div style="font-weight:600;">📜 ${bill.name}</div>
      <div style="color:${stanceLabel.color}; font-size:0.85em; margin-top:4px;">${stanceLabel.emoji} ${stanceLabel.label}</div>
    </div>`;
  }

  if (step === 0) {
    if (demands.length === 0) {
      const stance = getMemberCommitteeStance(member, bill, gameState.player, gameState.alliances);
      if (stance >= 0.5) {
        html += `<p style="color:#888; font-size:0.85em; margin-bottom:12px;">${member.name} seems supportive already.</p>`;
        html += `<div class="modal-option" onclick="resolveCommitteeVote(true)" style="border-left:3px solid #2ecc71;">
          <div class="opt-name">🤝 Confirm Support</div>
          <div class="opt-detail">Ask them to commit their yes vote</div>
        </div>`;
      } else {
        html += `<p style="color:#888; font-size:0.85em; margin-bottom:12px;">${member.name} isn't interested. Come back with something better.</p>`;
        html += `<div class="modal-option" onclick="resolveCommitteeVote(false)" style="border-left:3px solid #e74c3c; opacity:0.6;">
          <div class="opt-name">😔 Walk Away</div>
          <div class="opt-detail">This member won't budge without changes</div>
        </div>`;
      }
    } else {
      demands.forEach((d, i) => {
        const accepted = demandsAccepted.includes(i);
        const rejected = (state.demandsRejected || []).includes(i);
        const icon = d.type.includes('add') ? '➕' : d.type.includes('remove') ? '➖' : '💰';
        let bubbleClass = 'chat-message member demand';
        let actionsHtml = '';
        let statusText = '';

        if (accepted) {
          statusText = '<span style="color:#2ecc71; font-size:0.8em;">✅ Accepted</span>';
        } else if (rejected) {
          statusText = '<span style="color:#e74c3c; font-size:0.8em;">❌ Rejected</span>';
        } else {
          statusText = '<span style="color:#f39c12; font-size:0.8em;">⏳ Pending</span>';
          actionsHtml = `<div style="margin-top:6px; display:flex; gap:6px;">
            <button class="chat-demand-btn accept" onclick="acceptDemand(${i})">Accept</button>
            <button class="chat-demand-btn reject" onclick="rejectDemand(${i})">Reject</button>
          </div>`;
        }

        html += `<div class="${bubbleClass}">
          <div>${icon} ${d.desc}</div>
          ${statusText}
          ${actionsHtml}
        </div>`;
      });

      const allResolved = demands.every((_, i) => demandsAccepted.includes(i) || (state.demandsRejected || []).includes(i));
      if (allResolved) {
        const allAccepted = demands.every((_, i) => demandsAccepted.includes(i));
        if (allAccepted) {
          html += `<div class="modal-option" onclick="resolveCommitteeVote(true)" style="border-left:3px solid #2ecc71; margin-top:12px;">
            <div class="opt-name">✅ Make Offer — Accept All Changes</div>
            <div class="opt-detail">Present the modified bill to ${member.name}</div>
          </div>`;
        } else {
          html += `<div class="modal-option" onclick="resolveCommitteeVote(false)" style="border-left:3px solid #e74c3c; margin-top:12px; opacity:0.6;">
            <div class="opt-name">❌ Walk Away — Some Demands Rejected</div>
            <div class="opt-detail">${member.name} won't agree without their changes</div>
          </div>`;
        }
      }
    }

    html += `<button class="modal-btn secondary" onclick="backToChoiceScreen()" style="margin-top:12px;">← Back</button>`;

  } else if (step === 1) {
    const result = state.committeeResult;
    if (result.success) {
      html += `<div class="chat-message member" style="border-left:3px solid #2ecc71;">
        "Fine. The changes look good. I'll vote YES."
      </div>`;
      html += `<p style="color:#888; font-size:0.85em; margin-top:8px;">${result.message}</p>`;
    } else {
      html += `<div class="chat-message member" style="border-left:3px solid #e74c3c;">
        "No. I can't support this."
      </div>`;
      html += `<p style="color:#888; font-size:0.85em; margin-top:8px;">${result.message}</p>`;
    }
    html += `<button class="modal-btn secondary" onclick="backToChoiceScreen()" style="margin-top:12px;">← Back</button>`;
  }

  return html;
}

window.acceptDemand = function(demandIdx) {
  const state = window.__interactionState;
  if (!state.demandsAccepted) state.demandsAccepted = [];
  if (!state.demandsAccepted.includes(demandIdx)) {
    state.demandsAccepted.push(demandIdx);
    const demand = state.demands[demandIdx];
    if (demand) {
      state.chatMessages.push({ sender: 'player', text: `"Fine, I'll accept: ${demand.desc}"` });
    }
  }
  renderInteractionModal(state);
};

window.rejectDemand = function(demandIdx) {
  const state = window.__interactionState;
  if (!state.demandsRejected) state.demandsRejected = [];
  if (!state.demandsRejected.includes(demandIdx)) {
    state.demandsRejected.push(demandIdx);
    const demand = state.demands[demandIdx];
    if (demand) {
      state.chatMessages.push({ sender: 'player', text: `"No, I won't do that."` });
    }
  }
  renderInteractionModal(state);
};

window.resolveCommitteeVote = function(willOffer) {
  const state = window.__interactionState;
  const gameState = window.__gameState;
  const { member, context, demands, demandsAccepted } = state;

  if (gameState.actionsLeft <= 0) {
    addLog('failure', 'No Actions Left', 'You need at least 1 action point.', gameState);
    updateUI(gameState);
    return;
  }

  gameState.actionsLeft--;

  if (!willOffer) {
    state.chatMessages.push({ sender: 'player', text: '"Fine. Forget it."' });
    state.chatMessages.push({ sender: 'member', text: '"Then we have nothing to discuss."' });
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 2);
    state.committeeResult = {
      success: false,
      message: `Negotiation failed. ${member.name} remains opposed. Favor -2.`
    };
    state.step = 1;
    updateUI(gameState);
    renderInteractionModal(state);
    return;
  }

  state.chatMessages.push({ sender: 'player', text: '"Alright, I accept your terms. Do we have a deal?"' });

  const bill = gameState.bills.find(b => b.id === context.billId);
  const appliedChanges = [];

  demands.forEach((d, i) => {
    if (!demandsAccepted.includes(i)) return;

    if (d.type === 'remove_amendment' && bill) {
      bill.amendments = (bill.amendments || []).filter(a => a.id !== d.amendmentId);
      bill.amendmentIds = (bill.amendmentIds || []).filter(id => id !== d.amendmentId);
      appliedChanges.push(`Removed "${d.desc}"`);
    } else if (d.type === 'add_amendment' && bill) {
      if (d.amendment && (!bill.amendmentIds || !bill.amendmentIds.includes(d.amendmentId))) {
        if (!bill.amendments) bill.amendments = [];
        if (!bill.amendmentIds) bill.amendmentIds = [];
        bill.amendments.push(d.amendment);
        bill.amendmentIds.push(d.amendmentId);
        appliedChanges.push(`Added "${d.desc}"`);
      }
    } else if (d.type === 'remove_provision' && bill) {
      bill.provisions = (bill.provisions || []).filter(p => p.id !== d.provisionId);
      appliedChanges.push(`Removed "${d.desc}"`);
    } else if (d.type === 'increase_funding' && bill) {
      const prov = (bill.provisions || []).find(p => p.id === d.provisionId);
      if (prov && prov.type === 'funding') {
        prov.amount = Math.min(prov.maxAmount, (prov.amount || prov.defaultAmount) + d.amountMod);
        appliedChanges.push(`Increased funding for "${prov.name}" to $${prov.amount}M`);
      }
    }
  });

  if (bill) {
    recalcBillDifficulty(bill);
    recalcBillProvisionDifficulty(bill);
  }

  member.lobbied = true;
  member.lobbyResult = 'support';
  member.lobbiedBillId = context.billId;
  member.favorWithPlayer = Math.min(100, (member.favorWithPlayer || 0) + 10);

  const changeText = appliedChanges.length > 0 ? ` Changes: ${appliedChanges.join(', ')}` : '';
  state.chatMessages.push({ sender: 'member', text: `"You've got a deal. I'll vote YES."${changeText}` });

  state.committeeResult = {
    success: true,
    message: `${member.name} agrees to vote YES. Favor +10.${changeText ? '<br>' + changeText : ''}`
  };
  state.step = 1;
  updateUI(gameState);
  renderInteractionModal(state);
};

// ============================================================
// PATH 3: JOIN ALLIANCE (Sequential Chain)
// ============================================================

function renderAlliancePath(state) {
  const { member } = state;
  const gameState = window.__gameState;
  let html = '';

  const isAllied = gameState.alliances[member.name]?.loyal;
  if (isAllied) {
    html += `<div style="padding:16px; background:rgba(46,204,113,0.1); border-radius:8px; border:1px solid #2ecc71; margin-bottom:12px;">
      <div style="font-weight:600; color:#2ecc71;">🤝 Already Allied</div>
      <p style="color:#888; margin-top:4px;">${member.name} is already part of your coalition.</p>
    </div>`;
    html += `<button class="modal-btn secondary" onclick="backToChoiceScreen()">← Back</button>`;
    return html;
  }

  const used = state.usedOffers || {};
  const offers = buildAllianceOffers(member, gameState);
  const untried = offers.filter(o => !used[o.id]);

  if (untried.length === 0) {
    html += `<div style="padding:16px; background:rgba(231,76,60,0.1); border-radius:8px; border:1px solid #e74c3c; margin-bottom:12px;">
      <div style="font-weight:600; color:#e74c3c;">All Offers Exhausted</div>
      <p style="color:#888; margin-top:4px;">${member.name} has rejected every approach. You can't recruit them right now.</p>
    </div>`;
    html += `<button class="modal-btn secondary" onclick="backToChoiceScreen()">← Back</button>`;
    return html;
  }

  html += '<h4 style="color:#9b59b6; margin:12px 0 8px 0;">🤝 Recruit to Coalition</h4>';
  html += `<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Choose an offer to present to ${member.name}:</p>`;

  untried.forEach(o => {
    html += `<div class="modal-option" onclick="resolveAllianceOffer('${o.id}')" style="border-left:3px solid ${o.color};">
      <div class="opt-name">${o.icon} ${o.label}</div>
      <div class="opt-detail" style="color:#888; font-size:0.85em;">${o.desc}</div>
      <div style="color:${o.pct >= 50 ? '#2ecc71' : o.pct >= 30 ? '#f39c12' : '#e74c3c'}; font-size:0.8em; margin-top:4px;">~${o.pct}% chance</div>
    </div>`;
  });

  html += `<button class="modal-btn secondary" onclick="backToChoiceScreen()" style="margin-top:12px;">← Back</button>`;
  return html;
}

function buildAllianceOffers(member, gameState) {
  const favor = member.favorWithPlayer || 0;
  const partyMatch = member.party === gameState.player.party;

  const offers = [];

  // Ask Directly
  let askChance = 0.2;
  askChance += favor / 300;
  askChance += (gameState.player.influence / 500) * 0.15;
  askChance += partyMatch ? 0.1 : -0.05;
  if (member.personality.type === 'Loyal Party Member' && partyMatch) askChance += 0.15;
  if (member.personality.type === 'Swing Voter') askChance += 0.1;
  if (member.personality.type === 'Corrupt') askChance += 0.05;
  askChance = clamp(askChance, 0.05, 0.8);
  offers.push({
    id: 'ask', icon: '🤝', label: 'Ask Directly',
    desc: '"Join my coalition?"',
    chance: askChance, pct: Math.round(askChance * 100), color: '#9b59b6'
  });

  // Vote Promise
  let voteChance = 0.35;
  voteChance += favor / 250;
  voteChance += (gameState.player.influence / 500) * 0.15;
  if (member.personality.type === 'Ambitious') voteChance += 0.15;
  if (member.personality.type === 'Corrupt') voteChance += 0.1;
  if (member.personality.type === 'Swing Voter') voteChance += 0.1;
  if (member.personality.type === 'Principled') voteChance += 0.05;
  voteChance = clamp(voteChance, 0.1, 0.85);
  offers.push({
    id: 'vote', icon: '📜', label: 'Offer Vote Promise',
    desc: '"I\'ll vote with you on your next bill."',
    chance: voteChance, pct: Math.round(voteChance * 100), color: '#2ecc71'
  });

  // Committee Seat (need available committee with a free seat)
  const availableCommittees = Object.values(gameState.committees)
    .filter(c => !c.members.includes(member.name) && c.members.length < c.seats);
  const memberCommittees = Object.values(gameState.committees)
    .filter(c => c.members.includes(member.name) && c.chair !== member.name);

  if (availableCommittees.length > 0 || memberCommittees.length > 0) {
    let seatChance = 0.5;
    seatChance += favor / 200;
    seatChance += (gameState.player.influence / 400) * 0.2;
    if (member.personality.type === 'Ambitious') seatChance += 0.25;
    if (member.personality.type === 'Loyal Party Member') seatChance += 0.1;
    seatChance = clamp(seatChance, 0.15, 0.9);
    offers.push({
      id: 'seat', icon: '🏛️', label: 'Promise Committee Seat',
      desc: '"I\'ll get you on a committee if I become Speaker."',
      chance: seatChance, pct: Math.round(seatChance * 100), color: '#f39c12'
    });

    // Committee Chair (if member is on at least one committee)
    if (memberCommittees.length > 0) {
      let chairChance = 0.5;
      chairChance += favor / 200;
      chairChance += (gameState.player.influence / 400) * 0.2;
      if (member.personality.type === 'Ambitious') chairChance += 0.25;
      if (member.personality.type === 'Loyal Party Member') chairChance += 0.1;
      chairChance += 0.15; // chair bonus
      chairChance = clamp(chairChance, 0.15, 0.9);
      offers.push({
        id: 'chair', icon: '👑', label: 'Promise Committee Chair',
        desc: '"I\'ll make you chair of a committee if I become Speaker."',
        chance: chairChance, pct: Math.round(chairChance * 100), color: '#e74c3c'
      });
    }
  }

  return offers;
}

window.resolveAllianceOffer = function(offerType) {
  const state = window.__interactionState;
  const gameState = window.__gameState;
  const { member } = state;

  if (gameState.actionsLeft <= 0) {
    addLog('failure', 'No Actions Left', 'You need at least 1 action point.', gameState);
    updateUI(gameState);
    return;
  }

  if (state.usedOffers[offerType]) return;

  const offers = buildAllianceOffers(member, gameState);
  const offer = offers.find(o => o.id === offerType);
  if (!offer) return;

  gameState.actionsLeft--;
  state.usedOffers[offerType] = true;

  const success = Math.random() < offer.chance;

  const playerMsg = offerType === 'ask' ? '"Would you consider joining my coalition?"'
    : offerType === 'vote' ? '"I\'ll vote with you on your next bill. Deal?"'
    : offerType === 'seat' ? '"I can get you on a committee if I become Speaker."'
    : '"I could make you a committee chair when I\'m Speaker."';

  state.chatMessages.push({ sender: 'player', text: playerMsg });

  if (success) {
    const respText = generateChatResponse(member, 'alliance', true, offerType);
    state.chatMessages.push({ sender: 'member', text: respText });

    gameState.alliances[member.name] = { loyal: true, joinedTurn: gameState.turn };
    member.favorWithPlayer = Math.min(100, (member.favorWithPlayer || 0) + 15);
    member.loyalty = clamp((member.loyalty || 0) + 20, 0, 100);

    if (offerType === 'vote') {
      gameState.promises.push({
        memberName: member.name,
        type: 'vote_reciprocity',
        billName: null,
        turnMade: gameState.turn,
        fulfilled: false
      });
    } else if (offerType === 'seat' || offerType === 'chair') {
      gameState.promisedPositions.push({
        memberName: member.name,
        position: offerType,
        committeeId: null,
        fulfilled: false
      });
    }
  } else {
    const respText = generateChatResponse(member, 'alliance', false, offerType);
    state.chatMessages.push({ sender: 'member', text: respText });
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 5);
  }

  updateUI(gameState);
  renderInteractionModal(state);
};

// ============================================================
// CHAMBER VOTE ANIMATION
// ============================================================

/** Show the animated chamber vote overlay */
window.showChamberVoteAnimation = function(billId) {
  const gameState = window.__gameState;
  const bill = gameState.bills.find(b => b.id === billId);
  if (!bill) return;

  closeModal();
  const overlay = document.getElementById('chamber-overlay');
  overlay.classList.add('active');

  document.getElementById('chamber-bill-name').textContent = bill.name;
  document.getElementById('tally-yea-count').textContent = '0';
  document.getElementById('tally-nay-count').textContent = '0';
  document.getElementById('tally-abstain-count').textContent = '0';
  document.getElementById('tally-total-count').textContent = gameState.congress.length.toString();
  document.getElementById('chamber-result').classList.add('hidden');

  // Render seats
  const seatsContainer = document.getElementById('chamber-seats');
  seatsContainer.innerHTML = '';
  gameState.congress.forEach(member => {
    const seat = document.createElement('div');
    seat.className = `chamber-seat ${member.party.toLowerCase()}`;
    seat.title = `${member.name} (${member.party})`;
    seatsContainer.appendChild(seat);
  });

  // Run the actual vote calculation
  const result = runFloorVote(bill, gameState.player, gameState.congress, gameState.alliances);

  // Animate seats voting one by one
  const seats = seatsContainer.querySelectorAll('.chamber-seat');
  let yeaCount = 0, nayCount = 0, absCount = 0;
  let idx = 0;

  // Pre-compute vote for each member
  const votes = gameState.congress.map(() => {
    const r = Math.random();
    if (r < result.votesFor / gameState.congress.length) return 'yea';
    if (r < (result.votesFor + result.votesAgainst) / gameState.congress.length) return 'nay';
    return 'abstain';
  });

  const interval = setInterval(() => {
    if (idx >= seats.length) {
      clearInterval(interval);
      showChamberResult(result, bill, gameState);
      return;
    }

    const vote = votes[idx];
    seats[idx].classList.add(`vote-${vote}`);
    if (vote === 'yea') yeaCount++;
    else if (vote === 'nay') nayCount++;
    else absCount++;

    document.getElementById('tally-yea-count').textContent = yeaCount.toString();
    document.getElementById('tally-nay-count').textContent = nayCount.toString();
    document.getElementById('tally-abstain-count').textContent = absCount.toString();
    idx++;
  }, 60);
};

/** Show the vote result after animation completes */
function showChamberResult(result, bill, gameState) {
  const passed = result.votesFor > gameState.congress.length / 2;
  const resultDiv = document.getElementById('chamber-result');
  resultDiv.className = passed ? 'passed' : 'failed';
  resultDiv.classList.remove('hidden');

  document.getElementById('chamber-result-icon').textContent = passed ? '✅' : '❌';
  document.getElementById('chamber-result-text').textContent = passed ? 'BILL PASSES THE HOUSE!' : 'BILL FAILS';
  document.getElementById('chamber-result-detail').textContent =
    `${result.votesFor} yea, ${result.votesAgainst} nay, ${result.abstains} abstaining`;

  // Update bill status
  if (passed) {
    bill.status = 'passed';
    gameState.player.billsPassed = (gameState.player.billsPassed || 0) + 1;
    gameState.player.influence += 15;
    gameState.player.reputation += 10;
    gameState.player.approval = Math.min(100, gameState.player.approval + 5);
    addLog('success', '✅ Bill Passed!',
      `${bill.name} has passed the House! Influence +15, Reputation +10, Approval +5.`,
      gameState);
  } else {
    bill.status = 'failed';
    gameState.player.billsFailed = (gameState.player.billsFailed || 0) + 1;
    gameState.player.approval = Math.max(0, gameState.player.approval - 5);
    addLog('failure', '❌ Bill Failed',
      `${bill.name} failed to pass the House. Approval -5.`,
      gameState);
  }

  updateUI(gameState);
}

/** Skip the chamber animation and show results immediately */
window.skipChamberAnimation = function() {
  // Simply close the overlay — the vote already ran
  document.getElementById('chamber-overlay').classList.remove('active');
};

// ============================================================
// WIN SCREEN
// ============================================================

/** Show the win screen */
export function showWinScreen() {
  document.getElementById('win-screen').classList.add('active');
}

/**
 * Set the gameState reference on window so onclick handlers
 * can access it. Called from main.js after gameState is created.
 */
export function setGameStateRef(gameState) {
  window.__gameState = gameState;
}

// Expose functions to window for inline onclick handlers
window.openNegotiationModal = openNegotiationModal;
window.renderCommitteeBoard = renderCommitteeBoard;
window.closeCommitteeModal = closeCommitteeModal;
window.closeCoalitionModal = closeCoalitionModal;

// ============================================================
// ADMIN PANEL — SPEAKER ONLY
// ============================================================

let adminActiveTab = 'committees';

export function openAdminPanel(gameState) {
  if (gameState.speaker !== gameState.player.name) return;
  renderAdminPanel(gameState);
  document.getElementById('admin-overlay').classList.add('active');
}

function closeAdminPanel() {
  document.getElementById('admin-overlay').classList.remove('active');
}

function renderAdminPanel(gameState) {
  const content = document.getElementById('admin-content');
  if (!content) return;

  // Update tab active state
  document.querySelectorAll('.admin-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.tab === adminActiveTab);
  });

  let html = '';
  if (adminActiveTab === 'committees') {
    html = renderAdminCommittees(gameState);
  } else if (adminActiveTab === 'leadership') {
    html = renderAdminLeadership(gameState);
  } else if (adminActiveTab === 'bills') {
    html = renderAdminBills(gameState);
  }
  content.innerHTML = html;
}

// --- TAB: COMMITTEES ---
function renderAdminCommittees(gameState) {
  let html = '<h3>🏛️ Committee Assignments</h3>';
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Assign or remove members from committees. Click a committee to manage it.</p>';

  html += '<div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">';
  Object.values(gameState.committees).forEach(cm => {
    const chairName = cm.chair || 'None';
    const isPlayerChair = cm.chair === gameState.player.name;
    html += `<div class="admin-card" onclick="adminShowCommittee('${cm.id}')" style="cursor:pointer; background:rgba(0,0,0,0.3); border:1px solid ${isPlayerChair ? '#f39c12' : '#1a4a8a'}; border-radius:8px; padding:12px;">
      <div style="font-size:1.3em; margin-bottom:4px;">${cm.icon}</div>
      <div style="font-weight:600; color:#fff;">${cm.name}</div>
      <div style="color:#888; font-size:0.8em;">Chair: <span style="color:${isPlayerChair ? '#f39c12' : '#ccc'}">${chairName}</span></div>
      <div style="color:#888; font-size:0.8em;">Members: ${cm.members.length}/${cm.seats}</div>
      <div style="color:#888; font-size:0.8em;">Bills pending: ${cm.pendingBills.length}</div>
    </div>`;
  });
  html += '</div>';
  return html;
}

window.adminShowCommittee = function(cmId) {
  const gameState = window.__gameState;
  const cm = gameState.committees[cmId];
  if (!cm) return;

  let html = `<h3>${cm.icon} ${cm.name}</h3>`;

  // Members list
  html += '<div style="margin-bottom:16px;">';
  html += '<h4 style="color:#3498db; margin-bottom:8px;">Current Members</h4>';
  if (cm.members.length === 0) {
    html += '<p style="color:#888;">No members assigned.</p>';
  } else {
    cm.members.forEach(name => {
      const member = getMemberByName(name, gameState);
      const isChair = cm.chair === name;
      const party = member ? member.party : '';
      const partyTag = party ? `<span class="member-party-tag ${party.toLowerCase()}">${party}</span>` : '';
      html += `<div style="display:flex; justify-content:space-between; align-items:center; padding:6px 8px; background:rgba(0,0,0,0.2); border-radius:4px; margin-bottom:4px;">
        <span>${name} ${partyTag} ${isChair ? '<span style="color:#f39c12;">⭐ Chair</span>' : ''}</span>
        <div style="display:flex; gap:6px;">
          ${!isChair ? `<button class="modal-btn secondary" style="font-size:0.75em; padding:4px 8px;" onclick="adminSetChair('${cmId}', '${name}')">Make Chair</button>` : ''}
          <button class="modal-btn secondary" style="font-size:0.75em; padding:4px 8px; color:#e74c3c;" onclick="adminRemoveFromCommittee('${cmId}', '${name}')">Remove</button>
        </div>
      </div>`;
    });
  }
  html += '</div>';

  // Add member dropdown
  const nonMembers = gameState.congress.filter(m => !cm.members.includes(m.name));
  if (nonMembers.length > 0 && cm.members.length < cm.seats) {
    html += '<div style="margin-bottom:16px;">';
    html += '<h4 style="color:#2ecc71; margin-bottom:8px;">Add Member</h4>';
    html += `<select id="admin-add-member-select" style="width:100%; padding:8px; background:rgba(0,0,0,0.3); border:1px solid #1a4a8a; border-radius:4px; color:#fff;">
      <option value="">-- Select member --</option>`;
    nonMembers.sort((a, b) => b.influence - a.influence).forEach(m => {
      html += `<option value="${m.name}">${m.name} (${m.party}, Infl: ${m.influence})</option>`;
    });
    html += `</select>
      <button class="modal-btn primary" style="margin-top:8px; background:#2ecc71;" onclick="adminAddToCommittee('${cmId}')">➕ Add to Committee</button>
    </div>`;
  } else if (cm.members.length >= cm.seats) {
    html += '<p style="color:#f39c12; font-size:0.85em;">Committee is full.</p>';
  }

  // Pending bills
  if (cm.pendingBills.length > 0) {
    html += '<div style="margin-bottom:16px;">';
    html += '<h4 style="color:#f39c12; margin-bottom:8px;">Pending Bills</h4>';
    cm.pendingBills.forEach(billId => {
      const bill = gameState.bills.find(b => b.id === billId);
      if (bill) {
        html += `<div style="padding:6px 8px; background:rgba(0,0,0,0.2); border-radius:4px; margin-bottom:4px;">
          <span style="color:#fff;">${bill.name}</span>
          <span style="color:#888; font-size:0.8em; margin-left:8px;">${bill.category}</span>
        </div>`;
      }
    });
    html += '</div>';
  }

  html += `<button class="modal-btn secondary" onclick="adminShowCommittees()">← Back to Committees</button>`;
  document.getElementById('admin-content').innerHTML = html;
};

window.adminShowCommittees = function() {
  const gameState = window.__gameState;
  document.getElementById('admin-content').innerHTML = renderAdminCommittees(gameState);
};

window.adminAddToCommittee = function(cmId) {
  const gameState = window.__gameState;
  const select = document.getElementById('admin-add-member-select');
  const name = select ? select.value : '';
  if (!name) return;
  const cm = gameState.committees[cmId];
  if (!cm || cm.members.includes(name) || cm.members.length >= cm.seats) return;
  cm.members.push(name);
  addLog('action', `🏛️ Committee Update`, `${name} added to ${cm.name}.`, gameState);
  adminShowCommittee(cmId);
};

window.adminRemoveFromCommittee = function(cmId, name) {
  const gameState = window.__gameState;
  const cm = gameState.committees[cmId];
  if (!cm) return;
  cm.members = cm.members.filter(n => n !== name);
  if (cm.chair === name) cm.chair = cm.members.length > 0 ? cm.members[0] : null;
  addLog('action', `🏛️ Committee Update`, `${name} removed from ${cm.name}.`, gameState);
  adminShowCommittee(cmId);
};

window.adminSetChair = function(cmId, name) {
  const gameState = window.__gameState;
  const cm = gameState.committees[cmId];
  if (!cm || !cm.members.includes(name)) return;
  cm.chair = name;
  addLog('action', `🏛️ Committee Update`, `${name} appointed as chair of ${cm.name}.`, gameState);
  adminShowCommittee(cmId);
};

// --- TAB: LEADERSHIP ---
function renderAdminLeadership(gameState) {
  let html = '<h3>👑 Leadership Positions</h3>';
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Appoint the Majority Leader and Majority Whip from your party members.</p>';

  const playerParty = gameState.player.party;
  const partyMembers = gameState.congress.filter(m => m.party === playerParty && m.name !== gameState.player.name);
  partyMembers.sort((a, b) => b.influence - a.influence);

  // Majority Leader
  const currentLeader = gameState.leadership.majorityLeader;
  html += `<div style="background:rgba(0,0,0,0.3); border:1px solid #1a4a8a; border-radius:8px; padding:16px; margin-bottom:12px;">
    <h4 style="color:#f39c12; margin-bottom:8px;">Majority Leader</h4>
    <p style="color:#888; font-size:0.85em; margin-bottom:8px;">Manages floor strategy and the legislative calendar.</p>
    <div style="color:#fff; margin-bottom:8px;">Current: <strong>${currentLeader || 'None'}</strong></div>
    <select id="admin-leader-select" style="width:100%; padding:8px; background:rgba(0,0,0,0.3); border:1px solid #1a4a8a; border-radius:4px; color:#fff; margin-bottom:8px;">
      <option value="">-- Select member --</option>`;
  partyMembers.forEach(m => {
    html += `<option value="${m.name}" ${m.name === currentLeader ? 'selected' : ''}>${m.name} (Infl: ${m.influence})</option>`;
  });
  html += `</select>
    <button class="modal-btn primary" style="background:#f39c12;" onclick="adminSetLeader()">Appoint Leader</button>
  </div>`;

  // Majority Whip
  const currentWhip = gameState.leadership.majorityWhip;
  html += `<div style="background:rgba(0,0,0,0.3); border:1px solid #1a4a8a; border-radius:8px; padding:16px; margin-bottom:12px;">
    <h4 style="color:#3498db; margin-bottom:8px;">Majority Whip</h4>
    <p style="color:#888; font-size:0.85em; margin-bottom:8px;">Ensures party discipline and counts votes.</p>
    <div style="color:#fff; margin-bottom:8px;">Current: <strong>${currentWhip || 'None'}</strong></div>
    <select id="admin-whip-select" style="width:100%; padding:8px; background:rgba(0,0,0,0.3); border:1px solid #1a4a8a; border-radius:4px; color:#fff; margin-bottom:8px;">
      <option value="">-- Select member --</option>`;
  partyMembers.forEach(m => {
    html += `<option value="${m.name}" ${m.name === currentWhip ? 'selected' : ''}>${m.name} (Infl: ${m.influence})</option>`;
  });
  html += `</select>
    <button class="modal-btn primary" style="background:#3498db;" onclick="adminSetWhip()">Appoint Whip</button>
  </div>`;

  // Effects info
  html += `<div style="background:rgba(46,204,113,0.1); border:1px solid #2ecc71; border-radius:8px; padding:12px; margin-top:12px;">
    <h4 style="color:#2ecc71; margin-bottom:6px;">Leadership Effects</h4>
    <ul style="color:#888; font-size:0.85em; padding-left:16px; margin:0;">
      <li><strong>Majority Leader:</strong> +2 influence/turn, improves floor vote success</li>
      <li><strong>Majority Whip:</strong> +1 influence/turn, boosts party loyalty in votes</li>
    </ul>
  </div>`;

  return html;
}

window.adminSetLeader = function() {
  const gameState = window.__gameState;
  const select = document.getElementById('admin-leader-select');
  const name = select ? select.value : '';
  gameState.leadership.majorityLeader = name || null;
  if (name) {
    addLog('action', `👑 Leadership`, `${name} appointed as Majority Leader.`, gameState);
  }
  renderAdminPanel(gameState);
};

window.adminSetWhip = function() {
  const gameState = window.__gameState;
  const select = document.getElementById('admin-whip-select');
  const name = select ? select.value : '';
  gameState.leadership.majorityWhip = name || null;
  if (name) {
    addLog('action', `👑 Leadership`, `${name} appointed as Majority Whip.`, gameState);
  }
  renderAdminPanel(gameState);
};

// --- TAB: BILL ROUTING ---
function renderAdminBills(gameState) {
  let html = '<h3>📜 Bill Routing</h3>';
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Send bills to committees for markup or reject them. Bills introduced by you or NPCs appear here.</p>';

  const routableBills = gameState.bills.filter(b => b.status === 'introduced');
  const inCommittee = gameState.bills.filter(b => b.status === 'committee');
  const onFloor = gameState.bills.filter(b => b.status === 'lobbying' || b.status === 'voting');

  if (routableBills.length === 0 && inCommittee.length === 0 && onFloor.length === 0) {
    html += '<p style="color:#888;">No bills to route at this time.</p>';
  }

  // Bills awaiting routing
  if (routableBills.length > 0) {
    html += '<h4 style="color:#f39c12; margin-bottom:8px;">Awaiting Committee Assignment</h4>';
    routableBills.forEach(bill => {
      const proposer = bill.proposedBy || 'Unknown';
      html += `<div style="background:rgba(0,0,0,0.3); border:1px solid #1a4a8a; border-radius:8px; padding:12px; margin-bottom:8px;">
        <div style="display:flex; justify-content:space-between; align-items:start;">
          <div>
            <div style="font-weight:600; color:#fff;">${bill.name}</div>
            <div style="color:#888; font-size:0.8em;">By: ${proposer} | Category: ${bill.category}</div>
            <div style="color:#888; font-size:0.8em;">Difficulty: ${bill.difficulty || 'N/A'}</div>
          </div>
        </div>
        <div style="display:flex; gap:8px; margin-top:8px; align-items:center;">
          <select id="admin-route-${bill.id}" style="flex:1; padding:6px; background:rgba(0,0,0,0.3); border:1px solid #1a4a8a; border-radius:4px; color:#fff; font-size:0.85em;">
            <option value="">-- Select committee --</option>`;
      Object.values(gameState.committees).forEach(cm => {
        html += `<option value="${cm.id}">${cm.icon} ${cm.name}</option>`;
      });
      html += `</select>
          <button class="modal-btn primary" style="background:#2ecc71; font-size:0.85em;" onclick="adminRouteBill(${bill.id})">Send</button>
          <button class="modal-btn secondary" style="color:#e74c3c; font-size:0.85em;" onclick="adminRejectBill(${bill.id})">Reject</button>
        </div>
      </div>`;
    });
  }

  // Bills in committee
  if (inCommittee.length > 0) {
    html += '<h4 style="color:#3498db; margin-bottom:8px; margin-top:16px;">In Committee</h4>';
    inCommittee.forEach(bill => {
      const cm = findCommitteeForBill(bill.id, gameState);
      html += `<div style="background:rgba(0,0,0,0.2); border:1px solid #1a4a8a; border-radius:8px; padding:10px; margin-bottom:6px; opacity:0.7;">
        <div style="font-weight:600; color:#fff;">${bill.name}</div>
        <div style="color:#888; font-size:0.8em;">Committee: ${cm ? cm.name : 'Unknown'} | ${bill.category}</div>
      </div>`;
    });
  }

  // Bills on floor
  if (onFloor.length > 0) {
    html += '<h4 style="color:#2ecc71; margin-bottom:8px; margin-top:16px;">On Floor / Awaiting Vote</h4>';
    onFloor.forEach(bill => {
      html += `<div style="background:rgba(0,0,0,0.2); border:1px solid #2ecc71; border-radius:8px; padding:10px; margin-bottom:6px; opacity:0.7;">
        <div style="font-weight:600; color:#fff;">${bill.name}</div>
        <div style="color:#888; font-size:0.8em;">Status: ${bill.status} | ${bill.category}</div>
      </div>`;
    });
  }

  return html;
}

window.adminRouteBill = function(billId) {
  const gameState = window.__gameState;
  const select = document.getElementById(`admin-route-${billId}`);
  const cmId = select ? select.value : '';
  if (!cmId) return;

  const bill = gameState.bills.find(b => b.id === billId);
  const cm = gameState.committees[cmId];
  if (!bill || !cm) return;

  bill.status = 'committee';
  bill.committee = cmId;
  cm.pendingBills.push(billId);

  addLog('action', `📜 Bill Routed`, `"${bill.name}" sent to ${cm.name}.`, gameState);
  renderAdminPanel(gameState);
};

window.adminRejectBill = function(billId) {
  const gameState = window.__gameState;
  const bill = gameState.bills.find(b => b.id === billId);
  if (!bill) return;

  bill.status = 'killed';
  addLog('failure', `❌ Bill Rejected`, `"${bill.name}" has been rejected by the Speaker.`, gameState);
  renderAdminPanel(gameState);
};

// Wire up admin panel events
window.openAdminPanel = function() {
  const gameState = window.__gameState;
  if (gameState) openAdminPanel(gameState);
};

window.closeAdminPanel = closeAdminPanel;

window.switchAdminTab = function(tab) {
  adminActiveTab = tab;
  const gameState = window.__gameState;
  if (gameState) renderAdminPanel(gameState);
};