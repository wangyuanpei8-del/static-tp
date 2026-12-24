// A paper Christmas scene around a few words: snow, a tree on a paper boat, a present to unwrap.
// The words travel inside the normal encrypted message; nothing here holds them.
// Only transform and opacity move, and it all stops when the scene is closed.

const CSS = `
#gift { position: absolute; inset: 0; z-index: 6; overflow: hidden; background: #14201c; color: #f1ead9; touch-action: manipulation; user-select: none; -webkit-user-select: none; animation: gift-in .6s ease; }
body.veiled #gift { visibility: hidden; }
#gift svg { display: block; width: 100%; height: 100%; overflow: visible; }
#gift > * { position: absolute; }
#gift .grain { inset: 0; background: var(--grain); pointer-events: none; }
#gift .star { width: 3px; height: 3px; border-radius: 50%; background: #f1ead9; animation: gift-twinkle 3s ease-in-out infinite alternate; }
#gift .moon { width: 5.2rem; height: 5.2rem; right: 13%; top: 9%; border-radius: 50%; background: #f3ead2; box-shadow: 0 0 0 .55rem rgb(243 234 210 / .07), 0 0 0 1.3rem rgb(243 234 210 / .045); transition: opacity 1s; }
#gift .wave { left: -20%; width: 140%; height: 40%; animation: gift-sway 7s ease-in-out infinite alternate; }
#gift .w1 { bottom: 5%; } #gift .w2 { bottom: -3%; animation-duration: 9s; animation-direction: alternate-reverse; } #gift .w3 { bottom: -15%; animation-duration: 6s; }
#gift .boat { left: 50%; bottom: 27%; width: min(17rem, 68%); aspect-ratio: 260 / 300; margin-left: calc(min(17rem, 68%) / -2); transition: transform 1.3s cubic-bezier(.3, .8, .3, 1); transform-origin: 50% 100%; }
#gift .boat > div { width: 100%; height: 100%; transform-origin: 50% 92%; animation: gift-bob 5s ease-in-out infinite alternate; }
#gift .light { animation: gift-twinkle 1.6s ease-in-out infinite alternate; }
#gift .flake { top: -3%; border-radius: 50%; background: #fbf6ea; animation: gift-snow linear infinite; pointer-events: none; }
#gift .box { left: 50%; bottom: 8%; width: 8.4rem; height: 8.4rem; margin-left: -4.2rem; padding: 0; border: 0; background: none; transition: opacity .5s .5s, transform 1s; }
#gift .box:active { transform: none; }
#gift .box > div { width: 100%; height: 100%; transform-origin: 50% 90%; animation: gift-nudge 3.4s ease-in-out infinite; }
#gift .lid { transform-box: fill-box; transform-origin: 85% 100%; transition: transform .7s cubic-bezier(.3, 1.3, .5, 1), opacity .5s .25s; }
#gift .hint { left: 0; right: 0; bottom: calc(3.2% + env(safe-area-inset-bottom)); margin: 0; text-align: center; font-size: .85rem; letter-spacing: .12em; color: #e3d9c2; transition: opacity .4s; }
#gift .bit { left: 50%; bottom: 17%; width: .55rem; height: .8rem; border-radius: 1px; opacity: 0; pointer-events: none; }
#gift .letter { left: 50%; top: max(9%, calc(env(safe-area-inset-top) + 3.4rem)); width: min(21rem, 84%); max-height: 50%; transform: translate(-50%, 46%) scale(.35); opacity: 0; pointer-events: none; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: .7rem; padding: 1.35rem 1.35rem 1.1rem; border-radius: .5rem; background: var(--gift-paper, #f6f0e2); color: #2f3a33; box-shadow: 0 1.2rem 2.6rem rgb(0 0 0 / .4); transition: transform 1.1s cubic-bezier(.2, .9, .25, 1) .45s, opacity .5s .45s; }
#gift .letter h2 { margin: 0; font: italic 600 1.55rem/1.2 Georgia, "Times New Roman", serif; color: #355f52; text-align: center; }
#gift .letter h2::after { content: ""; display: block; width: 3.2rem; height: 2px; margin: .55rem auto 0; background: #b5483b; opacity: .75; }
#gift .words { margin: 0; overflow-y: auto; overscroll-behavior: contain; font-size: 1.05rem; line-height: 1.85; white-space: pre-wrap; overflow-wrap: anywhere; touch-action: pan-y; }
#gift .words span { transition: opacity .6s; }
#gift .words .wait { opacity: 0; }
#gift .from { margin: 0; text-align: right; font-size: .82rem; color: #6b6255; }
#gift .shut { top: calc(env(safe-area-inset-top) + .6rem); right: .7rem; width: 2.5rem; min-height: 2.5rem; padding: 0; border-radius: 50%; background: rgb(241 234 217 / .12); color: #f1ead9; font-weight: 400; z-index: 2; }
#gift .sends { left: 0; right: 0; bottom: calc(1.1rem + env(safe-area-inset-bottom)); display: flex; justify-content: center; gap: .8rem; opacity: 0; pointer-events: none; transition: opacity .5s 1.2s; }
#gift .sends button { min-width: 7rem; border-radius: 999px; }
#gift .sends .no { background: rgb(241 234 217 / .16); color: #f1ead9; }
#gift .sends .yes { background: #f3ead2; color: #24382f; }
#gift .tag { top: calc(env(safe-area-inset-top) + 1.1rem); left: 1.1rem; margin: 0; font-size: .78rem; color: #cfc6b0; }
#gift.open .lid { transform: translate(26px, -74px) rotate(38deg); opacity: 0; }
#gift.open .box { opacity: 0; transform: translateY(2rem) scale(.9); pointer-events: none; }
#gift.open .box > div { animation: none; }
#gift.open .hint { opacity: 0; }
#gift.open .moon { opacity: .25; }
#gift.open .boat { transform: translateY(3%) scale(.74); }
#gift.open .letter { transform: translate(-50%, 0); opacity: 1; pointer-events: auto; }
#gift.open .bit { animation: gift-burst 1.5s cubic-bezier(.15, .7, .4, 1) both; }
#gift.open .sends { opacity: 1; pointer-events: auto; }
@keyframes gift-in { from { opacity: 0; } }
@keyframes gift-twinkle { from { opacity: .3; } to { opacity: 1; } }
@keyframes gift-sway { from { transform: translate3d(-10px, 0, 0); } to { transform: translate3d(14px, 5px, 0); } }
@keyframes gift-bob { from { transform: rotate(-2.2deg); } to { transform: translate3d(0, 6px, 0) rotate(2.2deg); } }
@keyframes gift-nudge { 0%, 78%, 100% { transform: none; } 82%, 90% { transform: rotate(-3.5deg); } 86%, 94% { transform: rotate(3.5deg); } }
@keyframes gift-snow { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(var(--dx), var(--fall), 0); } }
@keyframes gift-burst { 0% { opacity: 1; transform: none; } 70% { opacity: 1; } 100% { opacity: 0; transform: translate3d(var(--bx), var(--by), 0) rotate(var(--br)); } }
.bubble.gift { display: flex; align-items: center; gap: .7rem; padding: .7rem 1rem .7rem .75rem; cursor: pointer; }
.bubble.gift svg { flex: none; width: 2.9rem; height: 2.9rem; }
.bubble.gift b { display: block; font-weight: 600; }
.bubble.gift small { opacity: .75; font-size: .78rem; }
`;

const wave = (fill, edge) => {
  let d = 'M0 40';
  for (let x = 0; x < 640; x += 80) d += ' q 20 -22 40 0 t 40 0';
  return `<svg viewBox="0 0 560 300" preserveAspectRatio="xMidYMin slice"><path d="${d} V600 H0 Z" fill="${fill}"/><path d="${d}" fill="none" stroke="${edge}" stroke-width="2"/></svg>`;
};

const LIGHTS = [[104, 92, '#e9b44c'], [146, 104, '#d8674f'], [92, 138, '#f3ead2'], [128, 148, '#e9b44c'], [164, 142, '#8fc1a9'], [78, 190, '#d8674f'], [116, 202, '#8fc1a9'], [152, 198, '#f3ead2'], [184, 186, '#e9b44c']];
const tree = `<svg viewBox="0 0 260 300" aria-hidden="true">
  <rect x="121" y="212" width="18" height="34" fill="#7a5a3e"/>
  <path d="M130 120 L210 218 Q130 236 50 218 Z" fill="#46603f"/><path d="M130 120 L210 218 Q170 228 130 229 Z" fill="#3d5537"/>
  <path d="M130 78 L190 164 Q130 180 70 164 Z" fill="#566d4c"/><path d="M130 78 L190 164 Q160 172 130 173 Z" fill="#4b6142"/>
  <path d="M130 40 L172 112 Q130 126 88 112 Z" fill="#6a835e"/><path d="M130 40 L172 112 Q150 119 130 120 Z" fill="#5d7552"/>
  <path d="M96 104 Q130 122 160 96 M80 156 Q132 180 176 146 M62 210 Q132 232 196 200" fill="none" stroke="#f3ead2" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>
  ${LIGHTS.map(([x, y, c], i) => `<circle class="light" style="animation-delay:-${(i * .37).toFixed(2)}s" cx="${x}" cy="${y}" r="5" fill="${c}"/>`).join('')}
  <path d="M130 14 l6.5 14.5 15.5 1.6 -11.6 10.4 3.3 15.4 -13.7 -7.9 -13.7 7.9 3.3 -15.4 -11.6 -10.4 15.5 -1.6 Z" fill="#e9b44c"/>
  <path d="M34 240 L226 240 L190 292 Q130 298 70 292 Z" fill="#f3ead2"/><path d="M130 240 L226 240 L190 292 Q160 296 130 296 Z" fill="#dfd3b6"/><path d="M34 240 L226 240" stroke="#fffaf0" stroke-width="2"/>
</svg>`;

const present = `<svg viewBox="0 0 120 120" aria-hidden="true">
  <path d="M18 54 H102 V108 Q102 112 98 112 H22 Q18 112 18 108 Z" fill="#b5483b"/><path d="M60 54 H102 V108 Q102 112 98 112 H60 Z" fill="#a03f33"/>
  <rect x="52" y="54" width="16" height="58" fill="#f3ead2"/>
  <g class="lid"><rect x="12" y="38" width="96" height="19" rx="3" fill="#c75a4b"/><rect x="52" y="38" width="16" height="19" fill="#fffaf0"/>
  <path d="M60 38 C40 36 26 26 34 16 C42 8 56 22 60 38 C64 22 78 8 86 16 C94 26 80 36 60 38 Z" fill="#f3ead2" stroke="#dfd3b6" stroke-width="2"/></g>
</svg>`;

function styles() {
  if (document.getElementById('gift-css')) return;
  const style = document.createElement('style');
  style.id = 'gift-css';
  style.textContent = CSS;
  document.head.append(style);
}

// What the chat shows: a small present to tap.
export function giftBubble(bubble, mine) {
  styles();
  bubble.classList.add('gift');
  bubble.innerHTML = present + '<span><b></b><small></small></span>';
  bubble.querySelector('b').textContent = mine ? '圣诞礼物' : '给你的圣诞礼物';
  bubble.querySelector('small').textContent = mine ? '已放进去，点开看' : '点一下拆开';
}

// Full screen over the chat. With onSend it is the sender's preview: 送出 or 取消 under the letter.
export function openGift({ host, words, from, date, onSend, onClose }) {
  styles();
  document.getElementById('gift')?.close();
  const scene = document.createElement('div');
  scene.id = 'gift';
  scene.setAttribute('role', 'dialog');
  scene.setAttribute('aria-label', '圣诞礼物');
  const timers = [];
  const put = (className, html = '', tag = 'div') => {
    const el = document.createElement(tag);
    el.className = className;
    el.innerHTML = html;
    if (tag === 'button') el.type = 'button';
    scene.append(el);
    return el;
  };
  for (let i = 0; i < 26; i++) {
    const star = put('star');
    star.style.cssText = `left:${(i * 37.7) % 100}%;top:${(i * 23.3) % 46}%;animation-delay:-${(i * .7) % 5}s;transform:scale(${.5 + (i % 4) * .25})`;
  }
  put('moon');
  put('wave w1', wave('#22372f', '#33503f'));
  put('boat', `<div>${tree}</div>`);
  put('wave w2', wave('#2c493d', '#416553'));
  put('wave w3', wave('#355f52', '#4f8a76'));
  put('grain');
  const colours = ['#e9b44c', '#d8674f', '#f3ead2', '#8fc1a9'];
  for (let i = 0; i < 18; i++) {
    const bit = put('bit'), angle = Math.PI * (.12 + .76 * (i / 17)), far = 110 + (i * 53) % 130;
    bit.style.cssText = `background:${colours[i % 4]};--bx:${Math.round(Math.cos(angle) * far)}px;--by:${-Math.round(Math.sin(angle) * far * 1.5)}px;--br:${(i % 2 ? 1 : -1) * (200 + i * 31)}deg;animation-delay:${(i % 5) * 30}ms`;
  }
  const box = put('box', `<div>${present}</div>`, 'button');
  box.setAttribute('aria-label', '拆开礼物');
  const hint = put('hint', '', 'p');
  hint.textContent = '点一下拆开';
  const letter = put('letter');
  const title = document.createElement('h2');
  title.textContent = 'Merry Christmas';
  const text = document.createElement('p');
  text.className = 'words';
  const sign = document.createElement('p');
  sign.className = 'from';
  sign.textContent = `${from} · ${date}`;
  letter.append(title, text, sign);
  // Snow in front of everything but the buttons.
  const tall = host.clientHeight * 1.08;
  for (let i = 0; i < 34; i++) {
    const flake = put('flake'), size = 3 + (i * 7) % 6, seconds = 8 + (i * 5) % 9;
    flake.style.cssText = `left:${(i * 29.3) % 100}%;width:${size}px;height:${size}px;opacity:${.35 + (i % 5) * .13};--dx:${(i % 2 ? 1 : -1) * (12 + (i * 11) % 40)}px;--fall:${Math.round(tall)}px;animation-duration:${seconds}s;animation-delay:-${(i * 1.7) % seconds}s`;
  }
  const shut = put('shut', '✕', 'button');
  shut.setAttribute('aria-label', '关闭');

  // The words appear one after another; long letters go faster, so it never takes more than about 6 s.
  const letters = Array.from(words).map(char => {
    const span = document.createElement('span');
    span.className = 'wait';
    span.textContent = char;
    return span;
  });
  text.append(...letters);

  const close = () => {
    timers.forEach(clearTimeout);
    document.removeEventListener('keydown', onKey, true);
    scene.remove();
    onClose?.();
  };
  scene.close = close;
  const open = () => {
    if (scene.classList.contains('open')) return;
    scene.classList.add('open');
    const step = Math.min(90, 6000 / letters.length);
    letters.forEach((span, i) => timers.push(setTimeout(() => span.classList.remove('wait'), 1500 + i * step)));
  };
  function onKey(event) {
    if (event.key === 'Escape') close();
    else if (event.key === 'Enter' && !scene.classList.contains('open')) open();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
  document.addEventListener('keydown', onKey, true);
  box.addEventListener('click', open);
  shut.addEventListener('click', close);
  letter.addEventListener('click', () => letters.forEach(span => span.classList.remove('wait'))); // can't wait: all of it now
  if (onSend) {
    const tag = put('tag', '', 'p');
    tag.textContent = '预览 · 还没送出';
    const sends = put('sends');
    const button = (label, className, action) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = className;
      el.textContent = label;
      el.addEventListener('click', action);
      sends.append(el);
    };
    button('取消', 'no', close);
    button('送出', 'yes', () => { close(); onSend(); });
  }
  host.append(scene);
}
