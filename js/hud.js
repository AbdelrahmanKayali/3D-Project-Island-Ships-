// Tiny helpers that update the HTML overlay (HUD).
const $ = id => document.getElementById(id);

export function setObjective(html) { $('objective').innerHTML = html; }

export function setPrompt(html) {
  const p = $('prompt');
  p.innerHTML = html;
  p.style.display = html ? 'block' : 'none';
}

export function setHealth(v) {
  const f = $('hpfill');
  f.style.width = Math.max(0, v) + '%';
  f.style.background = v > 50 ? '#3fcf5a' : v > 25 ? '#e0b030' : '#d33';
}

export function setStats(sunk, total, coins, coinTotal) {
  $('stats').innerHTML = `Ships sunk: <b>${sunk}/${total}</b> &nbsp; Coins: <b>${coins}/${coinTotal}</b>`;
}

export function setMode(text) { $('mode').textContent = text; }

export function flash() {
  const f = $('hitflash');
  f.classList.add('on');
  setTimeout(() => f.classList.remove('on'), 200);
}

export function showOverlay(title, bodyHtml, buttonText) {
  $('ovTitle').innerHTML = title;
  $('ovBody').innerHTML = bodyHtml;
  $('ovBtn').textContent = buttonText;
  $('overlay').classList.remove('hidden');
}
export function hideOverlay() { $('overlay').classList.add('hidden'); }

export function setClock(text) { $('clock').textContent = text; }

// Big message in the middle of the screen (HIT!, SHIP SUNK!)
let msgTimer = null;
export function showMsg(text, color = '#ffd27a') {
  const m = $('msg');
  m.textContent = text; m.style.color = color; m.classList.add('on');
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => m.classList.remove('on'), 900);
}
