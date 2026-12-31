// Format page: a timer for the Tiger Debate Format. The diagram is the control.
(() => {
  const $ = id => document.getElementById(id);

  // ── Timer ──────────────────────────────────────────────────────────────────
  const buttons = Array.from(document.querySelectorAll('#order button'));
  const speeches = buttons.map(b => ({
    name: (b.querySelector('b').textContent + b.childNodes[1].textContent).trim().replace(/ (\w)/, m => m.toLowerCase()), side: b.dataset.side, ms: b.dataset.seconds * 1000,
  }));
  const PREP_MS = 60000;
  const clock = $('clock'), timeEl = $('clock-time'), nameEl = $('clock-name');
  const startBtn = $('clock-start'), nextBtn = $('clock-next'), statusEl = $('clock-status');
  const prepBtns = Array.from(document.querySelectorAll('[data-prep]'));

  let index = 0;
  let left = speeches[0].ms;           // time left in the current speech
  let prep = { aff: PREP_MS, neg: PREP_MS };
  let running = null;                  // null, 'speech', 'aff' or 'neg'
  let endsAt = 0, ticker = 0, warned = false, audio = null;

  const fmt = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const say = msg => { statusEl.textContent = msg; };
  const sideName = s => (s === 'aff' ? 'Affirmative' : 'Negative');

  function draw() {
    const sp = speeches[index];
    const inPrep = running === 'aff' || running === 'neg';
    clock.className = 'clock ' + (inPrep ? running : sp.side) + (!inPrep && left <= 0 ? ' over' : '');
    nameEl.textContent = inPrep ? sideName(running) + ' prep time' : sp.name;
    timeEl.textContent = fmt(inPrep ? prep[running] : left);
    startBtn.textContent = running ? 'Pause' : (left < sp.ms && left > 0 ? 'Resume' : 'Start');
    startBtn.disabled = !running && left <= 0;
    nextBtn.disabled = index === speeches.length - 1;
    buttons.forEach((b, i) => {
      if (i === index) b.parentNode.setAttribute('aria-current', 'step');
      else b.parentNode.removeAttribute('aria-current');
    });
    prepBtns.forEach(b => {
      const s = b.dataset.prep;
      b.textContent = `${sideName(s)} ${fmt(prep[s])}`;
      b.setAttribute('aria-pressed', String(running === s));
      b.disabled = prep[s] <= 0;
    });
  }

  function beep() {
    if (!$('sound').checked || !audio) return;
    [0, .28, .56].forEach(t => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 740; g.gain.value = .18;
      o.connect(g).connect(audio.destination);
      o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .16);
    });
  }

  function sync() {
    if (!running) return;
    const rest = Math.max(0, endsAt - Date.now());
    if (running === 'speech') left = rest; else prep[running] = rest;
  }

  function stop() { sync(); clearInterval(ticker); running = null; }

  function run(what) {
    stop();
    const rest = what === 'speech' ? left : prep[what];
    if (rest <= 0) return;
    // Browsers only allow sound after a click, so it is set up here.
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audio && AC) audio = new AC();
    audio?.resume?.();
    running = what; endsAt = Date.now() + rest; warned = rest <= 30000;
    ticker = setInterval(tick, 200);
    draw();
  }

  function tick() {
    sync();
    const rest = running === 'speech' ? left : prep[running];
    if (!warned && rest <= 30000) { warned = true; say('30 seconds left.'); }
    if (rest <= 0) {
      const was = running;
      clearInterval(ticker); running = null; beep();
      const next = speeches[index + 1];
      say(was !== 'speech' ? sideName(was) + ' prep is used up.'
        : next ? `Time. Next: ${next.name}.` : 'Time. That is the end of the round.');
    }
    draw();
  }

  function go(i) {
    stop();
    index = i; left = speeches[i].ms;
    say(`${speeches[i].name}, ${fmt(left)}. Press start when you are ready.`);
    draw();
  }

  startBtn.addEventListener('click', () => {
    if (running) { stop(); say('Paused.'); draw(); }
    else { run('speech'); say(speeches[index].name + ' is running.'); }
  });
  nextBtn.addEventListener('click', () => { if (index < speeches.length - 1) go(index + 1); });
  $('clock-reset').addEventListener('click', () => go(index));
  buttons.forEach((b, i) => b.addEventListener('click', () => { go(i); clock.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }));
  prepBtns.forEach(b => b.addEventListener('click', () => {
    const s = b.dataset.prep;
    if (running === s) { stop(); say(sideName(s) + ' prep paused.'); draw(); }
    else { run(s); say(sideName(s) + ' prep is running.'); }
  }));
  $('round-reset').addEventListener('click', () => { stop(); prep = { aff: PREP_MS, neg: PREP_MS }; go(0); });
  document.addEventListener('visibilitychange', () => { if (running) tick(); });
  draw();
})();
