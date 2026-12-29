/* Livelier home page: the globe video follows the mouse slightly; the goal picker swaps picture and text. */
(() => {
  const hero = document.querySelector('.home-hero'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (hero && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const video = hero.querySelector('video');
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const step = () => {
      x += (tx - x) * 0.07; y += (ty - y) * 0.07;
      video.style.transform = `scale(1.07) translate(${-x * 26}px, ${-y * 18}px)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const aim = (a, b) => { if (calm.matches) return; tx = a; ty = b; raf = raf || requestAnimationFrame(step); };
    hero.addEventListener('pointermove', (e) => { const b = hero.getBoundingClientRect(); aim((e.clientX - b.left) / b.width * 2 - 1, (e.clientY - b.top) / b.height * 2 - 1); });
    hero.addEventListener('pointerleave', () => aim(0, 0));
  }
  document.querySelectorAll('[data-goals]').forEach((box) => {
    const tabs = [...box.querySelectorAll('[role=tab]')], panels = [...box.querySelectorAll('[role=tabpanel]')];
    box.classList.add('is-ready');
    const pick = (n, focus) => {
      tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; panels[i].classList.toggle('is-on', i === n); });
      if (focus) tabs[n].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', (e) => {
        const n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (n !== undefined) { e.preventDefault(); pick((n + tabs.length) % tabs.length, true); }
      });
    });
    // fetch the other pictures once the picker is close, so switching is instant
    new IntersectionObserver((e, o) => { if (e.some((v) => v.isIntersecting)) { box.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); o.disconnect(); } }, { rootMargin: '400px' }).observe(box);
  });
})();
