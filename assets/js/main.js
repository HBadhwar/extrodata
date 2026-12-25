/* ==========================================================================
   EXTRODATA — Main JavaScript
   Theme toggle (dark default), cinematic scroll reveal (staggered), FAQ accordion, mobile nav, Lucide icons
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  /* ── 0. Theme Toggle (Dark Default) ─────────────────────── */

  const themeToggles = document.querySelectorAll('[data-theme-toggle]');

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    // Sync all icon pairs across desktop + mobile toggles
    document.querySelectorAll('.theme-icon-light').forEach(icon => {
      icon.style.display = theme === 'dark' ? 'block' : 'none';
    });
    document.querySelectorAll('.theme-icon-dark').forEach(icon => {
      icon.style.display = theme === 'dark' ? 'none' : 'block';
    });
  }

  // Determine initial theme: localStorage → default 'dark'
  const storedTheme = localStorage.getItem('theme') || 'light';
  setTheme(storedTheme);

  // Toggle on click (works for both desktop and mobile buttons)
  themeToggles.forEach(toggle => {
    toggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      setTheme(next);
      // Re-initialize Lucide icons after toggle
      if (typeof lucide !== 'undefined') {
        lucide.createIcons();
      }
    });
  });

  /* ── 1. Hero Video Play Fallback ─────────────────────────── */

  const heroVideo = document.getElementById('hero-video');
  const videoToggle = document.getElementById('hero-video-toggle');
  if (heroVideo && videoToggle) {
    const label = () => { videoToggle.textContent = heroVideo.paused ? 'Play video' : 'Pause video'; };
    const play = () => heroVideo.play().catch(label);
    heroVideo.addEventListener('play', label);
    heroVideo.addEventListener('pause', label);
    videoToggle.addEventListener('click', () => (heroVideo.paused ? play() : heroVideo.pause()));
    play();
  }

  /* ── 1. Cinematic Scroll Reveal (IntersectionObserver + Stagger) ──── */

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  // Observe all reveal classes
  document.querySelectorAll('.reveal, .reveal-up, .reveal-left, .reveal-right, .reveal-stagger').forEach((el) => {
    // Set stagger index from data attribute
    const stagger = el.getAttribute('data-stagger');
    if (stagger) {
      el.style.setProperty('--stagger-index', stagger);
    }
    revealObserver.observe(el);
  });

  /* ── 2. FAQ Accordion ────────────────────────────────────── */

  document.querySelectorAll('.faq-question').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('is-open');
      document.querySelectorAll('.faq-item.is-open').forEach((i) => i.classList.remove('is-open'));
      if (!isOpen) item.classList.add('is-open');
    });
  });

  /* ── 3. Expandable Content (Case Studies "Read More") ────── */

  document.querySelectorAll('.expandable-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const content = btn.nextElementSibling;
      if (content && content.classList.contains('expandable-content')) {
        content.classList.toggle('is-open');
        btn.textContent = content.classList.contains('is-open') ? 'Show less' : 'Read more';
      }
    });
  });

  /* ── 4. Mobile Nav Toggle ────────────────────────────────── */

  const navToggle = document.querySelector('.nav-toggle');
  const mobileOverlay = document.getElementById('mobile-nav-overlay');

  if (navToggle && mobileOverlay) {
    navToggle.addEventListener('click', () => {
      const isOpen = document.body.classList.contains('nav-open');
      document.body.classList.toggle('nav-open');
      navToggle.setAttribute('aria-expanded', !isOpen);
      mobileOverlay.setAttribute('aria-hidden', isOpen);
    });

    // Close mobile nav if the window grows to the full menu
    window.matchMedia('(min-width: 1025px)').addEventListener('change', (e) => {
      if (e.matches) {
        document.body.classList.remove('nav-open');
        navToggle.setAttribute('aria-expanded', 'false');
        mobileOverlay.setAttribute('aria-hidden', 'true');
      }
    });

    // Close mobile nav when a link is clicked
    mobileOverlay.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        document.body.classList.remove('nav-open');
        navToggle.setAttribute('aria-expanded', 'false');
        mobileOverlay.setAttribute('aria-hidden', 'true');
      });
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        document.body.classList.remove('nav-open');
        navToggle.setAttribute('aria-expanded', 'false');
        mobileOverlay.setAttribute('aria-hidden', 'true');
        navToggle.focus();
      }
    });
  }

  /* ── 5. Highlight Current Page Link in Header ────────────── */

  const currentPath = window.location.pathname;
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.remove('active');
    if (link.getAttribute('href') === currentPath) {
      link.classList.add('active');
    }
  });

  /* ── 6. Lucide Icons ─────────────────────────────────────── */

  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  /* ── 7. Copy Code Buttons ────────────────────────────────── */

  const processedContainers = new Set();

  document.querySelectorAll('pre.highlight, figure.highlight pre, .highlighter-rouge').forEach((block) => {
    // Find the outermost container
    let container = block;
    while (container.parentElement && (container.parentElement.classList.contains('highlighter-rouge') ||
           container.parentElement.tagName === 'FIGURE' ||
           container.parentElement.classList.contains('highlight'))) {
      container = container.parentElement;
    }

    // Only add copy buttons to block-level code (must contain or be a <pre> element)
    if (container.tagName !== 'PRE' && !container.querySelector('pre')) return;

    // Skip if already processed (use Set for reliable dedup)
    if (processedContainers.has(container)) return;
    processedContainers.add(container);

    const codeEl = container.querySelector('code') || container.querySelector('pre') || container;

    const btn = document.createElement('button');
    btn.className = 'code-copy-btn';
    btn.setAttribute('aria-label', 'Copy code');
    btn.textContent = 'Copy';

    container.appendChild(btn);

    // Prevent scroll-triggered clicks on mobile
    let touchStartX = 0;
    btn.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
    btn.addEventListener('touchend', (e) => {
      if (Math.abs(e.changedTouches[0].clientX - touchStartX) > 10) {
        e.preventDefault();
      }
    }, { passive: false });

    btn.addEventListener('click', () => {
      const text = codeEl.innerText || codeEl.textContent;
      navigator.clipboard.writeText(text).then(() => {
        btn.textContent = 'Copied!';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 2000);
      }).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        btn.textContent = 'Copied!';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 2000);
      });
    });
  });

});
