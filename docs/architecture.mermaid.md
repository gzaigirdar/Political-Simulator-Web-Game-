# Congress Simulator — Module Architecture

> _Plain text diagram — no renderer needed._

## Dependency Flow

```
═══════════════════════════════════════════════════════════════════
                          index.html
   <script type="module" src="js/main.js">     +     styles.css
════════════════════════════════╤══════════════════════╤══════════
                                │ loads                │ links
                                ▼                      ▼
                     ┌─────────────────────┐   ┌──────────────┐
                     │      main.js        │   │  styles.css  │
                     │   (game orchestrator,   │  (styling)   │
                     │    event listeners,     │              │
                     │    turn loop)           │              │
                     └──┬──┬──┬──┬──┬──┬──┬─┘  └──────────────┘
                        │  │  │  │  │  │  │
          ┌─────────────┘  │  │  │  │  │  └──────────────┐
          ▼                ▼  ▼  ▼  ▼  ▼                 ▼
   ┌────────────┐   ┌─────────────────────────────┐  ┌──────────┐
   │   ui.js    │   │     game logic modules      │  │ utils.js │
   │ (renders   │   │                             │  │(helpers) │
   │  all DOM,  │   │  ┌────────┐ ┌───────────┐   │  │          │
   │  modals,   │   │  │votes.js│ │committees │   │  │ rand()   │
   │  log)      │   │  │(calc   │ │.js        │   │  │ pick()   │
   └───┬──┬──┬──┘   │  │support)│ │(init,     │   │  │ clamp()  │
       │  │  │      │  └───┬────┘ │ join,     │   │  │getMember │
       │  │  │      │      │      │ challenge)│   │  │ByName()  │
       ▼  ▼  ▼      │      ▼      └─────┬─────┘   │  └──────────┘
   ┌───────────┐    │  ┌──────────┐     │         │
   │ lobbying  │    │  │alliances │     │ imports │
   │ .js       │    │  │.js       │     │ utils   │
   │           │    │  │(offers,  │     └─────────┘
   │ lobby     │    │  │ promises)│
   │ Member()  │    │  └────┬─────┘
   │ tradeFavor│    │       │
   └───────────┘    │       ▼
                    │  ┌───────────┐
                    │  │speakership│
                    │  │.js        │
                    │  │(speaker   │
                    │  │ race,     │
                    │  │ election) │
                    │  └───────────┘
                    └─────────────────────────────┘

                  ┌─────────────────────────────────────┐
                  │       Data / Config modules         │
                  │  (no imports — pure exports)        │
                  │                                     │
                  │  ┌──────────┐  ┌──────────┐        │
                  │  │billData  │  │ events   │        │
                  │  │.js       │  │ .js      │        │
                  │  │(BILL     │  │(RANDOM_  │        │
                  │  │TEMPLATES,│  │EVENTS,   │        │
                  │  │AMENDMENTS│  │HEADLINES)│        │
                  │  └──────────┘  └──────────┘        │
                  │                                     │
                  │  ┌──────────┐  ┌──────────────┐     │
                  │  │gameState │  │ congressGen  │     │
                  │  │.js       │  │ .js          │     │
                  │  │(create   │  │(generate     │     │
                  │  │GameState,│  │ Congress)    │     │
                  │  │RANKS,    │  │              │     │
                  │  │TOPICS)   │  │              │     │
                  │  └──────────┘  └──────────────┘     │
                  └─────────────────────────────────────┘
```

## Dependency Table

| Module | Imports From | Exports |
|--------|-------------|---------|
| **main.js** | gameState, congressGen, committees, alliances, speakership, events, votes, utils, ui | (entry point — no exports) |
| **ui.js** | gameState, billData, votes, committees, alliances, speakership, utils, events, lobbying, speeches | All rendering functions (modals, updateUI, addLog, etc.) |
| **committees.js** | utils, votes | initCommittees, requestCommitteeJoin, challengeChair, processCommitteeMarkup |
| **alliances.js** | utils | processAllianceOffer, removeAlliance, countSharedCommittees |
| **speakership.js** | utils, gameState | declareSpeakerCandidacy, countSpeakerVotes, runSpeakerElection, callNoConfidence, checkRank |
| **votes.js** | utils | calculateSupport, runFloorVote, runCommitteeVote, recalcBillDifficulty, getAmendmentBonuses |
| **congressGen.js** | utils, gameState | generateCongress |
| **lobbying.js** | utils | lobbyMember, tradeFavor |
| **speeches.js** | utils | processSpeech, getSpeechFlavorText |
| **gameState.js** | (none) | createGameState, RANKS, TOPIC_CATEGORIES, PERSONALITIES |
| **billData.js** | (none) | BILL_TEMPLATES, AMENDMENTS, getAllBillTemplates |
| **events.js** | (none) | RANDOM_EVENTS, HEADLINES, triggerRandomEvent |
| **utils.js** | (none) | rand, pick, clamp, getPartyColor, getMemberIdeologyLabel, getMemberByName, roundTo |

## Quick Reference

| File | Purpose |
|------|---------|
| **main.js** | Entry point. Wires event listeners, starts game, runs turn loop. |
| **ui.js** | All DOM manipulation — modals, log, stat bars, bill trackers, chamber animation. |
| **utils.js** | Pure helper functions used everywhere. |
| **votes.js** | Vote math — support calculation, difficulty modifiers, floor & committee votes. |
| **committees.js** | Committee init, membership, chair challenges, markup processing. |
| **alliances.js** | Alliance offers, promises, coalition management. |
| **speakership.js** | Speaker race, elections, no-confidence, rank advancement. |
| **congressGen.js** | Generates the 45 NPC members at game start. |
| **lobbying.js** | Persuading members, trading favors. |
| **speeches.js** | Floor speeches and media appearances. |
| **gameState.js** | State factory + constants (RANKS, PERSONALITIES, TOPIC_CATEGORIES). |
| **billData.js** | All bill templates, provisions, and amendment definitions. |
| **events.js** | Random event data and trigger function. |
| **index.html** | HTML structure — no inline onclick, clean IDs for event binding. |
| **styles.css** | All styling — unchanged from original 1,440 lines. |

## Data Flow Summary

```
User clicks button
        │
        ▼
  main.js event listener
        │
        ▼
  ui.js function (builds modal HTML, shows it)
        │
        ▼
  Game logic function (imported from votes / committees / etc.)
  — reads / mutates gameState
  — returns result object
        │
        ▼
  ui.js (displays result via updateUI / addLog)