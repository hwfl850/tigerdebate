// Pick a side, then read the case for the other one.
(() => {
  const TOPICS = [
    null, // the topic already written in the page
    { topic: 'The death penalty should be abolished.',
      aff: ['It should be abolished.', 'Courts make mistakes, and an execution can never be undone.', 'One wrong verdict means the state killed an innocent person.'],
      neg: ['It should stay for the worst crimes.', 'Punishment should match the crime, and some crimes are beyond a prison term.', 'Without it, the worst killers get the same sentence as lesser ones.'] },
  ];
  const duel = document.getElementById('duel');
  if (!duel) return;
  const title = document.getElementById('duel-topic'), next = document.getElementById('duel-next');
  const picks = [...duel.querySelectorAll('.pick')];
  const half = s => duel.querySelector('.half.' + s);
  const lines = s => [...half(s).querySelectorAll('dd')];
  const other = s => (s === 'aff' ? 'neg' : 'aff');
  const words = { aff: 'Agree', neg: 'Disagree' };
  TOPICS[0] = { topic: title.textContent, aff: lines('aff').map(d => d.textContent), neg: lines('neg').map(d => d.textContent) };
  let i = 0;

  function reset() {
    delete duel.dataset.pick;
    picks.forEach(b => { b.textContent = words[b.dataset.side]; });
  }
  function choose(side) {
    duel.dataset.pick = side;
    duel.querySelector(`.pick[data-side=${side}]`).textContent = 'Now argue this side';
    half(other(side)).querySelector('.case').focus({ preventScroll: true });
  }
  picks.forEach(b => {
    b.hidden = false;
    // The small panel left after a choice flips the argument round.
    b.addEventListener('click', () => { const s = b.dataset.side; const flip = duel.dataset.pick === s; reset(); choose(flip ? other(s) : s); });
  });
  next.hidden = false;
  next.addEventListener('click', () => {
    i = (i + 1) % TOPICS.length;
    const t = TOPICS[i];
    title.textContent = t.topic;
    for (const s of ['aff', 'neg']) lines(s).forEach((d, k) => { d.textContent = t[s][k]; });
    reset();
  });
})();
