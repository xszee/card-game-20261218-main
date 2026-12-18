// Emberfall Duels — duel state and rules.
// Pure logic: no DOM here. render.js draws whatever this state says,
// rival.js decides the AI's plays through the same legal-move functions.
(function () {
  'use strict';
  var EF = (window.EF = window.EF || {});

  EF.DIFFICULTIES = {
    ember: { label: 'Ember', rivalLife: 20, rivalName: 'Pell the Spark', blurb: 'A gentle first duel.' },
    blaze: { label: 'Blaze', rivalLife: 24, rivalName: 'Sister Vex', blurb: 'The intended duel.' },
    inferno: { label: 'Inferno', rivalLife: 28, rivalName: 'The Ashen Court', blurb: 'No mercy, extra energy.' },
  };

  function hero(name, life) {
    return {
      name: name,
      life: life,
      maxLife: life,
      energy: 0,
      maxEnergy: 0,
      hand: [],
      deck: [],
      discard: [],
      fatigue: 0,
    };
  }

  EF.newDuel = function (seed, difficultyKey) {
    var diff = EF.DIFFICULTIES[difficultyKey] || EF.DIFFICULTIES.blaze;
    var rng = EF.makeRng(seed);
    var state = {
      seed: seed,
      difficulty: difficultyKey,
      rng: rng,
      turn: 1,
      phase: 'title', // title | player | rival | over
      player: hero('You, the Emberbearer', 24),
      rival: hero(diff.rivalName, diff.rivalLife),
      lanes: EF.LANES.map(function (lane) {
        return { id: lane.id, player: null, rival: null };
      }),
      selected: -1, // index into player.hand
      log: [],
      intent: null, // rival's telegraphed next play {icon, label}
      winner: null,
      stats: { dealt: 0, taken: 0, played: 0, slain: 0, healed: 0 },
      events: [], // transient animation cues for render.js
    };
    state.player.deck = EF.buildDeck(rng);
    state.rival.deck = EF.buildDeck(rng);
    for (var i = 0; i < 5; i++) {
      EF.draw(state, 'player', true);
      EF.draw(state, 'rival', true);
    }
    return state;
  };

  EF.other = function (side) {
    return side === 'player' ? 'rival' : 'player';
  };

  EF.log = function (state, text) {
    state.log.unshift(text);
    if (state.log.length > 6) state.log.length = 6;
  };

  EF.draw = function (state, side, silent) {
    var h = state[side];
    if (h.deck.length === 0) {
      h.fatigue += 1;
      h.life -= h.fatigue;
      if (!silent) EF.log(state, h.name + ' is out of cards: ' + h.fatigue + ' fatigue.');
      EF.checkEnd(state);
      return null;
    }
    var card = h.deck.pop();
    if (h.hand.length >= 8) {
      h.discard.push(card);
      if (!silent) EF.log(state, h.name + ' burns ' + card.name + ' (full hand).');
      return null;
    }
    h.hand.push(card);
    return card;
  };

  EF.startTurn = function (state, side) {
    var h = state[side];
    var bonus = side === 'rival' && state.difficulty === 'inferno' ? 1 : 0;
    h.maxEnergy = Math.min(10, state.turn + bonus);
    h.energy = h.maxEnergy;
    state.lanes.forEach(function (lane) {
      var c = lane[side];
      if (c) {
        c.ready = true;
        c.justPlayed = false;
      }
    });
    EF.draw(state, side, false);
  };

  // Why a card cannot be played into a lane, or null when it can.
  EF.playProblem = function (state, side, card, laneIndex) {
    var h = state[side];
    if (state.phase === 'over') return 'The duel is over.';
    if (card.cost > h.energy) return 'Needs ' + card.cost + ' energy.';
    var lane = state.lanes[laneIndex];
    if (card.kind === 'creature' && lane[side]) return 'That lane is occupied.';
    if (card.kind === 'spell' && card.spell === 'buff' && !lane[side]) {
      return 'Buff needs your creature in that lane.';
    }
    if (card.kind === 'spell' && card.spell === 'damage' && !lane[EF.other(side)]) {
      return 'No rival creature in that lane.';
    }
    return null;
  };

  EF.legalPlays = function (state, side) {
    var plays = [];
    state[side].hand.forEach(function (card, handIndex) {
      for (var laneIndex = 0; laneIndex < 3; laneIndex++) {
        if (!EF.playProblem(state, side, card, laneIndex)) {
          plays.push({ handIndex: handIndex, laneIndex: laneIndex, card: card });
        }
      }
    });
    return plays;
  };

  function healHero(state, side, amount) {
    var h = state[side];
    var before = h.life;
    h.life = Math.min(h.maxLife, h.life + amount);
    if (side === 'player') state.stats.healed += h.life - before;
    return h.life - before;
  }

  function killCheck(state, laneIndex, side) {
    var lane = state.lanes[laneIndex];
    var c = lane[side];
    if (c && c.hp <= 0) {
      lane[side] = null;
      state[side].discard.push(c);
      state.events.push({ type: 'death', lane: laneIndex, side: side, name: c.name });
      EF.log(state, c.name + ' crumbles to ash.');
      if (side === 'rival') state.stats.slain += 1;
      return true;
    }
    return false;
  }

  EF.damageCreature = function (state, laneIndex, side, amount, sourceName) {
    var c = state.lanes[laneIndex][side];
    if (!c) return 0;
    c.hp -= amount;
    state.events.push({ type: 'hit', lane: laneIndex, side: side, amount: amount });
    EF.log(state, sourceName + ' hits ' + c.name + ' for ' + amount + '.');
    killCheck(state, laneIndex, side);
    return amount;
  };

  // Face damage respects Guard: the first Guard creature eats the blow.
  EF.damageFace = function (state, defenderSide, amount, sourceName) {
    for (var i = 0; i < 3; i++) {
      var c = state.lanes[i][defenderSide];
      if (c && c.kw.indexOf('Guard') >= 0) {
        EF.log(state, c.name + ' guards the blow!');
        return EF.damageCreature(state, i, defenderSide, amount, sourceName);
      }
    }
    var h = state[defenderSide];
    h.life -= amount;
    state.events.push({ type: 'face', side: defenderSide, amount: amount });
    EF.log(state, sourceName + ' strikes ' + h.name + ' for ' + amount + '!');
    if (defenderSide === 'rival') state.stats.dealt += amount;
    else state.stats.taken += amount;
    EF.checkEnd(state);
    return amount;
  };

  EF.playCard = function (state, side, handIndex, laneIndex) {
    var h = state[side];
    var card = h.hand[handIndex];
    if (!card) return 'No such card.';
    var problem = EF.playProblem(state, side, card, laneIndex);
    if (problem) return problem;
    h.hand.splice(handIndex, 1);
    h.energy -= card.cost;
    if (side === 'player') state.stats.played += 1;
    var lane = state.lanes[laneIndex];

    if (card.kind === 'creature') {
      card.justPlayed = true;
      card.ready = card.kw.indexOf('Surge') >= 0;
      if (card.kw.indexOf('Kindle') >= 0 && lane.id === card.suit) {
        card.atk += 2;
        card.hp += 2;
        card.maxHp += 2;
        card.kindled = true;
        state.events.push({ type: 'kindle', lane: laneIndex, side: side });
        EF.log(state, card.name + ' kindles in its home lane: +2/+2!');
      } else {
        EF.log(state, h.name + ' plays ' + card.name + '.');
      }
      lane[side] = card;
      state.events.push({ type: 'play', lane: laneIndex, side: side, uid: card.uid });
      if (card.kw.indexOf('Mend') >= 0) {
        var healed = healHero(state, side, 3);
        if (healed > 0) EF.log(state, card.name + ' mends ' + h.name + ' for ' + healed + '.');
      }
      return null;
    }

    // Spells resolve immediately, then go to the discard pile.
    EF.log(state, h.name + ' casts ' + card.name + '.');
    state.events.push({ type: 'spell', lane: laneIndex, side: side, name: card.name });
    if (card.spell === 'damage') {
      EF.damageCreature(state, laneIndex, EF.other(side), card.amount, card.name);
    } else if (card.spell === 'wave') {
      for (var i = 0; i < 3; i++) {
        EF.damageCreature(state, i, EF.other(side), card.amount, card.name);
      }
    } else if (card.spell === 'buff') {
      var target = lane[side];
      target.atk += card.amount;
      target.hp += card.amount;
      target.maxHp += card.amount;
      EF.log(state, target.name + ' grows +' + card.amount + '/+' + card.amount + '.');
    } else if (card.spell === 'heal') {
      healHero(state, side, card.amount);
      EF.draw(state, side, false);
    } else if (card.spell === 'draw') {
      for (var d = 0; d < card.amount; d++) EF.draw(state, side, false);
    }
    h.discard.push(card);
    EF.checkEnd(state);
    return null;
  };

  // End-of-turn combat: every ready creature attacks across its lane,
  // or hits the opposing hero when the lane opposite is empty.
  EF.combat = function (state, side) {
    var foe = EF.other(side);
    for (var i = 0; i < 3; i++) {
      if (state.phase === 'over') return;
      var attacker = state.lanes[i][side];
      if (!attacker || !attacker.ready) continue;
      var defender = state.lanes[i][foe];
      state.events.push({ type: 'attack', lane: i, side: side });
      if (defender) {
        var back = defender.atk;
        EF.damageCreature(state, i, foe, attacker.atk, attacker.name);
        // The defender strikes back even if the blow was lethal.
        if (state.lanes[i][side] === attacker && back > 0) {
          attacker.hp -= back;
          state.events.push({ type: 'hit', lane: i, side: side, amount: back });
          killCheck(state, i, side);
        }
      } else {
        EF.damageFace(state, foe, attacker.atk, attacker.name);
      }
    }
  };

  EF.checkEnd = function (state) {
    if (state.phase === 'over') return;
    if (state.rival.life <= 0 && state.player.life > 0) state.winner = 'player';
    else if (state.player.life <= 0 && state.rival.life > 0) state.winner = 'rival';
    else if (state.player.life <= 0 && state.rival.life <= 0) state.winner = 'rival';
    if (state.winner) {
      state.phase = 'over';
      EF.log(state, state.winner === 'player' ? 'The ember endures. You win!' : 'Your ember gutters out.');
    }
  };

  EF.score = function (state) {
    var s = state.stats;
    var total = s.dealt * 40 + s.slain * 120 + s.played * 25 + s.healed * 15;
    if (state.winner === 'player') total += 1000 + Math.max(0, state.player.life) * 30;
    total += Math.max(0, 20 - state.turn) * 20;
    var rank = 'C';
    if (total >= 2600) rank = 'S';
    else if (total >= 2000) rank = 'A';
    else if (total >= 1300) rank = 'B';
    return { total: total, rank: rank };
  };
})();
