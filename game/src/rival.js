// Emberfall Duels — the rival AI.
// It plays through the exact same legal-move rules as the player, and it
// telegraphs its next move with an intent icon so losses feel fair.
(function () {
  'use strict';
  var EF = (window.EF = window.EF || {});

  // Rough value of a play, from the rival's seat. Higher is better.
  function ratePlay(state, play) {
    var card = play.card;
    var lane = state.lanes[play.laneIndex];
    var score = card.cost * 2;
    if (card.kind === 'creature') {
      score += card.atk * 3 + card.hp * 2;
      if (card.kw.indexOf('Kindle') >= 0 && lane.id === card.suit) score += 9;
      if (card.kw.indexOf('Guard') >= 0) score += 5;
      if (card.kw.indexOf('Surge') >= 0) score += 6;
      if (card.kw.indexOf('Mend') >= 0 && state.rival.life < state.rival.maxLife - 2) score += 4;
      // Blocking a big attacker is worth a lot; feeding a small one is not.
      var foe = lane.player;
      if (foe) score += Math.min(foe.atk, card.hp) * 2;
      else score += 4; // open lane threatens face damage
    } else if (card.spell === 'damage') {
      var target = lane.player;
      if (target) {
        score += target.atk * 3;
        if (card.amount >= target.hp) score += 12; // clean removal
      }
    } else if (card.spell === 'wave') {
      var hits = 0;
      state.lanes.forEach(function (l) { if (l.player) hits += 1; });
      score += hits * 7;
    } else if (card.spell === 'buff') {
      if (lane.rival) score += lane.rival.atk + 6;
    } else if (card.spell === 'heal') {
      score += state.rival.life <= 12 ? 14 : 3;
    } else if (card.spell === 'draw') {
      score += state.rival.hand.length <= 3 ? 10 : 5;
    }
    return score;
  }

  function bestPlay(state) {
    var plays = EF.legalPlays(state, 'rival');
    if (!plays.length) return null;
    var jitter = state.difficulty === 'ember' ? 14 : state.difficulty === 'blaze' ? 5 : 0;
    var best = null;
    var bestScore = -Infinity;
    plays.forEach(function (play) {
      var s = ratePlay(state, play) + state.rng() * jitter;
      if (s > bestScore) {
        bestScore = s;
        best = play;
      }
    });
    return best;
  }

  // The intent shown during the player's turn: what the rival most wants
  // to do next, as an icon plus a plain-words label.
  EF.planIntent = function (state) {
    if (state.phase === 'over') {
      state.intent = null;
      return;
    }
    var affordable = state.rival.hand.filter(function (c) {
      return c.cost <= Math.min(10, state.turn + 1);
    });
    if (!affordable.length) {
      state.intent = { icon: '☾', label: 'Gathering strength' };
      return;
    }
    var top = affordable.slice().sort(function (a, b) { return b.cost - a.cost; })[0];
    if (top.kind === 'spell' && (top.spell === 'damage' || top.spell === 'wave')) {
      state.intent = { icon: '✸', label: 'Plans ' + top.name };
    } else if (top.kind === 'spell') {
      state.intent = { icon: '✦', label: 'Plans ' + top.name };
    } else if (top.kw.indexOf('Guard') >= 0) {
      state.intent = { icon: '♜', label: 'Plans a Guard: ' + top.name };
    } else {
      state.intent = { icon: '⚔', label: 'Plans ' + top.name };
    }
  };

  // Play the rival's whole turn synchronously; render.js animates the
  // resulting events. Returns the list of card names played, for sound.
  EF.rivalTurn = function (state) {
    var played = [];
    var guard = 0;
    while (state.phase !== 'over' && guard < 8) {
      guard += 1;
      var play = bestPlay(state);
      if (!play) break;
      // On Ember the rival sometimes holds back, to stay beatable.
      if (state.difficulty === 'ember' && played.length >= 1 && state.rng() < 0.45) break;
      var name = play.card.name;
      var problem = EF.playCard(state, 'rival', play.handIndex, play.laneIndex);
      if (problem) break;
      played.push(name);
    }
    EF.combat(state, 'rival');
    return played;
  };
})();
