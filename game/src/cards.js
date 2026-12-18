// Emberfall Duels — card pool, suits, lanes and deck building.
// Everything here is original: three ember suits, three lanes, one rival.
(function () {
  'use strict';
  var EF = (window.EF = window.EF || {});

  // The three suits. Colour is never the only signal: each suit also has
  // its own shape glyph, so cards stay readable in a small thumbnail.
  EF.SUITS = {
    pyre: { name: 'Pyre', glyph: '▲', color: '#ff7a2f', deep: '#7a2405', glow: '#ffb37a' },
    thorn: { name: 'Thorn', glyph: '◆', color: '#4ade80', deep: '#14532d', glow: '#bbf7d0' },
    tide: { name: 'Tide', glyph: '●', color: '#38bdf8', deep: '#0c3a5c', glow: '#bae6fd' },
  };

  // Lanes carry a suit affinity: a creature played into its own suit's
  // lane Kindles (+2/+2). Lane order is also the Q / W / E key order.
  EF.LANES = [
    { id: 'pyre', name: 'Pyre Lane', key: 'Q', motto: 'Where embers learn to bite' },
    { id: 'thorn', name: 'Thorn Lane', key: 'W', motto: 'Roots remember every wound' },
    { id: 'tide', name: 'Tide Lane', key: 'E', motto: 'The deep keeps its promises' },
  ];

  EF.KEYWORDS = {
    Guard: 'Face damage is redirected to this creature first.',
    Kindle: '+2/+2 when played into its own suit lane.',
    Surge: 'Attacks the turn it is played.',
    Mend: 'Heal your hero for 3 when played.',
  };

  // kind: 'creature' fights in a lane; 'spell' resolves and is discarded.
  // spell: damage | buff | heal | wave | draw — see duel.js for resolution.
  EF.POOL = [
    { id: 'cinder-imp', name: 'Cinder Imp', suit: 'pyre', kind: 'creature', cost: 1, atk: 2, hp: 1, kw: ['Surge'], art: '▲', text: 'Surge. A spark with opinions.' },
    { id: 'ash-warden', name: 'Ash Warden', suit: 'pyre', kind: 'creature', cost: 2, atk: 1, hp: 5, kw: ['Guard'], art: '♜', text: 'Guard. Stands where the fire was.' },
    { id: 'ember-hound', name: 'Ember Hound', suit: 'pyre', kind: 'creature', cost: 3, atk: 4, hp: 3, kw: ['Kindle'], art: '♞', text: 'Kindle. Fetches burning sticks.' },
    { id: 'pyre-knight', name: 'Pyre Knight', suit: 'pyre', kind: 'creature', cost: 4, atk: 4, hp: 5, kw: ['Kindle'], art: '♟', text: 'Kindle. Armour still warm.' },
    { id: 'magma-titan', name: 'Magma Titan', suit: 'pyre', kind: 'creature', cost: 7, atk: 8, hp: 8, kw: ['Guard'], art: '♜', text: 'Guard. The mountain, annoyed.' },
    { id: 'flame-lash', name: 'Flame Lash', suit: 'pyre', kind: 'spell', cost: 2, spell: 'damage', amount: 3, kw: [], art: '✦', text: 'Deal 3 damage to a lane.' },
    { id: 'wildfire', name: 'Wildfire', suit: 'pyre', kind: 'spell', cost: 5, spell: 'wave', amount: 2, kw: [], art: '✸', text: 'Deal 2 damage to every rival creature.' },
    { id: 'thorn-sprite', name: 'Thorn Sprite', suit: 'thorn', kind: 'creature', cost: 1, atk: 1, hp: 2, kw: ['Mend'], art: '◆', text: 'Mend. Pricks, then apologises.' },
    { id: 'briar-boar', name: 'Briar Boar', suit: 'thorn', kind: 'creature', cost: 3, atk: 3, hp: 4, kw: ['Kindle'], art: '♞', text: 'Kindle. Half pig, half hedge.' },
    { id: 'grove-elder', name: 'Grove Elder', suit: 'thorn', kind: 'creature', cost: 5, atk: 4, hp: 7, kw: ['Guard', 'Mend'], art: '♜', text: 'Guard. Mend. Older than the ash.' },
    { id: 'venom-vine', name: 'Venom Vine', suit: 'thorn', kind: 'creature', cost: 2, atk: 3, hp: 2, kw: ['Surge'], art: '♟', text: 'Surge. It was already behind you.' },
    { id: 'root-armour', name: 'Root Armour', suit: 'thorn', kind: 'spell', cost: 2, spell: 'buff', amount: 2, kw: [], art: '✦', text: 'Give your lane creature +2/+2.' },
    { id: 'regrowth', name: 'Regrowth', suit: 'thorn', kind: 'spell', cost: 3, spell: 'heal', amount: 6, kw: [], art: '♥', text: 'Heal your hero for 6. Draw a card.' },
    { id: 'tide-caller', name: 'Tide Caller', suit: 'tide', kind: 'creature', cost: 2, atk: 2, hp: 3, kw: ['Kindle'], art: '●', text: 'Kindle. Sings the water uphill.' },
    { id: 'reef-golem', name: 'Reef Golem', suit: 'tide', kind: 'creature', cost: 4, atk: 3, hp: 7, kw: ['Guard'], art: '♜', text: 'Guard. Coral with a grudge.' },
    { id: 'storm-serpent', name: 'Storm Serpent', suit: 'tide', kind: 'creature', cost: 6, atk: 7, hp: 6, kw: ['Surge'], art: '♞', text: 'Surge. Lightning, but wet.' },
    { id: 'mist-fox', name: 'Mist Fox', suit: 'tide', kind: 'creature', cost: 3, atk: 3, hp: 3, kw: ['Mend'], art: '♟', text: 'Mend. Nine tails, all damp.' },
    { id: 'riptide', name: 'Riptide', suit: 'tide', kind: 'spell', cost: 3, spell: 'damage', amount: 4, kw: [], art: '✦', text: 'Deal 4 damage to a lane.' },
    { id: 'second-wind', name: 'Second Wind', suit: 'tide', kind: 'spell', cost: 1, spell: 'draw', amount: 2, kw: [], art: '✸', text: 'Draw 2 cards.' },
    { id: 'ember-saint', name: 'Ember Saint', suit: 'pyre', kind: 'creature', cost: 5, atk: 5, hp: 5, kw: ['Mend', 'Kindle'], art: '♛', text: 'Mend. Kindle. Canonised mid-fire.' },
    { id: 'thorn-queen', name: 'Thorn Queen', suit: 'thorn', kind: 'creature', cost: 6, atk: 6, hp: 7, kw: ['Kindle'], art: '♛', text: 'Kindle. The hedge bows first.' },
    { id: 'abyss-herald', name: 'Abyss Herald', suit: 'tide', kind: 'creature', cost: 5, atk: 6, hp: 4, kw: ['Surge'], art: '♛', text: 'Surge. Announces the flood personally.' },
  ];

  EF.byId = function (id) {
    for (var i = 0; i < EF.POOL.length; i++) {
      if (EF.POOL[i].id === id) return EF.POOL[i];
    }
    return null;
  };

  // Deterministic RNG so ?seed= replays the same shuffle every time.
  EF.makeRng = function (seed) {
    var state = (seed >>> 0) || 1;
    return function () {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  var uidCounter = 0;
  EF.instantiate = function (defId) {
    var def = EF.byId(defId);
    uidCounter += 1;
    return {
      uid: 'u' + uidCounter,
      defId: def.id,
      name: def.name,
      suit: def.suit,
      kind: def.kind,
      cost: def.cost,
      atk: def.atk || 0,
      hp: def.hp || 0,
      maxHp: def.hp || 0,
      kw: def.kw.slice(),
      art: def.art,
      text: def.text,
      spell: def.spell || null,
      amount: def.amount || 0,
      ready: false,
      kindled: false,
      justPlayed: false,
    };
  };

  // A 26-card deck: the whole pool plus a second copy of the cheap core,
  // so early turns always have a play and late turns still find finishers.
  EF.buildDeck = function (rng) {
    var ids = EF.POOL.map(function (c) { return c.id; });
    ids = ids.concat(['cinder-imp', 'thorn-sprite', 'tide-caller', 'second-wind']);
    var deck = ids.map(function (id) { return EF.instantiate(id); });
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    return deck;
  };
})();
