/* ---------- Hero: fade in, type "human.", then draw the underline ---------- */
(() => {
  const t = document.querySelector('.hand-text'), line = document.querySelector('.scribble');
  const word = t.textContent;
  const typed = document.createElement('span'), ghost = document.createElement('span');
  typed.className = 'typed'; ghost.className = 'ghost'; ghost.textContent = word;
  t.textContent = ''; t.append(typed, ghost); t.style.visibility = 'visible'; t.classList.add('typing');
  let i = 0;
  setTimeout(function type() {
    typed.textContent = word.slice(0, ++i); ghost.textContent = word.slice(i);
    if (i < word.length) return setTimeout(type, 170);
    setTimeout(() => { t.classList.remove('typing'); line.classList.add('draw'); }, 250);
  }, 1700);                                   // starts once the rest of the line has faded in
})();
