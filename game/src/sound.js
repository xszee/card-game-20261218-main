// Emberfall Duels — tiny WebAudio synth. No audio files, no network.
// Every cue is a few oscillators; M toggles mute.
(function () {
  'use strict';
  var EF = (window.EF = window.EF || {});
  var ctx = null;
  EF.muted = false;

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, gain) {
    var ac = ensureCtx();
    if (!ac || EF.muted) return;
    var osc = ac.createOscillator();
    var amp = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime + start);
    amp.gain.setValueAtTime(gain || 0.08, ac.currentTime + start);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + dur + 0.02);
  }

  function noise(start, dur, gain) {
    var ac = ensureCtx();
    if (!ac || EF.muted) return;
    var len = Math.floor(ac.sampleRate * dur);
    var buffer = ac.createBuffer(1, len, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource();
    src.buffer = buffer;
    var amp = ac.createGain();
    amp.gain.value = gain || 0.05;
    var filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ac.destination);
    src.start(ac.currentTime + start);
  }

  EF.sound = {
    select: function () { tone(660, 0, 0.08, 'triangle', 0.05); },
    deal: function () { noise(0, 0.12, 0.04); tone(440, 0.02, 0.08, 'triangle', 0.04); },
    play: function () { tone(392, 0, 0.12, 'triangle', 0.07); tone(587, 0.07, 0.14, 'triangle', 0.07); },
    kindle: function () { tone(523, 0, 0.1, 'sine', 0.07); tone(784, 0.08, 0.16, 'sine', 0.07); noise(0, 0.2, 0.03); },
    spell: function () { tone(880, 0, 0.18, 'sawtooth', 0.03); tone(1174, 0.1, 0.2, 'sine', 0.05); },
    hit: function () { noise(0, 0.16, 0.09); tone(140, 0, 0.16, 'square', 0.05); },
    face: function () { noise(0, 0.25, 0.11); tone(98, 0, 0.3, 'square', 0.07); },
    death: function () { tone(330, 0, 0.2, 'triangle', 0.06); tone(196, 0.12, 0.3, 'triangle', 0.06); },
    heal: function () { tone(659, 0, 0.14, 'sine', 0.06); tone(988, 0.1, 0.22, 'sine', 0.06); },
    error: function () { tone(185, 0, 0.14, 'square', 0.04); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (f, i) { tone(f, i * 0.14, 0.32, 'triangle', 0.08); });
    },
    lose: function () {
      [392, 330, 262, 196].forEach(function (f, i) { tone(f, i * 0.16, 0.36, 'triangle', 0.07); });
    },
  };
})();
