/*
  TYPE III : son du trou noir, coupé par défaut, bouton sans texte (icône seule).
  Voulu : un bruit sourd, lent, qui fait peur, « l'espace ».
  Trois ambiances possibles (attribut data-mode du bouton) :
  - persee : sonification des ondes de pression autour du trou noir de l'amas de Persée
    (NASA/CXC/SAO/K. Arcand, SYSTEM Sounds : M. Russo, A. Santaguida), jouée deux fois plus lentement,
    donc une octave plus bas, et assourdie ;
  - grondement : grondement grave fabriqué dans le navigateur (notes graves qui dérivent, souffle filtré, houle lente) ;
  - mix : les deux ensemble.
*/
(() => {
  // Construit l'ambiance dans un contexte audio (temps réel ou hors ligne) ; renvoie de quoi la planifier.
  const ambiance = (ctx, sortie, mode, buf) => {
    const parts = [];
    if (mode !== 'persee') {
      const g = ctx.createGain(); g.gain.value = mode === 'mix' ? .32 : .5; g.connect(sortie);
      const houle = ctx.createGain(); houle.gain.value = .7; houle.connect(g);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .04; lg.gain.value = .3;
      lfo.connect(lg); lg.connect(houle.gain); lfo.start();
      for (const [f, type, v] of [[41.2, 'triangle', .5], [55, 'sine', .55], [82.4, 'sine', .22], [110.6, 'sine', .07]]) {
        const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = f; og.gain.value = v;
        const d = ctx.createOscillator(), dg = ctx.createGain(); d.frequency.value = .017 + f / 9000; dg.gain.value = 14;
        d.connect(dg); dg.connect(o.detune); d.start();
        o.connect(og); og.connect(houle); o.start();
      }
      const n = ctx.sampleRate * 6, b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0);
      let dernier = 0;
      for (let i = 0; i < n; i++) { dernier = (dernier + .02 * (Math.random() * 2 - 1)) / 1.02; x[i] = dernier * 3.2; }
      const souffle = ctx.createBufferSource(); souffle.buffer = b; souffle.loop = true;
      const filtre = ctx.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 170; filtre.Q.value = 1.4;
      const fl = ctx.createOscillator(), flg = ctx.createGain(); fl.frequency.value = .027; flg.gain.value = 90;
      fl.connect(flg); flg.connect(filtre.frequency); fl.start();
      const sg = ctx.createGain(); sg.gain.value = .8;
      souffle.connect(filtre); filtre.connect(sg); sg.connect(houle); souffle.start();
    }
    if (mode !== 'grondement' && buf) {
      const RATE = .5, DUREE = 30, FONDU = 6, reel = DUREE / RATE;
      const filtre = ctx.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 650; filtre.Q.value = .7;
      const g = ctx.createGain(); g.gain.value = mode === 'mix' ? 1.1 : 1.5; filtre.connect(g); g.connect(sortie);
      let prochain = ctx.currentTime + .05;
      parts.push(() => {
        while (prochain < ctx.currentTime + 3) {
          const s = ctx.createBufferSource(), sg = ctx.createGain(), t = prochain;
          s.buffer = buf; s.playbackRate.value = RATE; s.connect(sg); sg.connect(filtre);
          sg.gain.setValueAtTime(0, t); sg.gain.linearRampToValueAtTime(1, t + FONDU);
          sg.gain.setValueAtTime(1, t + reel - FONDU); sg.gain.linearRampToValueAtTime(0, t + reel);
          s.start(t, 0, DUREE); prochain = t + reel - FONDU;
        }
      });
    }
    return () => parts.forEach(p => p());
  };
  window.TYPEIII_AMBIANCE = ambiance;

  const b = document.getElementById('son');
  if (!b || !window.AudioContext) return;
  let ctx, buf, maitre, actif = false, minuteur, planifie, modeJoue;
  const demarre = () => {
    const mode = b.dataset.mode || 'mix';
    if (modeJoue !== mode) {
      if (maitre) maitre.disconnect();
      maitre = ctx.createGain(); maitre.gain.value = 0; maitre.connect(ctx.destination);
      planifie = ambiance(ctx, maitre, mode, buf); modeJoue = mode;
    }
    planifie(); clearInterval(minuteur); minuteur = setInterval(planifie, 1000);
    const t = ctx.currentTime;
    maitre.gain.cancelScheduledValues(t); maitre.gain.setValueAtTime(maitre.gain.value, t); maitre.gain.linearRampToValueAtTime(.85, t + 3);
  };
  b.addEventListener('click', async () => {
    actif = !actif;
    b.setAttribute('aria-pressed', actif);
    b.setAttribute('aria-label', actif ? 'Couper le son' : 'Écouter le trou noir');
    if (!ctx) {
      ctx = new AudioContext();
      buf = await fetch(b.dataset.src || 'assets/persee.mp3').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).catch(() => null);
    }
    if (actif) { await ctx.resume(); demarre(); }
    else {
      const t = ctx.currentTime;
      maitre.gain.cancelScheduledValues(t); maitre.gain.setValueAtTime(maitre.gain.value, t); maitre.gain.linearRampToValueAtTime(0, t + 1.5);
      clearInterval(minuteur);
      setTimeout(() => { if (!actif) ctx.suspend(); }, 1600);
    }
  });
  // Aperçu : changement d'ambiance pendant l'écoute.
  window.TYPEIII_SON_MODE = m => { b.dataset.mode = m; if (actif) demarre(); };
})();
