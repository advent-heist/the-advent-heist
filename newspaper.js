(() => {
  'use strict';
  const reader = document.getElementById('paper-pages');
  if (!reader) return;
  const pages = Array.from(reader.querySelectorAll('.paper-page'));
  const previous = Array.from(document.querySelectorAll('[data-prev]'));
  const next = Array.from(document.querySelectorAll('[data-next]'));
  const chooser = document.getElementById('page-select');
  const counter = document.getElementById('reader-count');
  const mobileCounter = document.getElementById('mobile-page-count');
  const quickNav = document.querySelector('.mobile-page-turn');
  let current = 0;
  function showPage(index, scroll = false) {
    current = Math.max(0, Math.min(pages.length - 1, index));
    pages.forEach((page, i) => { page.hidden = i !== current; });
    previous.forEach(btn => { btn.disabled = current === 0; });
    next.forEach(btn => { btn.disabled = current === pages.length - 1; });
    chooser.value = String(current);
    counter.textContent = `Page ${current + 1} of ${pages.length}`;
    if (mobileCounter) mobileCounter.textContent = `${current + 1} / ${pages.length}`;
    history.replaceState(null, '', `#page=${current + 1}`);
    if (scroll) {
      const top = reader.getBoundingClientRect().top + window.scrollY - (window.innerWidth <= 760 ? 90 : 18);
      window.scrollTo({ top: Math.max(0, top), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }
  previous.forEach(b => b.addEventListener('click', () => showPage(current - 1, true)));
  next.forEach(b => b.addEventListener('click', () => showPage(current + 1, true)));
  chooser.addEventListener('change', () => showPage(Number(chooser.value), true));
  reader.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => showPage(Number(b.dataset.goto), true)));
  let touchStart = null;
  reader.addEventListener('touchstart', e => { if (e.touches.length === 1) touchStart = {x: e.touches[0].clientX, y: e.touches[0].clientY}; }, {passive:true});
  reader.addEventListener('touchend', e => {
    if (!touchStart || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) showPage(current + (dx < 0 ? 1 : -1));
  }, {passive:true});
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea,button,a')) return;
    if (e.key === 'ArrowRight') showPage(current + 1);
    if (e.key === 'ArrowLeft') showPage(current - 1);
  });
  if (quickNav && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      quickNav.classList.toggle('is-visible', entries[0].isIntersecting);
    }, {threshold: 0});
    observer.observe(reader);
  } else if (quickNav) {
    quickNav.classList.add('is-visible');
  }
  const match = location.hash.match(/^#page=(\d+)$/);
  showPage(match ? Number(match[1]) - 1 : 0);
})();
