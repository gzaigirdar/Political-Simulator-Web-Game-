// ============================================================
// COMMITTEES, COALITIONS & SPEAKERSHIP SYSTEM
// ============================================================

// Committee definitions mapped to bill categories
const COMMITTEE_DEFS = [
  { id: 'healthcare', name: 'Healthcare', icon: '🏥', category: 'healthcare', seats: 7 },
  { id: 'defense', name: 'Defense', icon: '🛡️', category: 'defense', seats: 7 },
  { id: 'education', name: 'Education & Labor', icon: '📚', category: 'education', seats: 7 },
  { id: 'taxes', name: 'Ways & Means', icon: '🧾', category: 'taxes', seats: 7 },
  { id: 'environment', name: 'Energy & Environment', icon: '🌿', category: 'environment', seats: 7 },
  { id: 'economy', name: 'Economic Affairs', icon: '💰', category: 'economy', seats: 7 }
];

const COMMITTEE_IDS = COMMITTEE_DEFS.map(c => c.id);

// ============================================================
// INITIALIZATION
// ============================================================

function initCommittees() {
  GameState.committees = {};
  COMMITTEE_DEFS.forEach(def => {
    GameState.committees[def.id] = {
      id: def.id,
      name: def.name,
      icon: def.icon,
      category: def.category,
      seats: def.seats,
      chair: null,
      members: [],
      pendingBills: [],
      killedBills: [] // {billId, turnKilled}
    };
  });

  GameState.alliances = {}; // memberName -> { loyal: false }
  GameState.promisedPositions = []; // { memberName, position, committeeId, fulfilled }
  GameState.candidates = []; // members running for speaker (initially empty)
  GameState.speaker = null; // current speaker member name
  GameState.speakerElectionTurn = 10; // first election at turn 10
  GameState.speakerRaceActive = false;
  GameState.playerSpeakerVotes = {}; // memberName -> 'for'/'against'
  GameState.speakerDeals = []; // { memberName, demand, promise, fulfilled }

  // Seed committees with members
  seedCommittees();

  // Pick initial speaker from most influential NPCs
  const candidatePool = GameState.congress.filter(m => m.name !== GameState.player.name);
  const sortedByInfl = [...candidatePool].sort((a, b) => b.influence - a.influence);
  const topTier = sortedByInfl.slice(0, Math.max(3, Math.ceil(sortedByInfl.length * 0.3)));
  GameState.speaker = pick(topTier).name;
}

function seedCommittees() {
  // Process each committee definition
  COMMITTEE_DEFS.forEach(def => {
    const cm = GameState.committees[def.id];
    
    // Find members whose ideology aligns with the committee category
    const candidates = [...GameState.congress].filter(m => {
      // Already on this committee?
      const alreadyOn = Object.values(GameState.committees).some(c => c.members.includes(m.name));
      return !alreadyOn;
    });

    // Sort by relevance to committee (ideology + influence)
    candidates.sort((a, b) => {
      const aRelevance = getCommitteeRelevance(a, def);
      const bRelevance = getCommitteeRelevance(b, def);
      return bRelevance - aRelevance;
    });

    // Assign top members
    const toAssign = Math.min(def.seats, candidates.length);
    const assigned = candidates.slice(0, toAssign);
    cm.members = assigned.map(m => m.name);

    // Pick chair: highest influence member on the committee
    const sortedByInfl = assigned.sort((a, b) => b.influence - a.influence);
    if (sortedByInfl.length > 0) {
      cm.chair = sortedByInfl[0].name;
    }
  });

  // Ensure player is on at least one committee
  const playerName = GameState.player.name;
  const onAny = Object.values(GameState.committees).some(c => c.members.includes(playerName));
  if (!onAny) {
    // Find the committee best aligned with player's ideology
    let bestCm = null;
    let bestScore = -1;
    Object.values(GameState.committees).forEach(cm => {
      const idx = cm.members.length;
      if (idx < cm.seats) {
        cm.members.push(playerName);
        bestCm = null; // found one
        return;
      }
      // Try to replace lowest-relevance member
      const lowest = cm.members
        .map(name => ({ name, relevance: getCommitteeRelevance(getMemberByName(name), COMMITTEE_DEFS.find(d => d.id === cm.id)) }))
        .sort((a, b) => a.relevance - b.relevance)[0];
      const playerRel = getCommitteeRelevance(GameState.player, COMMITTEE_DEFS.find(d => d.id === cm.id));
      if (playerRel > lowest.relevance && playerRel > bestScore) {
        bestScore = playerRel;
        bestCm = cm;
        bestCm._replaceName = lowest.name;
      }
    });
    if (bestCm) {
      bestCm.members = bestCm.members.filter(n => n !== bestCm._replaceName);
      bestCm.members.push(playerName);
      delete bestCm._replaceName;
    } else {
      // Force add to first committee with space
      for (const cm of Object.values(GameState.committees)) {
        if (cm.members.length < cm.seats) {
          cm.members.push(playerName);
          break;
        }
      }
    }
  }
}

function getCommitteeRelevance(member, comDef) {
  if (!member) return 0;
  const ideologyBonus = 0;
  let score = member.influence * 0.3 + member.loyalty * 0.1;
  
  // Bonus for matching party on certain committees
  if (comDef.id === 'defense' && member.party === 'Republican') score += 5;
  if (comDef.id === 'taxes' && member.party === 'Republican') score += 5;
  if (comDef.id === 'healthcare' && member.party === 'Democrat') score += 5;
  if (comDef.id === 'education' && member.party === 'Democrat') score += 5;
  if (comDef.id === 'environment' && member.party === 'Democrat') score += 5;
  if (comDef.id === 'economy') score += 3; // neutral
  
  return score;
}

function getMemberByName(name) {
  if (name === GameState.player.name) return GameState.player;
  return GameState.congress.find(m => m.name === name);
}

// ============================================================
// COMMITTEE UI
// ============================================================

function openCommitteeBoard() {
  if (GameState.actionsLeft <= 0) {
    addLog('failure', 'No Actions Left', 'You need at least 1 action point.');
    return;
  }
  GameState.actionsLeft--;
  renderCommitteeBoard();
}

function renderCommitteeBoard() {
  let html = '<h2>🏛️ House Committee Board</h2>';
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Committees review bills before floor votes. Serve on committees to gain influence and build your coalition.</p>';

  html += '<div class="committee-grid">';
  
  COMMITTEE_DEFS.forEach(def => {
    const cm = GameState.committees[def.id];
    const playerOn = cm.members.includes(GameState.player.name);
    const isChair = cm.chair === GameState.player.name;
    const chairName = cm.chair || 'Vacant';
    const chairMember = getMemberByName(cm.chair);
    const chairParty = chairMember ? chairMember.party : '';
    const chairPartyTag = chairParty ? `<span class="member-party-tag ${chairParty.toLowerCase()}">${chairParty}</span>` : '';
    const pendingCount = cm.pendingBills.length;
    const killedCount = cm.killedBills.length;

    let statusBadge = '';
    if (isChair) {
      statusBadge = '<span style="color:#f39c12; font-weight:700;">⭐ CHAIR</span>';
    } else if (playerOn) {
      statusBadge = '<span style="color:#2ecc71;">✅ Member</span>';
    } else {
      statusBadge = '<span style="color:#888;">⬜ Not Serving</span>';
    }

    html += `<div class="committee-card" onclick="openCommitteeDetail('${def.id}')" style="cursor:pointer;">
      <div class="committee-header">
        <span class="committee-icon">${def.icon}</span>
        <span class="committee-name">${def.name}</span>
      </div>
      <div class="committee-chair">Chair: ${chairName} ${chairPartyTag}</div>
      <div class="committee-status">${statusBadge}</div>
      <div class="committee-meta">📋 ${cm.members.length}/${def.seats} seats | 📜 ${pendingCount} pending${killedCount > 0 ? ` | ❌ ${killedCount} blocked` : ''}</div>
      ${pendingCount > 0 ? `<div style="color:#3498db; font-size:0.75em;">⚠️ Bills awaiting markup</div>` : ''}
    </div>`;
  });

  html += '</div>';

  // Coalition summary
  const allianceCount = Object.values(GameState.alliances).filter(a => a.loyal).length;
  html += `<div style="margin-top:16px; padding:12px; background:rgba(0,0,0,0.3); border-radius:8px; border:1px solid #1a4a8a;">
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <span style="font-weight:600;">🤝 Your Coalition: <span style="color:#3498db;">${allianceCount}</span> allied members</span>
      <span style="color:#888; font-size:0.85em;">+${allianceCount * 2}% vote influence</span>
    </div>
    ${allianceCount > 0 ? `<div style="margin-top:8px; font-size:0.8em; color:#aaa;">${Object.entries(GameState.alliances).filter(([k,v]) => v.loyal).map(([name]) => name).join(', ')}</div>` : '<div style="color:#888; font-size:0.8em; margin-top:4px;">Build alliances to strengthen your position.</div>'}
  </div>`;

  // Speaker race summary
  if (GameState.speakerRaceActive) {
    const myVotes = countSpeakerVotes('you');
    html += `<div style="margin-top:12px; padding:12px; background:rgba(243,156,18,0.1); border-radius:8px; border:1px solid #f39c12;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-weight:600; color:#f39c12;">🗳️ Speaker Race Active</span>
        <span style="color:#fff;">Your projected votes: ${myVotes}/45</span>
      </div>
      <button class="modal-btn primary" onclick="closeModal(); openSpeakerRace()" style="margin-top:8px; padding:8px 16px; font-size:0.85em;">View Speaker Race →</button>
    </div>`;
  } else if (GameState.speaker) {
    const speakerName = GameState.speaker;
    html += `<div style="margin-top:12px; padding:12px; background:rgba(46,204,113,0.05); border-radius:8px; border:1px solid #2ecc71;">
      <span style="font-weight:600;">🏛️ Current Speaker: <span style="color:#f39c12;">${speakerName}</span></span>
      <span style="color:#888; font-size:0.8em; margin-left:12px;">Next election: Turn ${GameState.speakerElectionTurn}</span>
    </div>`;
  }

  html += '<button class="modal-close" onclick="closeModal(); GameState.actionsLeft++;">Close</button>';
  showCommitteeModal(html);
}

function showCommitteeModal(html) {
  document.getElementById('committee-modal-content').innerHTML = html;
  document.getElementById('committee-modal-overlay').classList.add('active');
}

function closeCommitteeModal() {
  document.getElementById('committee-modal-overlay').classList.remove('active');
}

function showCoalitionModal(html) {
  document.getElementById('coalition-modal-content').innerHTML = html;
  document.getElementById('coalition-modal-overlay').classList.add('active');
}

function closeCoalitionModal() {
  document.getElementById('coalition-modal-overlay').classList.remove('active');
}

function openCoalitionView() {
  const allies = Object.entries(GameState.alliances).filter(([k, v]) => v.loyal);
  const playerName = GameState.player.name;

  let html = '<h2>🤝 Coalition Members</h2>';

  if (allies.length === 0) {
    html += '<p style="color:#888; font-size:0.85em; margin:12px 0;">You currently have no allies. Build alliances to strengthen your position.</p>';
    html += '<button class="modal-close" onclick="closeCoalitionModal()">Close</button>';
    showCoalitionModal(html);
    return;
  }

  // Coalition statistics
  const totalAllies = allies.length;
  const combinedInfluence = allies.reduce((sum, [name, data]) => {
    const member = getMemberByName(name);
    return sum + (member ? member.influence : 0);
  }, GameState.player.influence);

  html += `<div style="margin:16px 0; padding:16px; background:rgba(52,152,219,0.1); border-radius:8px; border:1px solid #1a4a8a;">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
      <span style="font-weight:600; font-size:1.1em;">🤝 Your Coalition: <span style="color:#3498db;">${totalAllies}</span> allied member${totalAllies !== 1 ? 's' : ''}</span>
    </div>
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <span style="color:#888; font-size:0.9em;">Combined Influence</span>
      <span style="font-weight:700; color:#2ecc71;">${Math.round(combinedInfluence)}</span>
    </div>
  </div>`;

  // Sort allies by name alphabetically
  allies.sort(([nameA, dataA], [nameB, dataB]) => nameA.localeCompare(nameB));

  // Render each ally
  html += '<div style="display:grid; gap:12px; margin:16px 0; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));">';
  allies.forEach(([name, data]) => {
    const member = getMemberByName(name);
    if (!member) return;

    const partyTag = `<span class="member-party-tag ${member.party.toLowerCase()}">${member.party}</span>`;
    const loyaltyPercent = data.loyalty || 0;
    const sharedCommittees = countSharedCommittees(name);
    const favorPercent = member.favorWithPlayer || 0;

    html += `<div class="coalition-card" style="padding:12px; background:rgba(0,0,0,0.3); border-radius:8px; border:1px solid rgba(255,255,255,0.1);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span style="font-weight:600;">${name} ${partyTag}</span>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:0.85em; color:#888; margin-bottom:4px;">
        <span>Influence: ${Math.round(member.influence)}</span>
        <span>Loyalty: ${loyaltyPercent}%</span>
      </div>
      <div style="font-size:0.8em; color:#aaa; margin-bottom:8px;">
        Shared committees: <strong>${sharedCommittees}</strong> | Favor with you: <strong>${favorPercent}%</strong>
      </div>
      <div style="margin-top:8px;">
        <button class="lobby-btn" style="flex:1; padding:6px 12px; font-size:0.85em;" onclick="removeAlliance('${name}')">
          ❌ Remove Alliance
        </button>
      </div>
    </div>`;
  });

  html += '</div>';

  html += '<button class="modal-close" onclick="closeCoalitionModal()">Close</button>';
  showCoalitionModal(html);
}

function countSharedCommittees(memberName) {
  const playerCommittees = Object.values(GameState.committees)
    .filter(cm => cm.members.includes(GameState.player.name))
    .map(cm => cm.id);

  const memberCommittees = Object.values(GameState.committees)
    .filter(cm => cm.members.includes(memberName))
    .map(cm => cm.id);

  return playerCommittees.filter(id => memberCommittees.includes(id)).length;
}

function removeAlliance(memberName) {
  if (!confirm(`Are you sure you want to remove ${memberName} from your coalition? This will break your alliance.`)) {
    return;
  }

  delete GameState.alliances[memberName];

  const member = getMemberByName(memberName);
  if (member) {
    member.loyalty = 0;
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 10);
  }

  addLog('event', 'Alliance Broken',
    `${memberName} has been removed from your coalition.`);
  updateUI();
  openCoalitionView();
}

// ============================================================
// COMMITTEE DETAIL
// ============================================================

function openCommitteeDetail(comId) {
  const cm = GameState.committees[comId];
  const def = COMMITTEE_DEFS.find(d => d.id === comId);
  if (!cm || !def) return;

  const playerOn = cm.members.includes(GameState.player.name);
  const isChair = cm.chair === GameState.player.name;
  const chairMember = getMemberByName(cm.chair);

  let html = `<h2>${def.icon} ${def.name}</h2>`;
  
  // Chair info
  if (chairMember) {
    const partyTag = chairMember.party ? ` <span class="member-party-tag ${chairMember.party.toLowerCase()}">${chairMember.party}</span>` : '';
    html += `<p style="color:#888; font-size:0.85em;">Chair: <strong>${cm.chair}</strong>${partyTag} | Influence: ${chairMember.influence || 'N/A'}</p>`;
  } else {
    html += `<p style="color:#888; font-size:0.85em;">Chair: <em>Vacant</em></p>`;
  }

  // Members
  html += '<h4 style="color:#3498db; margin:12px 0 8px 0;">👥 Members</h4>';
  cm.members.forEach(name => {
    const m = getMemberByName(name);
    if (!m) return;
    const isPlayer = name === GameState.player.name;
    const isMemberChair = name === cm.chair;
    const partyTag = m.party ? `<span class="member-party-tag ${m.party.toLowerCase()}">${m.party}</span>` : '';
    const influence = m.influence || 'N/A';
    const tags = [];
    if (isPlayer) tags.push('<span style="color:#e94560; font-weight:600;">YOU</span>');
    if (isMemberChair) tags.push('<span style="color:#f39c12;">⭐ Chair</span>');
    html += `<div style="display:flex; justify-content:space-between; padding:6px 8px; background:rgba(0,0,0,0.2); border-radius:4px; margin-bottom:4px;">
      <span>${name} ${partyTag}</span>
      <span style="color:#888;">Infl: ${influence} ${tags.join(' ')}</span>
    </div>`;
  });

  // Pending bills
  if (cm.pendingBills.length > 0) {
    html += '<h4 style="color:#f39c12; margin:12px 0 8px 0;">📜 Pending Bills</h4>';
    cm.pendingBills.forEach(billId => {
      const bill = GameState.bills.find(b => b.id === billId);
      if (!bill) return;
      html += `<div style="padding:6px 8px; background:rgba(0,0,0,0.15); border-radius:4px; margin-bottom:4px; display:flex; justify-content:space-between;">
        <span>${bill.name}</span>
        <button class="bill-modify-btn" onclick="requestCommitteeVote(${bill.id})">Request Vote</button>
      </div>`;
    });
  }

  // Killed bills
  if (cm.killedBills.length > 0) {
    html += '<h4 style="color:#e74c3c; margin:12px 0 8px 0;">❌ Blocked Bills</h4>';
    cm.killedBills.forEach(kb => {
      const bill = GameState.bills.find(b => b.id === kb.billId);
      if (!bill) return;
      const turnsLeft = 3 - (GameState.turn - kb.turnKilled);
      html += `<div style="padding:4px 8px; color:#888; font-size:0.85em;">${bill.name} — unblocked in ${Math.max(0, turnsLeft)} turn(s)</div>`;
    });
  }

  // Actions
  html += '<div style="margin-top:16px; display:flex; gap:8px; flex-wrap:wrap;">';
  if (!playerOn && cm.members.length < def.seats) {
    html += `<button class="modal-btn primary" onclick="requestCommitteeJoin('${comId}')">📝 Join Committee</button>`;
  } else if (playerOn && !isChair && cm.members.length >= 2) {
    const chairInfluence = chairMember ? chairMember.influence || 0 : 0;
    const playerInfluence = GameState.player.influence;
    if (playerInfluence > chairInfluence) {
      html += `<button class="modal-btn primary" onclick="challengeChair('${comId}')">⚔️ Challenge Chair</button>`;
    }
  }
  html += `<button class="modal-btn secondary" onclick="renderCommitteeBoard()">← Back</button>`;
  html += '</div>';

  html += '<button class="modal-close" onclick="closeCommitteeModal()">Close</button>';
  showCommitteeModal(html);
}

// ============================================================
// COMMITTEE MEMBERSHIP
// ============================================================

function requestCommitteeJoin(comId) {
  const cm = GameState.committees[comId];
  if (!cm) return;
  if (cm.members.includes(GameState.player.name)) return;
  if (cm.members.length >= cm.seats) return;

  // Count committees player is already on
  const myCommittees = Object.values(GameState.committees).filter(c => c.members.includes(GameState.player.name));
  if (myCommittees.length >= 2) {
    showCommitteeModal(`<h2>⚠️ Limit Reached</h2><p>You can only serve on 2 committees at a time.</p><button class="modal-close" onclick="openCommitteeDetail('${comId}')">Back</button>`);
    return;
  }

  // Success check: influence + favor with chair
  const chairMember = getMemberByName(cm.chair);
  const chairFavor = chairMember ? chairMember.favorWithPlayer || 0 : 50;
  const influenceCheck = GameState.player.influence > rand(10, 30);
  const favorCheck = chairFavor > rand(20, 50);
  
  if (influenceCheck && favorCheck) {
    cm.members.push(GameState.player.name);
    if (chairMember) chairMember.favorWithPlayer += 5;
    addLog('success', `✅ Joined ${cm.name}`, `You've been assigned to the ${cm.name} committee.`);
    openCommitteeDetail(comId);
  } else {
    addLog('failure', `❌ Request Denied`, `The ${cm.name} committee chair has denied your request. Build more influence or improve relations.`);
    if (chairMember) chairMember.favorWithPlayer -= 3;
    openCommitteeDetail(comId);
  }
  updateUI();
}

function challengeChair(comId) {
  const cm = GameState.committees[comId];
  if (!cm) return;
  if (!cm.members.includes(GameState.player.name)) return;
  if (cm.chair === GameState.player.name) return;

  const chairMember = getMemberByName(cm.chair);
  if (!chairMember) return;

  const playerInfluence = GameState.player.influence;
  const chairInfluence = chairMember.influence || 0;

  // Vote among committee members
  const members = cm.members.filter(n => n !== GameState.player.name && n !== cm.chair);
  let votesForPlayer = 0;
  let votesForChair = 0;

  members.forEach(name => {
    const m = getMemberByName(name);
    if (!m) return;
    let supports = 0;
    if (m.party === GameState.player.party) supports += 0.4;
    if (m.party === chairMember.party) supports += 0.3;
    if (m.favorWithPlayer > 30) supports += 0.3;
    if (GameState.alliances[name] && GameState.alliances[name].loyal) supports += 0.4;
    if (Math.random() < supports) votesForPlayer++;
    else votesForChair++;
  });

  // Chair votes for themselves
  votesForChair++;

  if (votesForPlayer > votesForChair) {
    const oldChair = cm.chair;
    cm.chair = GameState.player.name;
    chairMember.favorWithPlayer = Math.max(0, chairMember.favorWithPlayer - 20);
    GameState.player.influence += 10;
    addLog('success', `⭐ New Committee Chair`,
      `You have been elected Chair of the ${cm.name} committee! Influence +10.`);
    openCommitteeDetail(comId);
  } else {
    GameState.player.influence = Math.max(0, GameState.player.influence - 5);
    addLog('failure', `❌ Challenge Failed`,
      `Your challenge for the ${cm.name} chair failed. Influence -5.`);
    // Strain relations with chair
    chairMember.favorWithPlayer = Math.max(0, chairMember.favorWithPlayer - 5);
    openCommitteeDetail(comId);
  }
  updateUI();
}

// ============================================================
// COMMITTEE MARKUP VOTES
// ============================================================

function processCommitteeMarkup() {
  // Auto-process all committees at end of turn
  Object.values(GameState.committees).forEach(cm => {
    // Process each pending bill
    const stillPending = [];
    cm.pendingBills.forEach(billId => {
      const bill = GameState.bills.find(b => b.id === billId);
      if (!bill || bill.status === 'passed' || bill.status === 'failed') return;

      const result = runCommitteeVote(cm, bill);
      if (result === 'pass') {
        // Bill advances to floor
        bill.status = 'lobbying'; // ready for floor vote
        addLog('success', `✅ Committee Passes: ${bill.name}`,
          `The ${cm.name} committee voted to advance ${bill.name} to the floor.`);
      } else if (result === 'amend') {
        // Committee amends the bill (adjust difficulty)
        bill.difficulty = clamp(bill.difficulty + 0.05, 0.1, 1.0);
        addLog('event', `🔧 Committee Amends: ${bill.name}`,
          `The ${cm.name} committee amended ${bill.name}, increasing difficulty slightly.`);
        bill.status = 'lobbying';
      } else {
        // Bill is killed
        cm.killedBills.push({ billId, turnKilled: GameState.turn });
        addLog('failure', `❌ Committee Kills: ${bill.name}`,
          `The ${cm.name} committee voted down ${bill.name}. It's blocked for 3 turns.`);
      }
    });
    cm.pendingBills = stillPending;

    // Clean up expired killed bills
    cm.killedBills = cm.killedBills.filter(kb => {
      return (GameState.turn - kb.turnKilled) < 3;
    });
  });
}

function runCommitteeVote(cm, bill) {
  const members = cm.members;
  let yesVotes = 0;
  let noVotes = 0;
  const chairMember = getMemberByName(cm.chair);

  members.forEach(name => {
    const m = getMemberByName(name);
    if (!m) return;
    let chance = 0.5;
    
    // Chair influence
    if (name === cm.chair) chance += 0.15;
    
    // Party alignment
    if (m.party === GameState.player.party) chance += 0.15;
    else chance -= 0.1;
    
    // Ideology match with bill
    const billLeft = bill.left || 0;
    if (billLeft > 0.3 && m.ideology < 40) chance += 0.15;
    else if (billLeft < -0.3 && m.ideology > 60) chance += 0.15;
    
    // Player influence on committee
    if (GameState.committees[cm.id].members.includes(GameState.player.name)) {
      chance += (GameState.player.influence / 500) * 0.2;
    }
    
    // Favor with player
    chance += (m.favorWithPlayer || 0) / 300;

    // Player alliance
    if (GameState.alliances[name] && GameState.alliances[name].loyal) chance += 0.2;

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
    // Pass — maybe with amendments
    return Math.random() < 0.3 ? 'amend' : 'pass';
  }
  return 'kill';
}

function requestCommitteeVote(billId) {
  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;

  // Find which committee has this bill
  let targetCm = null;
  Object.values(GameState.committees).forEach(cm => {
    if (cm.pendingBills.includes(billId)) targetCm = cm;
  });
  if (!targetCm) return;

  const result = runCommitteeVote(targetCm, bill);
  
  if (result === 'pass') {
    bill.status = 'lobbying';
    targetCm.pendingBills = targetCm.pendingBills.filter(id => id !== billId);
    addLog('success', `✅ Committee Passes: ${bill.name}`,
      `The ${targetCm.name} committee voted to advance your bill to the floor.`);
  } else if (result === 'amend') {
    bill.difficulty = clamp(bill.difficulty + 0.05, 0.1, 1.0);
    bill.status = 'lobbying';
    targetCm.pendingBills = targetCm.pendingBills.filter(id => id !== billId);
    addLog('event', `🔧 Committee Amends: ${bill.name}`,
      `The ${targetCm.name} committee amended your bill. Difficulty slightly increased.`);
  } else {
    targetCm.killedBills.push({ billId, turnKilled: GameState.turn });
    targetCm.pendingBills = targetCm.pendingBills.filter(id => id !== billId);
    addLog('failure', `❌ Committee Kills: ${bill.name}`,
      `The ${targetCm.name} committee voted down your bill. Blocked for 3 turns.`);
  }
  updateUI();
  openCommitteeDetail(targetCm.id);
}

// ============================================================
// ALLIANCE SYSTEM
// ============================================================

function proposeAlliance(memberIdx) {
  const member = GameState.congress[memberIdx];
  if (!member) return;
  if (GameState.actionsLeft <= 0) return;
  if (GameState.alliances[member.name] && GameState.alliances[member.name].loyal) {
    addLog('event', 'Already Allied', `${member.name} is already part of your coalition.`);
    return;
  }

  GameState.actionsLeft--;
  GameState.player.politicalCapital -= 2;

  let successChance = 0.3;
  successChance += (member.favorWithPlayer || 0) / 200;
  successChance += (GameState.player.influence / 500) * 0.2;
  successChance += member.party === GameState.player.party ? 0.15 : -0.1;
  
  const ideologyDiff = Math.abs(member.ideology - GameState.player.ideology);
  successChance -= (ideologyDiff / 100) * 0.2;

  if (member.personality.type === 'Loyal Party Member') successChance += 0.1;
  if (member.personality.type === 'Principled') successChance += (1 - ideologyDiff / 100) * 0.1;
  if (member.personality.type === 'Corrupt') successChance -= 0.1;
  
  successChance = clamp(successChance, 0.1, 0.85);

  if (Math.random() < successChance) {
    GameState.alliances[member.name] = { loyal: true, joinedTurn: GameState.turn };
    member.favorWithPlayer += 15;
    member.loyalty = clamp(member.loyalty + 10, 0, 100);
    addLog('success', '🤝 Alliance Formed',
      `${member.name} has joined your coalition! They will support your agenda and help sway others.`);
  } else {
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 5);
    addLog('failure', '❌ Alliance Rejected',
      `${member.name} declined your alliance offer. They don't trust your leadership yet.`);
  }

  updateUI();
}

// ============================================================
// OFFER-BASED ALLIANCE SYSTEM
// ============================================================

const ALLIANCE_OFFER_WEIGHTS = {
  committee: 0.35,
  chair: 0.45,
  vote: 0.28
};

function openAllianceOfferModal(memberIdx) {
  const member = GameState.congress[memberIdx];
  if (!member) return;
  if (GameState.alliances[member.name]?.loyal) {
    addLog('event', 'Already Allied', `${member.name} is already part of your coalition.`);
    return;
  }
  if (GameState.actionsLeft <= 0) return;

  const ideologyDiff = Math.abs(member.ideology - GameState.player.ideology);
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
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Choose what to offer in exchange for joining your coalition. Better offers increase acceptance chance.</p>';

  // Committee seat offer
  const availableCommittees = Object.values(GameState.committees)
    .filter(c => !c.members.includes(member.name) && c.members.length < c.seats);

  if (availableCommittees.length > 0) {
    const commOptions = availableCommittees.map(c =>
      `<option value="${c.id}">${c.icon} ${c.name} (${c.members.length}/${c.seats} seats)</option>`
    ).join('');
    html += `<div class="offer-card">
      <div class="offer-header"><span class="offer-icon">🏛️</span> Committee Seat</div>
      <div class="offer-tag high">Weight: +${Math.round(ALLIANCE_OFFER_WEIGHTS.committee * 100)}%</div>
      <div class="offer-desc">Offer ${member.name} a seat on a committee. They will join your coalition immediately.</div>
      <select id="offer-committee-select" class="offer-select">
        ${commOptions}
      </select>
      <button class="lobby-btn" onclick="closeModal(); processAllianceOffer(${memberIdx}, 'committee', document.getElementById('offer-committee-select').value)">🏛️ Make Offer</button>
    </div>`;
  }

  // Chair leadership offer (available when member is on a committee but not chair)
  const memberCommittees = Object.values(GameState.committees)
    .filter(c => c.members.includes(member.name) && c.chair !== member.name);

  if (memberCommittees.length > 0) {
    const chairOptions = memberCommittees.map(c =>
      `<option value="${c.id}">${c.icon} ${c.name}</option>`
    ).join('');
    html += `<div class="offer-card">
      <div class="offer-header"><span class="offer-icon">👑</span> Committee Chair (Leadership)</div>
      <div class="offer-tag very-high">Weight: +${Math.round(ALLIANCE_OFFER_WEIGHTS.chair * 100)}%</div>
      <div class="offer-desc">Promise to make ${member.name} a committee chair when you become Speaker. <strong>Most persuasive offer.</strong></div>
      <select id="offer-chair-select" class="offer-select">
        ${chairOptions}
      </select>
      <button class="lobby-btn" onclick="closeModal(); processAllianceOffer(${memberIdx}, 'chair', document.getElementById('offer-chair-select').value)">👑 Make Offer</button>
    </div>`;
  }

  // Vote promise offer
  html += `<div class="offer-card">
    <div class="offer-header"><span class="offer-icon">📜</span> Vote Promise</div>
    <div class="offer-tag medium">Weight: +${Math.round(ALLIANCE_OFFER_WEIGHTS.vote * 100)}%</div>
    <div class="offer-desc">Promise to vote with ${member.name} on their next bill. A reliable commitment that costs 3 political capital.</div>
    <button class="lobby-btn" onclick="closeModal(); processAllianceOffer(${memberIdx}, 'vote', null)">📜 Make Offer</button>
  </div>`;

  html += '<button class="modal-close" onclick="closeModal()">Cancel</button>';
  showModal(html);
}

function processAllianceOffer(memberIdx, offerType, detail) {
  const member = GameState.congress[memberIdx];
  if (!member) return;
  if (GameState.actionsLeft <= 0) return;
  if (GameState.alliances[member.name]?.loyal) {
    addLog('event', 'Already Allied', `${member.name} is already part of your coalition.`);
    return;
  }

  GameState.actionsLeft--;
  GameState.player.politicalCapital -= 2;
  GameState.player.membersLobbied++;

  const partyMatch = member.party === GameState.player.party;
  const ideologyDiff = Math.abs(member.ideology - GameState.player.ideology);
  const ideologyMatch = 1 - ideologyDiff / 100;
  const pressurePenalty = (GameState.pressureRelations[member.name] && GameState.pressureRelations[member.name] > 0) ? 0.2 : 0;
  const isSpeakerRace = GameState.speakerRaceActive;

  // Core formula: offer weight is primary, ideology alignment is secondary, other factors are minor
  let chance = 0.15;
  chance += ALLIANCE_OFFER_WEIGHTS[offerType];
  chance += ideologyMatch * 0.20;
  chance += (member.favorWithPlayer || 0) / 250;
  chance += (GameState.player.influence / 500) * 0.10;
  chance += partyMatch ? 0.10 : -0.05;

  if (member.personality.type === 'Loyal Party Member') chance += 0.10;
  if (member.personality.type === 'Corrupt') chance += 0.05;
  if (member.personality.type === 'Principled') {
    chance -= 0.10;
    chance += ideologyMatch * 0.10;
  }
  if (member.personality.type === 'Swing Voter') chance += 0.10;
  if (member.personality.type === 'Ambitious' && offerType === 'chair') chance += 0.12;

  if (offerType === 'chair' && isSpeakerRace) chance += 0.08;

  if (offerType === 'vote') {
    if (GameState.player.politicalCapital < 3) {
      addLog('failure', '❌ Vote Promise', 'Not enough political capital. You need at least 3.');
      GameState.actionsLeft++;
      GameState.player.politicalCapital += 2;
      GameState.player.membersLobbied--;
      updateUI();
      return;
    }
    GameState.player.politicalCapital -= 3;
  }

  chance -= pressurePenalty;
  chance = clamp(chance, 0.05, 0.9);

  if (Math.random() < chance) {
    GameState.alliances[member.name] = { loyal: true, joinedTurn: GameState.turn };
    member.loyalty = clamp(member.loyalty + rand(12, 30), 0, 100);
    member.favorWithPlayer += rand(10, 20);
    GameState.player.influence += rand(2, 5);

    const offerLabels = {
      committee: `🏛️ Committee Seat on ${GameState.committees[detail]?.name || 'Committee'}`,
      chair: `👑 Chair of ${GameState.committees[detail]?.name || 'Committee'}`,
      vote: '📜 Vote Promise'
    };

    if (offerType === 'committee' && detail) {
      GameState.promisedPositions.push({
        memberName: member.name,
        position: 'member',
        committeeId: detail,
        fulfilled: false
      });
    } else if (offerType === 'chair' && detail) {
      GameState.promisedPositions.push({
        memberName: member.name,
        position: 'chair',
        committeeId: detail,
        fulfilled: false
      });
    } else if (offerType === 'vote') {
      GameState.promises.push({
        memberName: member.name,
        billName: null,
        turnMade: GameState.turn,
        fulfilled: false,
        ideology: member.ideology,
        playerIdeology: GameState.player.ideology
      });
    }

    addLog('success', `✅ Alliance — ${offerLabels[offerType].split(' ')[0]}`,
      `${member.name} joined your coalition after you offered <strong>${offerLabels[offerType]}</strong>!<br>` +
      `<span style="color:#888;">Loyalty: ${member.loyalty}% | Favor: ${member.favorWithPlayer} | Influence: ${GameState.player.influence}</span>`);
  } else {
    member.favorWithPlayer = clamp(member.favorWithPlayer - rand(5, 15), 0, 100);
    GameState.player.approval = clamp(GameState.player.approval - rand(2, 4), 0, 100);
    GameState.pressureRelations[member.name] = 3;

    const rejectionTexts = {
      committee: `"I appreciate the offer, but that committee doesn't interest me enough."`,
      chair: `"Promises are cheap. Show me you can actually win before asking for my support."`,
      vote: `"I need more than a vague promise. Come back when you have something concrete."`
    };

    addLog('failure', '❌ Alliance Offer Rejected',
      `${member.name} declined your offer. ${rejectionTexts[offerType]}<br>` +
      `<span style="color:#e74c3c;">Favor -${rand(5, 15)} | Relations strained for 3 turns</span>`);
  }

  updateUI();
  openLobbyForCoalition();
  checkRank();
}

function fulfillAlliancePromises() {
  const unfulfilled = GameState.promisedPositions.filter(p => !p.fulfilled);
  if (unfulfilled.length === 0) return;

  let fulfilledCount = 0;

  unfulfilled.forEach(promise => {
    const member = GameState.congress.find(m => m.name === promise.memberName);
    const cm = GameState.committees[promise.committeeId];
    if (!member || !cm) return;

    if (promise.position === 'chair') {
      const oldChair = cm.chair;
      cm.chair = member.name;
      promise.fulfilled = true;
      fulfilledCount++;

      addLog('success', '👑 Promise Fulfilled',
        `You appointed <strong>${member.name}</strong> as chair of <strong>${cm.icon} ${cm.name}</strong>${oldChair ? ` (replacing ${oldChair})` : ''}.`);
    } else if (promise.position === 'member') {
      if (!cm.members.includes(member.name) && cm.members.length < cm.seats) {
        cm.members.push(member.name);
        promise.fulfilled = true;
        fulfilledCount++;

        addLog('success', '🏛️ Promise Fulfilled',
          `You placed <strong>${member.name}</strong> on the <strong>${cm.icon} ${cm.name}</strong> committee.`);
      }
    }
  });

  if (fulfilledCount > 0) {
    addLog('headline', '🎯 Alliance Promises Kept',
      `You fulfilled ${fulfilledCount} alliance promise(s) made during coalition building.`);
  }
}

// ============================================================
// SPEAKERSHIP SYSTEM
// ============================================================

function declareSpeakerCandidacy() {
  if (GameState.speakerRaceActive) {
    addLog('failure', 'Race Already Active', 'A speaker election is already in progress.');
    return;
  }

  // Check if eligible (can run at any time)
  GameState.speakerRaceActive = true;
  GameState.candidates = [GameState.player.name];

  // Generate NPC candidates (most influential members from each party)
  const parties = ['Democrat', 'Republican'];
  parties.forEach(party => {
    const candidates = GameState.congress
      .filter(m => m.party === party && m.name !== GameState.player.name)
      .sort((a, b) => b.influence - a.influence)
      .slice(0, 1);
    if (candidates.length > 0) {
      GameState.candidates.push(candidates[0].name);
    }
  });

  // Add Independent candidate if high influence
  const indCands = GameState.congress
    .filter(m => m.party === 'Independent' && m.name !== GameState.player.name)
    .sort((a, b) => b.influence - a.influence)
    .slice(0, 1);
  if (indCands.length > 0) {
    GameState.candidates.push(indCands[0].name);
  }

  addLog('headline', '🗳️ Speaker Race Begins!',
    `${GameState.player.name} declares candidacy for Speaker of the House! Candidates: ${GameState.candidates.join(', ')}`);
  
  openSpeakerRace();
  updateUI();
}

function openSpeakerRace() {
  if (!GameState.speakerRaceActive) {
    // Check if election is upcoming
    if (GameState.speaker && GameState.turn < GameState.speakerElectionTurn) {
      const turnsLeft = GameState.speakerElectionTurn - GameState.turn;
      let html = '<h2>🗳️ Speaker of the House</h2>';
      html += `<p style="color:#888; font-size:0.85em;">Current Speaker: <strong>${GameState.speaker}</strong></p>`;
      html += `<p style="color:#f39c12;">Next election in ${turnsLeft} turn(s) (Turn ${GameState.speakerElectionTurn})</p>`;
      html += `<p style="color:#888; font-size:0.85em; margin-top:8px;">Build your coalition and rally support before the election!</p>`;
      if (!GameState.candidates.includes(GameState.player.name)) {
        html += `<button class="modal-btn primary" onclick="closeModal(); declareSpeakerCandidacy()" style="margin-top:12px;">🗳️ Declare Candidacy</button>`;
      }
      html += '<button class="modal-close" onclick="closeModal()">Close</button>';
      showCommitteeModal(html);
      return;
    }

    // No speaker yet (first election)
    let html = '<h2>🗳️ Speaker of the House</h2>';
    html += '<p style="color:#888; font-size:0.85em;">The House needs a Speaker! The next election is at Turn 10.</p>';
    html += `<p style="color:#f39c12;">Current turn: ${GameState.turn} | Election: Turn ${GameState.speakerElectionTurn}</p>`;
    if (!GameState.candidates.includes(GameState.player.name)) {
      html += `<button class="modal-btn primary" onclick="closeModal(); declareSpeakerCandidacy()" style="margin-top:12px;">🗳️ Declare Candidacy</button>`;
    }
    html += '<button class="modal-close" onclick="closeModal()">Close</button>';
    showCommitteeModal(html);
    return;
  }

  // Active race
  let html = '<h2>🗳️ Speaker Race</h2>';
  html += `<p style="color:#888; font-size:0.85em;">Candidates are campaigning. The election will be held at Turn ${GameState.speakerElectionTurn}</p>`;

  // Show candidates
  html += '<h4 style="color:#e94560; margin:12px 0 8px 0;">🏃 Candidates</h4>';
  GameState.candidates.forEach(name => {
    const isYou = name === GameState.player.name;
    const m = getMemberByName(name);
    if (!m) return;
    const partyTag = m.party ? `<span class="member-party-tag ${m.party.toLowerCase()}">${m.party}</span>` : '';
    const votes = countSpeakerVotes(isYou ? 'you' : name);
    const partyVotes = countPartySpeakerVotes(name);
    
    html += `<div class="member-card" style="${isYou ? 'border-left:3px solid #e94560;' : ''}">
      <div class="member-header">
        <span class="member-name">${name} ${isYou ? '<span style="color:#e94560;">(You)</span>' : ''}</span>
        ${partyTag}
        <span style="color:#f39c12; font-weight:600;">${votes} votes</span>
      </div>
      <div class="member-info">
        Influence: ${m.influence} | Approval: ${GameState.player.approval}% | Bills Passed: ${GameState.player.billsPassed}
        ${isYou ? `<br>🤝 Coalition: ${Object.values(GameState.alliances).filter(a => a.loyal).length} allies` : `<br>Party support: ${partyVotes}/${GameState.congress.filter(m2 => m2.party === m.party).length}`}
      </div>
    </div>`;
  });

  // Campaign actions
  if (GameState.candidates.includes(GameState.player.name) && GameState.actionsLeft > 0) {
    html += '<h4 style="color:#2ecc71; margin:12px 0 8px 0;">🎯 Campaign Actions</h4>';
    html += '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">';
    html += `<button class="lobby-btn" onclick="closeModal(); negotiateSpeakerVote()" style="flex:1; min-width:120px;">🤝 Negotiate Vote</button>`;
    html += `<button class="lobby-btn" onclick="closeModal(); campaignSpeakerSpeech()" style="flex:1; min-width:120px;">🎤 Campaign Speech</button>`;
    html += `<button class="lobby-btn" onclick="closeModal(); buildSpeakerCoalition()" style="flex:1; min-width:120px;">🤝 Rally Allies</button>`;
    html += '</div>';
  }

  // Overall projection
  const myVotes = countSpeakerVotes('you');
  if (myVotes >= 23) {
    html += `<div style="margin-top:12px; padding:12px; background:rgba(46,204,113,0.1); border-radius:8px; border:1px solid #2ecc71; text-align:center;">
      <span style="color:#2ecc71; font-weight:700;">✅ You have ${myVotes}/23 projected votes — enough to win!</span>
    </div>`;
  } else {
    html += `<div style="margin-top:12px; padding:12px; background:rgba(243,156,18,0.1); border-radius:8px; border:1px solid #f39c12; text-align:center;">
      <span style="color:#f39c12;">⚠️ You have ${myVotes}/23 projected votes. Keep campaigning!</span>
    </div>`;
  }

  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showCommitteeModal(html);
}

function countSpeakerVotes(candidate) {
  let votes = 0;
  const candName = candidate === 'you' ? GameState.player.name : candidate;
  
  GameState.congress.forEach(m => {
    const isYou = candName === GameState.player.name;
    
    // Allied members always vote for you
    if (isYou && GameState.alliances[m.name] && GameState.alliances[m.name].loyal) {
      votes++;
      return;
    }

    // Check deals
    const deal = GameState.speakerDeals.find(d => d.memberName === m.name);
    if (deal && isYou) {
      votes++;
      return;
    }

    // Calculate chance to vote for candidate
    let chance = 0.3;
    
    // Same party
    if (m.party === GameState.player.party && isYou) chance += 0.3;
    else if (m.party === getMemberByName(candName)?.party) chance += 0.25;
    
    // Ideology match
    const candMember = getMemberByName(candName);
    if (candMember) {
      const ideoDiff = Math.abs(m.ideology - candMember.ideology);
      chance -= (ideoDiff / 100) * 0.3;
    }
    
    // Influence factor
    if (isYou) {
      chance += (GameState.player.influence / 500) * 0.15;
      chance += (GameState.player.approval / 100) * 0.1;
      chance += (GameState.player.billsPassed / 10) * 0.05;
      chance += (GameState.player.populationSupport || 0) / 500;
    }
    
    // Personality
    if (m.personality.type === 'Loyal Party Member') chance += 0.1;
    if (m.personality.type === 'Swing Voter') chance += Math.random() * 0.1;
    if (m.personality.type === 'Principled') chance += (1 - Math.abs(m.ideology - GameState.player.ideology) / 100) * 0.1;

    if (Math.random() < chance) votes++;
  });

  return votes;
}

function countPartySpeakerVotes(candName) {
  const m = getMemberByName(candName);
  if (!m) return 0;
  return GameState.congress.filter(m2 => m2.party === m.party && m2.name !== candName).length;
}

// ============================================================
// CAMPAIGN ACTIONS
// ============================================================

function negotiateSpeakerVote() {
  if (GameState.actionsLeft <= 0) return;
  if (!GameState.speakerRaceActive) return;

  // Show list of members not yet committed
  const undecided = GameState.congress.filter(m => {
    const alreadyDealt = GameState.speakerDeals.find(d => d.memberName === m.name);
    return !alreadyDealt;
  });

  if (undecided.length === 0) {
    addLog('event', 'All Members Committed', 'Every member has already made their decision.');
    return;
  }

  let html = '<h2>🤝 Negotiate Vote</h2>';
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Approach a member and make a deal in exchange for their speaker vote. Costs 1 action.</p>';

  undecided.slice(0, 8).forEach(m => {
    const isAllied = GameState.alliances[m.name] && GameState.alliances[m.name].loyal;
    const influence = GameState.player.influence;
    const partyBonus = m.party === GameState.player.party ? ' (+party bonus)' : '';

    // Determine what they want
    let demands = [];
    if (isAllied) {
      demands.push(`Already allied — will vote for you`);
    } else {
      // Check if they'd want a committee position
      const availableChairs = Object.entries(GameState.committees)
        .filter(([id, cm]) => cm.chair && cm.chair !== GameState.player.name && cm.members.includes(m.name));
      
      if (availableChairs.length > 0 && Math.random() < 0.4) {
        const randChair = pick(availableChairs);
        demands.push(`Wants to be chair of ${randChair[1].name}`);
      } else {
        const committees = Object.values(GameState.committees).filter(c => !c.members.includes(m.name) && c.members.length < c.seats);
        if (committees.length > 0 && Math.random() < 0.3) {
          const randCm = pick(committees);
          demands.push(`Wants a seat on ${randCm.name}`);
        } else {
          demands.push(`Wants favor${partyBonus}`);
        }
      }
    }

    const partyTag = `<span class="member-party-tag ${m.party.toLowerCase()}">${m.party}</span>`;
    const demandText = isAllied ? demands[0] : `<span style="color:#f39c12;">${pick(demands)}</span>`;

    html += `<div class="member-card">
      <div class="member-header">
        <span class="member-name">${m.name} ${partyTag}</span>
        <span style="color:#888;">Favor: ${m.favorWithPlayer}%</span>
      </div>
      <div class="member-info">
        ${getMemberIdeologyLabel(m.ideology)} | ${m.personality.type}
        <br>${demandText}
      </div>
      ${!isAllied ? `<div class="lobby-actions">
        <button class="lobby-btn" onclick="attemptSpeakerDeal(${GameState.congress.indexOf(m)})">🤝 Make Deal</button>
        <button class="lobby-btn" onclick="attemptSpeakerPersuade(${GameState.congress.indexOf(m)})">💬 Persuade</button>
      </div>` : '<div style="color:#2ecc71; font-size:0.85em; padding:4px;">✅ Will vote for you</div>'}
    </div>`;
  });

  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showCommitteeModal(html);
}

function attemptSpeakerDeal(memberIdx) {
  if (GameState.actionsLeft <= 0) return;
  const member = GameState.congress[memberIdx];
  if (!member) return;
  if (GameState.speakerDeals.find(d => d.memberName === member.name)) return;

  GameState.actionsLeft--;
  GameState.player.politicalCapital -= 2;

  // Determine a realistic demand
  let demandType = 'favor';
  let demandDetail = null;

  // 40% chance they want a committee seat
  const openCommittees = Object.values(GameState.committees).filter(c => !c.members.includes(member.name) && c.members.length < c.seats);
  const memberCommittees = Object.values(GameState.committees).filter(c => c.members.includes(member.name));
  const chairCommittees = memberCommittees.filter(c => c.chair !== member.name);

  if (chairCommittees.length > 0 && Math.random() < 0.4 && GameState.speakerRaceActive) {
    demandType = 'chair';
    demandDetail = pick(chairCommittees).id;
  } else if (openCommittees.length > 0 && Math.random() < 0.3) {
    demandType = 'committee';
    demandDetail = pick(openCommittees).id;
  }

  // Success based on favor + influence + what you're offering
  let successChance = 0.4 + (member.favorWithPlayer || 0) / 200 + (GameState.player.influence / 500) * 0.2;
  if (demandType === 'chair') successChance += 0.1; // more appealing offer
  if (member.party === GameState.player.party) successChance += 0.15;

  if (Math.random() < successChance) {
    GameState.speakerDeals.push({
      memberName: member.name,
      demandType: demandType,
      demandDetail: demandDetail,
      fulfilled: false
    });
    member.favorWithPlayer += 10;

    const demandText = demandType === 'chair' ? 'promised a committee chair' :
                       demandType === 'committee' ? 'promised a committee seat' :
                       'agreed with your vision';
    
    addLog('success', '🤝 Deal Made',
      `${member.name} ${demandText} in exchange for their speaker vote.`);
  } else {
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 3);
    addLog('failure', '❌ Deal Rejected',
      `${member.name} rejected your offer. They need more convincing.`);
  }

  updateUI();
  openSpeakerRace();
}

function attemptSpeakerPersuade(memberIdx) {
  if (GameState.actionsLeft <= 0) return;
  const member = GameState.congress[memberIdx];
  if (!member) return;
  if (GameState.speakerDeals.find(d => d.memberName === member.name)) return;

  GameState.actionsLeft--;

  let successChance = 0.3;
  successChance += (GameState.player.influence / 500) * 0.2;
  successChance += (GameState.player.approval / 100) * 0.15;
  successChance += (GameState.player.populationSupport || 0) / 400;
  successChance += member.party === GameState.player.party ? 0.15 : -0.1;
  successChance += (member.favorWithPlayer || 0) / 300;

  if (Math.random() < successChance) {
    GameState.speakerDeals.push({
      memberName: member.name,
      demandType: 'persuaded',
      demandDetail: null,
      fulfilled: true
    });
    member.favorWithPlayer += 5;
    addLog('success', '🎯 Persuaded!',
      `${member.name} is convinced by your vision and will vote for you as Speaker.`);
  } else {
    member.favorWithPlayer = Math.max(0, (member.favorWithPlayer || 0) - 3);
    addLog('failure', '❌ Not Convinced',
      `${member.name} remains unconvinced. They need more than words.`);
  }

  updateUI();
  openSpeakerRace();
}

function campaignSpeakerSpeech() {
  if (GameState.actionsLeft <= 0) return;
  GameState.actionsLeft--;

  // Boost public support
  const popGain = rand(5, 15);
  GameState.player.populationSupport = (GameState.player.populationSupport || 0) + popGain;
  GameState.player.approval = clamp(GameState.player.approval + rand(2, 5), 0, 100);
  GameState.player.reputation += rand(1, 3);

  addLog('success', '🎤 Campaign Speech',
    `You delivered a powerful campaign speech! Population support +${popGain}, Approval +${rand(2, 5)}, Reputation +${rand(1, 3)}`);
  updateUI();
  openSpeakerRace();
}

function buildSpeakerCoalition() {
  if (GameState.actionsLeft <= 0) return;
  GameState.actionsLeft--;
  GameState.player.politicalCapital -= 2;

  // Rally existing allies to strengthen their loyalty
  const allies = Object.entries(GameState.alliances).filter(([k, v]) => v.loyal);
  if (allies.length === 0) {
    addLog('failure', 'No Allies', 'You have no allies to rally. Build alliances first.');
    GameState.actionsLeft++;
    GameState.player.politicalCapital += 2;
    return;
  }

  let swayedCount = 0;
  allies.forEach(([name, data]) => {
    const m = getMemberByName(name);
    if (!m) return;
    if (Math.random() < 0.6) {
      m.favorWithPlayer += rand(3, 8);
      m.loyalty = clamp(m.loyalty + rand(2, 5), 0, 100);
      swayedCount++;
    }
  });

  GameState.player.reputation += rand(1, 3);
  addLog('success', `🤝 Coalition Rally`,
    `You rallied your coalition! ${swayedCount}/${allies.length} allies strengthened their commitment. Reputation +${rand(1, 3)}`);
  updateUI();
  openSpeakerRace();
}

// ============================================================
// SPEAKER ELECTION (called at turn 10, 20, 30...)
// ============================================================

function executeSpeakerElection() {
  if (!GameState.speakerRaceActive && GameState.candidates.length === 0) {
    // If no one declared, auto-generate candidates
    declareSpeakerCandidacy();
  }

  // Actually count votes using the chamber animation
  showChamberSpeakerVote();
}

function showChamberSpeakerVote() {
  // Build vote tally for each candidate
  const tally = {};
  GameState.candidates.forEach(name => { tally[name] = 0; });

  const votes = [];
  GameState.congress.forEach((member, idx) => {
    let voteFor = null;
    const isYou = GameState.player.name;

    // Alliances always vote for you
    if (GameState.alliances[member.name] && GameState.alliances[member.name].loyal) {
      voteFor = isYou;
      votes.push({ member, vote: voteFor, idx });
      return;
    }

    // Deals
    const deal = GameState.speakerDeals.find(d => d.memberName === member.name);
    if (deal) {
      voteFor = isYou;
      votes.push({ member, vote: voteFor, idx });
      return;
    }

    // Calculate best candidate
    let bestCandidate = null;
    let bestScore = -999;

    GameState.candidates.forEach(candName => {
      let score = 0;
      const candMember = getMemberByName(candName);

      if (candMember) {
        if (candName === GameState.player.name) {
          // Player factors
          if (member.party === GameState.player.party) score += 30;
          else score -= 15;
          const ideoDiff = Math.abs(member.ideology - GameState.player.ideology);
          score -= ideoDiff * 0.4;
          score += GameState.player.influence * 0.1;
          score += GameState.player.approval * 0.1;
          score += (member.favorWithPlayer || 0) * 0.2;
          score += (GameState.player.populationSupport || 0) * 0.05;
          if (member.personality.type === 'Loyal Party Member' && member.party === GameState.player.party) score += 15;
          if (member.personality.type === 'Principled') score += (100 - ideoDiff) * 0.1;
          if (member.personality.type === 'Corrupt') score += (member.favorWithPlayer || 0) * 0.1;
          if (member.personality.type === 'Swing Voter') score += Math.random() * 10;
        } else {
          // NPC candidate
          if (member.party === candMember.party) score += 20;
          else score -= 10;
          const ideoDiff = Math.abs(member.ideology - candMember.ideology);
          score -= ideoDiff * 0.3;
          score += candMember.influence * 0.05;
        }
      }

      // Random factor
      score += Math.random() * 15;

      if (score > bestScore) {
        bestScore = score;
        bestCandidate = candName;
      }
    });

    voteFor = bestCandidate;
    votes.push({ member, vote: voteFor, idx });
  });

  // Tally
  votes.forEach(v => { tally[v.vote] = (tally[v.vote] || 0) + 1; });

  // Find winner
  const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);
  const winner = sorted[0][0];
  const winnerVotes = sorted[0][1];
  const isPlayerWinner = winner === GameState.player.name;

  // Apply result
  GameState.speaker = winner;
  GameState.speakerRaceActive = false;
  GameState.speakerElectionTurn = GameState.turn + 10;
  GameState.candidates = [];
  GameState.speakerDeals = [];

  if (isPlayerWinner) {
    GameState.player.influence += 30;
    GameState.player.reputation += 20;
    GameState.won = true;

    fulfillAlliancePromises();

    addLog('success', '🏆 You Are Speaker of the House!',
      `With ${winnerVotes} votes, you have been elected Speaker! Influence +30, Reputation +20`);
    addLog('headline', HEADLINES[pick(HEADLINES.length)],
      `${GameState.player.name} elected Speaker of the House in historic vote!`);

    // Show win screen
    setTimeout(() => {
      document.getElementById('win-screen').classList.add('active');
      document.getElementById('win-text').textContent =
        `${GameState.player.name} has been elected Speaker of the House! ` +
        `After ${GameState.turn} turns, ${GameState.player.billsPassed} bills passed, ` +
        `and a coalition of ${Object.values(GameState.alliances).filter(a => a.loyal).length} allies, ` +
        `you now lead the House of Representatives.`;
    }, 500);
  } else {
    addLog('failure', `❌ ${winner} Wins Speakership`,
      `${winner} won the speaker election with ${winnerVotes} votes. ` +
      `Your campaign fell short. You can try again at Turn ${GameState.speakerElectionTurn}.`);
  }

  // Clear campaign state but keep alliances
  GameState.speakerDeals = [];
  GameState.promisedPositions = [];

  updateUI();
}

// ============================================================
// VOTE OF NO CONFIDENCE
// ============================================================

function callNoConfidence() {
  if (!GameState.speaker) {
    addLog('failure', 'No Speaker', 'There is no Speaker to challenge.');
    return;
  }
  if (GameState.speaker === GameState.player.name) {
    addLog('failure', 'You Are Speaker', 'You cannot call a vote of no confidence against yourself!');
    return;
  }
  if (GameState.speakerRaceActive) {
    addLog('failure', 'Election Active', 'A speaker election is already in progress.');
    return;
  }

  // Check if 30% of members support it
  let supportCount = 0;
  GameState.congress.forEach(m => {
    if (m.party !== getMemberByName(GameState.speaker)?.party) supportCount++;
    else if (GameState.alliances[m.name] && GameState.alliances[m.name].loyal) supportCount++;
    else if ((m.favorWithPlayer || 0) > 50) supportCount++;
  });

  const pct = Math.round((supportCount / GameState.congress.length) * 100);
  
  if (supportCount >= 14) { // ~30% of 45
    addLog('headline', '⚡ Vote of No Confidence!',
      `${supportCount} members (${pct}%) support a no-confidence vote against Speaker ${GameState.speaker}! A new election will be held.`);
    
    // Trigger immediate election
    GameState.speaker = null;
    GameState.speakerElectionTurn = GameState.turn;
    declareSpeakerCandidacy();
  } else {
    addLog('failure', '❌ No Confidence Fails',
      `Only ${supportCount} members (${pct}%) support a no-confidence vote. Need at least 14 (30%).`);
  }
}

// ============================================================
// INTEGRATION: BILL COMMITTEE ASSIGNMENT
// ============================================================

function assignBillToCommittee(bill) {
  // Find matching committee by category
  const def = COMMITTEE_DEFS.find(d => d.category === bill.category);
  if (!def) return false;

  const cm = GameState.committees[def.id];
  if (!cm) return false;

  cm.pendingBills.push(bill.id);
  bill.status = 'in_committee';
  return true;
}

// Hook into bill introduction
if (typeof confirmIntroduceBillWithProvisions === 'function') {
    const origConfirmIntroduce = confirmIntroduceBillWithProvisions;
    confirmIntroduceBillWithProvisions = function() {
        // Save reference before original function clears it
        const billTemplate = pendingBillSelection ? { ...pendingBillSelection } : null;
        const lastBillCount = GameState.bills.length;
        
        origConfirmIntroduce.call(this);
        
        // The last added bill is the one we just introduced
        const lastBill = GameState.bills[GameState.bills.length - 1];
        if (lastBill && billTemplate) {
            assignBillToCommittee(lastBill);
            const def = COMMITTEE_DEFS.find(d => d.category === lastBill.category);
            if (def) {
                addLog('event', '📋 Bill Referred to Committee',
                    `${lastBill.name} has been referred to the ${def.icon} ${def.name} committee for markup.`);
            }
        }
    };
}

// ============================================================
// INTEGRATION: TURN SYSTEM HOOK
// ============================================================

// Hook into nextTurn to process committees and check speaker election
if (typeof window.nextTurn === 'function') {
    const origNextTurn = window.nextTurn;
    window.nextTurn = function() {
        // Process committee markups
        processCommitteeMarkup();

        // Check speaker election
        if (GameState.turn >= GameState.speakerElectionTurn) {
            executeSpeakerElection();
        }

        // Call original nextTurn
        origNextTurn();
    };
}

console.log('Committees, Coalitions & Speakership System loaded.');
