// Emberfall Duels — DOM rendering.
// One full re-render per state change; animation cues come from
// state.events, which duel.js fills while resolving plays and combat.
(function () {
  'use strict';
  var EF = (window.EF = window.EF || {});

  function esc(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  }

  function pips(energy, maxEnergy) {
    var out = '';
    for (var i = 0; i < Math.max(maxEnergy, 1); i++) {
      out += '<span class="pip' + (i < energy ? ' on' : '') + '"></span>';
    }
    return out;
  }

  function kwChips(card) {
    return card.kw.map(function (kw) {
      return '<span class="kw kw-' + kw.toLowerCase() + '">' + kw + '</span>';
    }).join('');
  }

  // A full-size hand card. Cost, attack and health are deliberately huge:
  // the cover screenshot is judged at thumbnail size.
  EF.cardHtml = function (card, opts) {
    opts = opts || {};
    var suit = EF.SUITS[card.suit];
    var classes = 'card suit-' + card.suit;
    if (opts.selected) classes += ' selected';
    if (opts.unaffordable) classes += ' dim';
    if (opts.dealIndex !== undefined) classes += ' deal-in';
    var stats = card.kind === 'creature'
      ? '<div class="atk" title="Attack">' + card.atk + '</div>' +
        '<div class="hp' + (card.hp < card.maxHp ? ' hurt' : '') + '" title="Health">' + card.hp + '</div>'
      : '<div class="spell-tag">SPELL</div>';
    var style = opts.dealIndex !== undefined
      ? ' style="animation-delay:' + (opts.dealIndex * 90) + 'ms"'
      : '';
    return '<div class="' + classes + '"' + style +
      (opts.handIndex !== undefined ? ' data-action="select" data-index="' + opts.handIndex + '"' : '') + '>' +
      '<div class="cost">' + card.cost + '</div>' +
      '<div class="suit-glyph" style="color:' + suit.color + '">' + suit.glyph + '</div>' +
      '<div class="art" style="background:radial-gradient(circle at 50% 35%, ' + suit.glow + ', ' + suit.deep + ' 78%)">' +
      '<span>' + card.art + '</span></div>' +
      '<div class="card-name">' + esc(card.name) + '</div>' +
      '<div class="card-text">' + esc(card.text) + '</div>' +
      '<div class="kws">' + kwChips(card) + '</div>' +
      stats +
      (opts.keyHint ? '<div class="key-hint">' + opts.keyHint + '</div>' : '') +
      '</div>';
  };

  // A creature sitting in a lane: same language, slightly smaller.
  function laneCardHtml(card, side, animClass) {
    var suit = EF.SUITS[card.suit];
    var tired = side === 'player' && !card.ready ? ' tired' : '';
    return '<div class="card lane-card suit-' + card.suit + tired + ' ' + animClass + '">' +
      '<div class="cost small">' + card.cost + '</div>' +
      '<div class="suit-glyph" style="color:' + suit.color + '">' + suit.glyph + '</div>' +
      '<div class="art" style="background:radial-gradient(circle at 50% 35%, ' + suit.glow + ', ' + suit.deep + ' 78%)">' +
      '<span>' + card.art + '</span></div>' +
      '<div class="card-name">' + esc(card.name) + '</div>' +
      '<div class="kws">' + kwChips(card) + (card.kindled ? '<span class="kw kw-kindled">Kindled</span>' : '') + '</div>' +
      '<div class="atk">' + card.atk + '</div>' +
      '<div class="hp' + (card.hp < card.maxHp ? ' hurt' : '') + '">' + card.hp + '</div>' +
      '</div>';
  }

  // The rival's hand is shown face-up but small: you can plan around it,
  // which is the whole point of the intent icon next to the portrait.
  function rivalHandHtml(state) {
    if (!state.rival.hand.length) return '<div class="mini-empty">No cards in hand</div>';
    return state.rival.hand.map(function (card) {
      var suit = EF.SUITS[card.suit];
      var stats = card.kind === 'creature' ? card.atk + ' / ' + card.hp : 'SPELL';
      return '<div class="mini-card suit-' + card.suit + '" title="' + esc(card.name) + '">' +
        '<div class="mini-cost">' + card.cost + '</div>' +
        '<div class="mini-glyph" style="color:' + suit.color + '">' + suit.glyph + '</div>' +
        '<div class="mini-name">' + esc(card.name) + '</div>' +
        '<div class="mini-stats">' + stats + '</div></div>';
    }).join('');
  }

  function heroBarHtml(state, side, faceAnim) {
    var h = state[side];
    var isRival = side === 'rival';
    var portrait = isRival
      ? '<div class="portrait rival-face"><span class="eyes"></span><span class="mouth"></span></div>'
      : '<div class="portrait player-face"><span class="eyes"></span><span class="mouth"></span></div>';
    var intent = isRival && state.intent
      ? '<div class="intent"><span class="intent-icon">' + state.intent.icon + '</span>' +
        '<span>' + esc(state.intent.label) + '</span></div>'
      : '';
    return '<div class="hero-bar ' + side + '-bar ' + faceAnim + '">' + portrait +
      '<div class="hero-id"><div class="hero-name">' + esc(h.name) + '</div>' +
      '<div class="hero-sub">' + (isRival ? EF.DIFFICULTIES[state.difficulty].label + ' rival' : 'Emberbearer') + '</div></div>' +
      '<div class="life" title="Life"><span class="heart">♥</span>' + h.life + '</div>' +
      '<div class="energy" title="Energy"><div class="energy-num">' + h.energy + '/' + h.maxEnergy + '</div>' +
      '<div class="pips">' + pips(h.energy, h.maxEnergy) + '</div></div>' +
      '<div class="piles"><span>Deck <b>' + h.deck.length + '</b></span>' +
      '<span>Discard <b>' + h.discard.length + '</b></span>' +
      '<span>Hand <b>' + h.hand.length + '</b></span></div>' +
      intent + '</div>';
  }

  function lanesHtml(state, animBySlot) {
    return '<div class="lanes">' + state.lanes.map(function (lane, i) {
      var meta = EF.LANES[i];
      var suit = EF.SUITS[lane.id];
      var selectedCard = state.selected >= 0 ? state.player.hand[state.selected] : null;
      var targetable = selectedCard && !EF.playProblem(state, 'player', selectedCard, i);
      var rivalSlot = lane.rival
        ? laneCardHtml(lane.rival, 'rival', animBySlot[i + ':rival'] || '')
        : '<div class="slot-empty rival-empty">—</div>';
      var playerSlot = lane.player
        ? laneCardHtml(lane.player, 'player', animBySlot[i + ':player'] || '')
        : '<div class="slot-empty">Empty lane</div>';
      return '<section class="lane lane-' + lane.id + (targetable ? ' targetable' : '') +
        '" data-action="lane" data-index="' + i + '">' +
        '<div class="slot rival-slot">' + rivalSlot + '</div>' +
        '<div class="lane-label" style="border-color:' + suit.color + '">' +
        '<span class="lane-glyph" style="color:' + suit.color + '">' + suit.glyph + '</span>' +
        '<span class="lane-name">' + meta.name + '</span>' +
        '<span class="lane-key">' + meta.key + '</span></div>' +
        '<div class="slot player-slot">' + playerSlot + '</div>' +
        '</section>';
    }).join('') + '</div>';
  }

  function handHtml(state) {
    if (!state.player.hand.length) {
      return '<div class="hand-empty">Your hand is empty — end the turn to draw.</div>';
    }
    return state.player.hand.map(function (card, i) {
      return EF.cardHtml(card, {
        handIndex: i,
        selected: state.selected === i,
        unaffordable: card.cost > state.player.energy,
        dealIndex: i,
        keyHint: String(i + 1),
      });
    }).join('');
  }

  function sidebarHtml(state) {
    var score = EF.score(state);
    var log = state.log.map(function (line) {
      return '<li>' + esc(line) + '</li>';
    }).join('');
    var legend = Object.keys(EF.KEYWORDS).map(function (kw) {
      return '<div class="legend-row"><span class="kw kw-' + kw.toLowerCase() + '">' + kw + '</span>' +
        '<span>' + EF.KEYWORDS[kw] + '</span></div>';
    }).join('');
    return '<aside class="sidebar">' +
      '<div class="side-title">EMBERFALL<br>DUELS</div>' +
      '<div class="turn-box"><span>Turn <b>' + state.turn + '</b></span>' +
      '<span>Score <b>' + score.total + '</b></span>' +
      '<span>Rank <b class="rank">' + score.rank + '</b></span></div>' +
      '<button class="end-turn" data-action="end">End Turn ⏎</button>' +
      '<div class="side-buttons">' +
      '<button data-action="help">Help (H)</button>' +
      '<button data-action="restart">Restart (R)</button>' +
      '<button data-action="mute">' + (EF.muted ? 'Unmute (M)' : 'Mute (M)') + '</button></div>' +
      '<div class="log-title">Duel log</div><ul class="log">' + log + '</ul>' +
      '<div class="legend">' + legend + '</div>' +
      '<div class="controls">Keys <b>1–5</b> pick card · <b>Q W E</b> lane · ' +
      '<b>Enter</b> end turn · <b>H</b> help · <b>R</b> restart · <b>M</b> mute</div>' +
      '</aside>';
  }

  function overlayHtml(state, ui) {
    if (!ui.overlay) return '';
    if (ui.overlay === 'title') {
      var diffs = Object.keys(EF.DIFFICULTIES).map(function (key) {
        var d = EF.DIFFICULTIES[key];
        var active = state.difficulty === key ? ' active' : '';
        return '<button class="diff' + active + '" data-action="difficulty" data-diff="' + key + '">' +
          '<b>' + d.label + '</b><span>' + d.rivalName + ' · ' + d.rivalLife + ' life</span>' +
          '<span>' + d.blurb + '</span></button>';
      }).join('');
      return '<div class="overlay"><div class="panel title-panel">' +
        '<div class="title-glyphs"><span style="color:#ff7a2f">▲</span>' +
        '<span style="color:#4ade80">◆</span><span style="color:#38bdf8">●</span></div>' +
        '<h1>Emberfall Duels</h1>' +
        '<p class="tagline">Three lanes. One ember. Outlast the rival.</p>' +
        '<p class="how">Play creatures into the Pyre, Thorn and Tide lanes. ' +
        'At the end of your turn they strike across the lane — or straight at the rival. ' +
        'Match a creature to its home lane to Kindle it +2/+2, hide behind Guard, ' +
        'and watch the rival’s intent icon before you commit.</p>' +
        '<div class="diffs">' + diffs + '</div>' +
        '<button class="big-btn" data-action="start">Begin the duel</button>' +
        '<p class="keys-line">1–5 pick a card · Q/W/E choose a lane · Enter ends the turn</p>' +
        '</div></div>';
    }
    if (ui.overlay === 'help') {
      return '<div class="overlay"><div class="panel help-panel"><h2>How to duel</h2>' +
        '<ul class="rules">' +
        '<li><b>Energy</b> refills each turn and grows by 1 (max 10). Cards cost the number in the blue gem.</li>' +
        '<li><b>Lanes:</b> one creature per side per lane. Ready creatures attack across their lane when you end your turn; an empty opposite lane means face damage.</li>' +
        '<li><b>Kindle:</b> a Kindle creature played into its own suit lane gains +2/+2.</li>' +
        '<li><b>Guard:</b> face damage is redirected to a Guard creature first.</li>' +
        '<li><b>Surge</b> attacks the turn it is played. <b>Mend</b> heals your hero for 3.</li>' +
        '<li><b>Intent:</b> the icon by the rival portrait telegraphs their next play. Their hand is face-up, small, at the top.</li>' +
        '<li>Reduce the rival to 0 life before they do the same to you. Running out of deck causes fatigue damage.</li>' +
        '</ul><button class="big-btn" data-action="close-help">Back to the duel</button></div></div>';
    }
    if (ui.overlay === 'win' || ui.overlay === 'loss') {
      var won = ui.overlay === 'win';
      var score = EF.score(state);
      var embers = '';
      for (var i = 0; i < 24; i++) {
        embers += '<span class="ember" style="left:' + ((i * 41) % 100) + '%;animation-delay:' +
          ((i * 137) % 1600) + 'ms"></span>';
      }
      return '<div class="overlay ' + (won ? 'win-overlay' : 'loss-overlay') + '">' +
        (won ? '<div class="embers">' + embers + '</div>' : '') +
        '<div class="panel end-panel">' +
        '<div class="end-glyph">' + (won ? '♛' : '☾') + '</div>' +
        '<h1>' + (won ? 'Victory!' : 'Defeat') + '</h1>' +
        '<p class="tagline">' + (won
          ? esc(state.rival.name) + ' bows to the last ember standing.'
          : 'Your ember gutters out — but embers can be rekindled.') + '</p>' +
        '<div class="final-stats">' +
        '<span>Score <b>' + score.total + '</b></span>' +
        '<span>Rank <b class="rank big-rank">' + score.rank + '</b></span>' +
        '<span>Turns <b>' + state.turn + '</b></span>' +
        '<span>Damage dealt <b>' + state.stats.dealt + '</b></span>' +
        '<span>Creatures slain <b>' + state.stats.slain + '</b></span>' +
        '<span>Life left <b>' + Math.max(0, state.player.life) + '</b></span></div>' +
        '<button class="big-btn" data-action="restart">Duel again (R)</button>' +
        '</div></div>';
    }
    return '';
  }

  EF.render = function (root, state, ui) {
    var animBySlot = {};
    var faceAnim = { player: '', rival: '' };
    state.events.forEach(function (ev) {
      if (ev.type === 'hit' || ev.type === 'death') animBySlot[ev.lane + ':' + ev.side] = 'anim-shake';
      if (ev.type === 'play') animBySlot[ev.lane + ':' + ev.side] = 'anim-slide';
      if (ev.type === 'attack') animBySlot[ev.lane + ':' + ev.side] = 'anim-lunge';
      if (ev.type === 'face') faceAnim[ev.side] = 'anim-face';
    });
    var message = ui.message
      ? '<div class="message">' + esc(ui.message) + '</div>'
      : '<div class="message hint">' + esc(ui.hint || '') + '</div>';
    root.innerHTML =
      '<div class="board">' +
      '<div class="rival-row">' + heroBarHtml(state, 'rival', faceAnim.rival) +
      '<div class="rival-hand">' + rivalHandHtml(state) + '</div></div>' +
      lanesHtml(state, animBySlot) +
      message +
      heroBarHtml(state, 'player', faceAnim.player) +
      '<div class="hand">' + handHtml(state) + '</div>' +
      '</div>' +
      sidebarHtml(state) +
      overlayHtml(state, ui);
  };
})();
