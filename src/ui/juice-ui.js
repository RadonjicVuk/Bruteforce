// BRUTEFORCE juice-ui: male pomoćne funkcije za animacije iz juice-ui.css.
// splitLetters(el): tekst razbije na <span class="ch"> sa --i (za .wave, .drop, .rainbow).
// countUp(el, to, ms): brojka se odbrojava od 0 u koracima, na kraju dobije klasu .done.
// addShine(el, delay): ubaci odsjaj (.shine > .gl).
// replay(el): ponovo pusti ulaznu animaciju (skine i vrati klase).

export function splitLetters(el) {
  const text = el.dataset.t || el.textContent;
  el.dataset.t = text;
  el.setAttribute('aria-label', text);
  el.innerHTML = [...text].map((c, i) => '<span class="ch" aria-hidden="true" style="--i:' + i + '">' + (c === ' ' ? ' ' : c) + '</span>').join('');
  return el;
}

export function countUp(el, to, ms = 700, fmt = String) {
  const steps = 12, t0 = performance.now();
  el.classList.remove('done');
  const tick = now => {
    const f = Math.min(1, (now - t0) / ms), k = Math.floor(f * steps) / steps; // koraci, ne glatko
    el.textContent = fmt(Math.round(to * k));
    if (f < 1) requestAnimationFrame(tick); else el.classList.add('done');
  };
  requestAnimationFrame(tick);
}

export function addShine(el, delay = 0) {
  el.classList.add('shine');
  if (!el.querySelector(':scope > .gl')) { const g = document.createElement('span'); g.className = 'gl'; el.appendChild(g); }
  el.style.setProperty('--gd', delay + 's');
}

export function replay(el) {
  el.querySelectorAll('.tv-on, .deal, .drop, .shake, .stats.pop').forEach(n => {
    const c = n.className; n.className = ''; void n.offsetWidth; n.className = c;
  });
}
