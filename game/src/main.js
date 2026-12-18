// Emberfall Duels — boot, input, turn flow and screenshot states.
// URL parameters: ?seed=7 replays a shuffle, ?shot=cover|title|win|loss
// jumps straight to a rich mid-duel board for screenshots.
(function () {
  'use strict';
  var EF = window.EF;
  var params = new URLSearchParams(window.location.search);
  var seed = parseInt(params.get('seed') || '7', 10);
  if (!isFinite(seed)) seed = 7;
  var shot = params.get('shot');
  var difficulty = 'blaze';

  var root = document.getElementById('app');
  var state = null;
  var ui = { overlay: 'title', message: '', hint: '' };
  var busy = false;

  function hintFor() {
    if (!state || state.phase !== 'player') return '';
    if (state.selected >= 0) {
      var card = state.player.hand[state.selected];
      return card ? 'Choose a lane for ' + card.name + ' (Q / W / E), or press its number again to cancel.' : '';
    }
    return 'Pick a card (1–' + state.player.hand.length + '), then a lane (Q / W / E). Enter ends your turn.';
  }

  function draw() {
    ui.hint = hintFor();
    EF.render(root, state, ui);
  }

  function clearEventsSoon() {
    window.setTimeout(function () {
      state.events = [];
      draw();
    }, 950);
  }

  function playEventSounds(events) {
    var heard = {};
    events.forEach(function (ev) {
      if (heard[ev.type]) return;
      heard[ev.type] = true;
      if (ev.type === 'hit') EF.sound.hit();
      if (ev.type === 'face') EF.sound.face();
      if (ev.type === 'death') EF.sound.death();
      if (ev.type === 'kindle') EF.sound.kindle();
      if (ev.type === 'spell') EF.sound.spell();
      if (ev.type === 'play') EF.sound.play();
    });
  }

  function checkOverlay() {
    if (state.phase === 'over') {
      ui.overlay = state.winner === 'player' ? 'win' : 'loss';
      if (state.winner === 'player') EF.sound.win();
      else EF.sound.lose();
      return true;
    }
    return false;
  }

  // A hand-built mid-duel board: used behind the title screen and for
  // every ?shot= state, so screenshots show the real game at its best.
  function showcaseState() {
    var s = EF.newDuel(seed, difficulty);
    s.phase = 'player';
    s.turn = 6;
    s.player.life = 17;
    s.rival.life = difficulty === 'inferno' ? 19 : 14;
    s.player.energy = 5;
    s.player.maxEnergy = 6;
    s.rival.energy = 2;
    s.rival.maxEnergy = 6;
    s.player.hand = ['flame-lash', 'ember-saint', 'second-wind', 'thorn-queen', 'mist-fox']
      .map(function (id) { return EF.instantiate(id); });
    s.rival.hand = ['magma-titan', 'riptide', 'venom-vine', 'regrowth']
      .map(function (id) { return EF.instantiate(id); });
    s.player.deck = s.player.deck.slice(0, 14);
    s.rival.deck = s.rival.deck.slice(0, 15);
    s.player.discard = [EF.instantiate('cinder-imp'), EF.instantiate('root-armour')];
    s.rival.discard = [EF.instantiate('thorn-sprite')];

    var knight = EF.instantiate('pyre-knight');
    knight.atk += 2;
    knight.hp += 2;
    knight.maxHp += 2;
    knight.kindled = true;
    knight.ready = true;
    s.lanes[0].player = knight;
    var hound = EF.instantiate('ember-hound');
    hound.hp = 2;
    s.lanes[0].rival = hound;

    var boar = EF.instantiate('briar-boar');
    boar.atk += 2;
    boar.hp += 2;
    boar.maxHp += 2;
    boar.kindled = true;
    boar.ready = true;
    s.lanes[1].player = boar;
    var elder = EF.instantiate('grove-elder');
    elder.hp = 5;
    s.lanes[1].rival = elder;

    var caller = EF.instantiate('tide-caller');
    caller.atk += 2;
    caller.hp += 2;
    caller.maxHp += 2;
    caller.kindled = true;
    caller.ready = false;
    s.lanes[2].player = caller;
    var serpent = EF.instantiate('storm-serpent');
    serpent.hp = 4;
    s.lanes[2].rival = serpent;

    s.selected = 0; // Flame Lash: every lane glows as a legal target
    s.stats = { dealt: 10, taken: 7, played: 8, slain: 3, healed: 3 };
    s.log = [
      'Pyre Knight kindles in its home lane: +2/+2!',
      'Storm Serpent strikes You, the Emberbearer for 7!',
      'Briar Boar hits Grove Elder for 5.',
      'Sister Vex plays Grove Elder.',
      'Ember Hound crumbles to ash.',
    ];
    s.intent = { icon: '♜', label: 'Plans a Guard: Magma Titan' };
    return s;
  }

  function startDuel() {
    state = EF.newDuel(seed, difficulty);
    state.phase = 'player';
    state.player.maxEnergy = 1;
    state.player.energy = 1;
    EF.log(state, 'The duel begins. ' + state.rival.name + ' watches the lanes.');
    EF.planIntent(state);
    ui.overlay = null;
    ui.message = '';
    EF.sound.deal();
    draw();
  }

  function selectCard(index) {
    if (state.phase !== 'player' || busy) return;
    if (index < 0 || index >= state.player.hand.length) return;
    state.selected = state.selected === index ? -1 : index;
    ui.message = '';
    EF.sound.select();
    draw();
  }

  function playIntoLane(laneIndex) {
    if (state.phase !== 'player' || busy) return;
    if (state.selected < 0) {
      ui.message = 'Pick a card first (keys 1–5).';
      draw();
      return;
    }
    state.events = [];
    var problem = EF.playCard(state, 'player', state.selected, laneIndex);
    if (problem) {
      ui.message = problem;
      EF.sound.error();
      draw();
      return;
    }
    state.selected = -1;
    ui.message = '';
    playEventSounds(state.events);
    if (checkOverlay()) { draw(); return; }
    draw();
    clearEventsSoon();
  }

  function endTurn() {
    if (state.phase !== 'player' || busy) return;
    busy = true;
    state.selected = -1;
    state.events = [];
    EF.combat(state, 'player');
    playEventSounds(state.events);
    if (checkOverlay()) { busy = false; draw(); return; }
    state.phase = 'rival';
    ui.message = state.rival.name + ' takes their turn…';
    draw();
    window.setTimeout(function () {
      state.events = [];
      EF.startTurn(state, 'rival');
      EF.rivalTurn(state);
      playEventSounds(state.events);
      if (checkOverlay()) { busy = false; ui.message = ''; draw(); return; }
      state.turn += 1;
      state.phase = 'player';
      EF.startTurn(state, 'player');
      EF.planIntent(state);
      ui.message = '';
      busy = false;
      EF.sound.deal();
      draw();
      clearEventsSoon();
    }, 850);
  }

  function restart() {
    seed = (seed * 31 + 17) % 100000;
    busy = false;
    startDuel();
  }

  function setDifficulty(key) {
    difficulty = key;
    var keepOverlay = ui.overlay;
    state = showcaseState();
    ui.overlay = keepOverlay;
    EF.sound.select();
    draw();
  }

  root.addEventListener('click', function (event) {
    var el = event.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    if (action === 'select') selectCard(parseInt(el.getAttribute('data-index'), 10));
    else if (action === 'lane') playIntoLane(parseInt(el.getAttribute('data-index'), 10));
    else if (action === 'end') endTurn();
    else if (action === 'start') startDuel();
    else if (action === 'restart') restart();
    else if (action === 'difficulty') setDifficulty(el.getAttribute('data-diff'));
    else if (action === 'help') { ui.overlay = 'help'; draw(); }
    else if (action === 'close-help') { ui.overlay = state.phase === 'title' ? 'title' : null; draw(); }
    else if (action === 'mute') { EF.muted = !EF.muted; draw(); }
  });

  document.addEventListener('keydown', function (event) {
    var key = event.key.toLowerCase();
    if (key === 'm') { EF.muted = !EF.muted; draw(); return; }
    if (key === 'h') {
      ui.overlay = ui.overlay === 'help' ? null : 'help';
      draw();
      return;
    }
    if (key === 'r' && ui.overlay !== 'title') { restart(); return; }
    if (ui.overlay === 'title' && (key === 'enter' || key === ' ')) { startDuel(); return; }
    if (ui.overlay) return;
    if (key >= '1' && key <= '8') selectCard(parseInt(key, 10) - 1);
    else if (key === 'q') playIntoLane(0);
    else if (key === 'w') playIntoLane(1);
    else if (key === 'e') playIntoLane(2);
    else if (key === 'enter') endTurn();
    else if (key === 'escape') { state.selected = -1; draw(); }
  });

  // Boot: screenshot states first, otherwise title over the showcase board.
  state = showcaseState();
  if (shot === 'cover') {
    ui.overlay = null;
  } else if (shot === 'title') {
    ui.overlay = 'title';
  } else if (shot === 'win') {
    state.rival.life = 0;
    state.winner = 'player';
    state.phase = 'over';
    state.selected = -1;
    ui.overlay = 'win';
  } else if (shot === 'loss') {
    state.player.life = 0;
    state.winner = 'rival';
    state.phase = 'over';
    state.selected = -1;
    ui.overlay = 'loss';
  } else {
    ui.overlay = 'title';
  }
  draw();
})();
