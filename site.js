const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const header = one('header');
const menu = one('#menu');
const links = all('nav a');
const sections = all('main > section');
const intro = one('#intro');
const viewer = one('#viewer');
const cinema = one('#cinema');
const video = one('video', cinema);
const fallback = one('p', cinema);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function updateHeader() {
  header.classList.toggle('solid', window.scrollY > 30);
  const bottom = document.documentElement.scrollHeight - innerHeight - scrollY < 2;
  const current = bottom ? sections.at(-1) : sections.findLast(section => section.getBoundingClientRect().top <= innerHeight * 0.4);
  for (const link of links) {
    if (link.hash === '#' + current?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
updateHeader();
window.addEventListener('scroll', updateHeader, {passive:true});
window.addEventListener('resize', updateHeader);
const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
document.addEventListener('click', e => {
  if (menu.contains(e.target)) menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') !== 'true');
  else closeMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
one('#about').onclick = () => intro.showModal();
one('a', intro).onclick = () => intro.close();
for (const dialog of [intro,viewer,cinema]) {
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });
}

for (const button of all('[data-film]')) {
  button.onclick = () => {
    const trailer = button.dataset.film === '07-trailer';
    one('#film-title').textContent = trailer ? '英雄：亵渎 · 宣传片' : '战斗实录';
    fallback.hidden = true;
    video.src = 'assets/' + button.dataset.film + '.mp4';
    one('a', fallback).href = video.src;
    cinema.showModal();
    video.play().catch(error => {
      if (error.name === 'NotSupportedError' && cinema.open) fallback.hidden = false;
    });
  };
}
video.addEventListener('error', () => {
  if (cinema.open) fallback.hidden = false;
});
cinema.addEventListener('close', () => {
  video.pause();
  video.removeAttribute('src');
  video.load();
});

let images, index;
function display(offset) {
  index = (index + offset + images.length) % images.length;
  const image = images[index];
  one('img', viewer).src = image.src;
  one('img', viewer).alt = image.alt;
  one('span', viewer).textContent = image.alt + ' · ' + (index + 1) + ' / ' + images.length;
}
function enlarge(group, start) {
  images = group;
  index = start;
  display(0);
  viewer.showModal();
}
one('.prev', viewer).onclick = () => display(-1);
one('.next', viewer).onclick = () => display(1);
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') display(-1);
  if (e.key === 'ArrowRight') display(1);
});

const arts = all('.art img');
let slide = 0;
function rotate(offset) {
  slide = (slide + offset + arts.length) % arts.length;
  arts.forEach((img, i) => {
    img.classList.toggle('current', i === slide);
    img.setAttribute('aria-hidden', i !== slide);
  });
  one('.switch b').textContent = String(slide + 1).padStart(2,'0');
}
one('.switch .prev').onclick = () => rotate(-1);
one('.switch .next').onclick = () => rotate(1);
one('#open-art').onclick = () => enlarge(arts, slide);

// Use the same swipe direction as the arrow controls. Keep vertical page scrolling native.
function swipe(target, change) {
  let start;
  target.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  target.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.6)) change(dx < 0 ? 1 : -1);
  }, {passive:true});
}
swipe(one('#home'), rotate);
swipe(one('img', viewer), display);

for (const panel of all('.panel')) {
  const buttons = all('.choices button', panel);
  const pictures = all('.frame img', panel);
  const articles = all('article', panel);
  let selected = 0;
  buttons.forEach((button, i) => {
    button.onclick = () => {
      selected = i;
      buttons.forEach((tab, j) => tab.setAttribute('aria-pressed', j === i));
      pictures.forEach((img, j) => img.hidden = j !== i);
      articles.forEach((article, j) => article.hidden = j !== i);
    };
  });
  one('.frame', panel).onclick = () => enlarge(pictures, selected);
  swipe(one('.frame', panel), step => buttons[(selected + step + buttons.length) % buttons.length].click());
}

// Only animate the decorative layer when the cover is actually visible.
const cover = one('#home');
const art = one('.art');
const motes = document.createElement('div');
motes.className = 'embers';
motes.setAttribute('aria-hidden','true');
for (let i = 0; i < 28; i++) {
  const dot = document.createElement('i');
  dot.style.left = (i * 37 % 100) + '%';
  dot.style.animationDelay = -(i * 3.27 % 11) + 's';
  dot.style.animationDuration = (8 + i % 6) + 's';
  motes.append(dot);
}
cover.prepend(motes);
new IntersectionObserver(([entry]) => {
  cover.classList.toggle('in-view',entry.isIntersecting);
}).observe(cover);
cover.addEventListener('pointermove', e => {
  if (reduceMotion.matches || e.pointerType !== 'mouse') return;
  art.style.setProperty('--x', (0.5 - e.clientX / cover.clientWidth) * 14 + 'px');
  art.style.setProperty('--y', (0.5 - e.clientY / cover.clientHeight) * 8 + 'px');
});
cover.addEventListener('pointerleave', () => {
  art.style.removeProperty('--x');
  art.style.removeProperty('--y');
});
