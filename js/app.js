/* ============================================================
   BREVILLE — app.js
   ============================================================ */

const FRAME_COUNT = 241;
const FRAME_SPEED = 2.0;
const IMAGE_SCALE = 0.85;
const PRELOAD_FIRST = 10;

const isMobile = window.innerWidth < 768;
const totalFrames = isMobile ? Math.min(FRAME_COUNT, 100) : FRAME_COUNT;

// DOM refs
const loader       = document.getElementById('loader');
const loaderBar    = document.getElementById('loader-bar');
const loaderPct    = document.getElementById('loader-percent');
const canvas       = document.getElementById('canvas');
const canvasWrap   = document.getElementById('canvas-wrap');
const ctx          = canvas.getContext('2d');
const darkOverlay  = document.getElementById('dark-overlay');
const scrollCont   = document.getElementById('scroll-container');
const heroSection  = document.querySelector('.hero-standalone');
const marqueeWrap  = document.getElementById('marquee-wrap');

// Frame store
const frames = new Array(totalFrames).fill(null);
let loaded = 0;
let currentFrame = 0;
let bgColor = '#0e0e0d';

// ── CANVAS RESIZE ──────────────────────────────────────────
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width  = window.innerWidth  * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.scale(dpr, dpr);
  drawFrame(currentFrame);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ── BACKGROUND SAMPLER ─────────────────────────────────────
function sampleBgColor(img) {
  if (!img) return;
  const tmp = document.createElement('canvas');
  tmp.width = tmp.height = 4;
  const tc = tmp.getContext('2d');
  tc.drawImage(img, 0, 0, 4, 4);
  const d = tc.getImageData(0, 0, 1, 1).data;
  bgColor = `rgb(${d[0]},${d[1]},${d[2]})`;
}

// ── DRAW FRAME ─────────────────────────────────────────────
function drawFrame(index) {
  const img = frames[index];
  if (!img) return;
  const cw = canvas.width  / (window.devicePixelRatio || 1);
  const ch = canvas.height / (window.devicePixelRatio || 1);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}

// ── FRAME LOADER ───────────────────────────────────────────
function frameSrc(i) {
  const n = String(i + 1).padStart(4, '0');
  return `frames/frame_${n}.webp`;
}

function loadFrame(i) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      frames[i] = img;
      loaded++;
      const pct = Math.round((loaded / totalFrames) * 100);
      loaderBar.style.width = pct + '%';
      loaderPct.textContent = pct + '%';
      if (i % 20 === 0) sampleBgColor(img);
      resolve();
    };
    img.onerror = () => { loaded++; resolve(); };
    img.src = frameSrc(i);
  });
}

async function preloadFrames() {
  // Phase 1: first 10 frames immediately (fast first paint)
  const firstBatch = [];
  for (let i = 0; i < Math.min(PRELOAD_FIRST, totalFrames); i++) {
    firstBatch.push(loadFrame(i));
  }
  await Promise.all(firstBatch);
  drawFrame(0);

  // Phase 2: remaining frames in background
  const rest = [];
  for (let i = PRELOAD_FIRST; i < totalFrames; i++) {
    rest.push(loadFrame(i));
  }
  await Promise.all(rest);

  // All loaded — hide loader, start experience
  loader.classList.add('hidden');
  initExperience();
}

// ── HERO ENTRANCE ──────────────────────────────────────────
function animateHeroIn() {
  const spans = heroSection.querySelectorAll('.hero-heading span');
  const tagline = heroSection.querySelector('.hero-tagline');
  const cta = heroSection.querySelector('.hero-cta');
  const indicator = heroSection.querySelector('.scroll-indicator');

  gsap.to(spans, {
    y: 0, opacity: 1,
    duration: 1.1, ease: 'power3.out',
    stagger: 0.12, delay: 0.2
  });
  gsap.to(tagline, { opacity: 1, duration: 0.9, ease: 'power2.out', delay: 0.7 });
  gsap.to(cta,     { opacity: 1, duration: 0.9, ease: 'power2.out', delay: 0.9 });
  gsap.to(indicator, { opacity: 1, duration: 0.9, ease: 'power2.out', delay: 1.2 });
}

// ── SECTION POSITIONING ────────────────────────────────────
function positionSections() {
  const totalH = scrollCont.offsetHeight;
  document.querySelectorAll('.scroll-section').forEach(section => {
    const enter = parseFloat(section.dataset.enter) / 100;
    const leave = parseFloat(section.dataset.leave) / 100;
    const mid = (enter + leave) / 2;
    section.style.top = (mid * totalH) + 'px';
  });
}

// ── SECTION ANIMATIONS ─────────────────────────────────────
function setupSectionAnimation(section) {
  const type    = section.dataset.animation;
  const persist = section.dataset.persist === 'true';
  const enter   = parseFloat(section.dataset.enter) / 100;
  const leave   = parseFloat(section.dataset.leave) / 100;

  const children = section.querySelectorAll(
    '.section-label, .section-heading, .section-body, .section-note, .cta-button, .stat'
  );

  const tl = gsap.timeline({ paused: true });

  switch (type) {
    case 'fade-up':
      tl.from(children, { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out' });
      break;
    case 'slide-left':
      tl.from(children, { x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: 'power3.out' });
      break;
    case 'slide-right':
      tl.from(children, { x: 80, opacity: 0, stagger: 0.14, duration: 0.9, ease: 'power3.out' });
      break;
    case 'scale-up':
      tl.from(children, { scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0, ease: 'power2.out' });
      break;
    case 'stagger-up':
      tl.from(children, { y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: 'power3.out' });
      break;
    case 'rotate-in':
      tl.from(children, { y: 40, rotation: 3, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out' });
      break;
    case 'clip-reveal':
      tl.from(children, { clipPath: 'inset(100% 0 0 0)', opacity: 0, stagger: 0.15, duration: 1.2, ease: 'power4.inOut' });
      break;
  }

  let played = false;

  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: false,
    onUpdate(self) {
      const p = self.progress;
      if (p >= enter && p < leave) {
        section.style.opacity = '1';
        section.classList.add('visible');
        if (!played) { tl.play(); played = true; }
      } else if (p >= leave && !persist) {
        section.style.opacity = '0';
        section.classList.remove('visible');
        tl.reverse();
        played = false;
      } else if (p < enter) {
        section.style.opacity = '0';
        section.classList.remove('visible');
        played = false;
      }
    }
  });
}

// ── COUNTER ANIMATIONS ─────────────────────────────────────
function initCounters() {
  document.querySelectorAll('.stat-number').forEach(el => {
    const target   = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || '0');
    gsap.from(el, {
      textContent: 0,
      duration: 2,
      ease: 'power1.out',
      snap: { textContent: decimals === 0 ? 1 : 0.01 },
      scrollTrigger: {
        trigger: el.closest('.scroll-section'),
        containerAnimation: null,
        start: 'top 70%',
        toggleActions: 'play none none reverse'
      }
    });
  });
}

// ── MARQUEE ────────────────────────────────────────────────
function initMarquee() {
  const speed = parseFloat(marqueeWrap.dataset.scrollSpeed) || -30;

  // Fade in/out window: visible between 45%-85% scroll
  const fadeIn  = 0.43;
  const fadeOut = 0.87;

  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate(self) {
      const p = self.progress;
      let op = 0;
      if (p > fadeIn && p < fadeIn + 0.04) op = (p - fadeIn) / 0.04;
      else if (p >= fadeIn + 0.04 && p <= fadeOut) op = 1;
      else if (p > fadeOut && p < fadeOut + 0.04) op = 1 - (p - fadeOut) / 0.04;
      marqueeWrap.style.opacity = op;
    }
  });

  gsap.to(marqueeWrap.querySelector('.marquee-text'), {
    xPercent: speed,
    ease: 'none',
    scrollTrigger: {
      trigger: scrollCont,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true
    }
  });
}

// ── DARK OVERLAY ───────────────────────────────────────────
function initDarkOverlay() {
  const enter = 0.56;
  const leave = 0.78;
  const fade  = 0.03;

  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate(self) {
      const p = self.progress;
      let op = 0;
      if (p >= enter - fade && p <= enter) op = (p - (enter - fade)) / fade;
      else if (p > enter && p < leave) op = 0.9;
      else if (p >= leave && p <= leave + fade) op = 0.9 * (1 - (p - leave) / fade);
      darkOverlay.style.opacity = op;
    }
  });
}

// ── HERO → CANVAS TRANSITION ───────────────────────────────
function initHeroTransition() {
  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate(self) {
      const p = self.progress;
      // Hero fades out fast as scroll begins
      heroSection.style.opacity = String(Math.max(0, 1 - p * 18));
      // Canvas circle-wipe reveal
      const wipeP = Math.min(1, Math.max(0, (p - 0.005) / 0.07));
      const radius = wipeP * 80;
      canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
    }
  });
}

// ── FRAME → SCROLL BINDING ─────────────────────────────────
function initFrameScrub() {
  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate(self) {
      const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
      const index = Math.min(Math.floor(accelerated * totalFrames), totalFrames - 1);
      if (index !== currentFrame) {
        currentFrame = index;
        requestAnimationFrame(() => drawFrame(currentFrame));
      }
    }
  });
}

// ── MAIN INIT ──────────────────────────────────────────────
function initExperience() {
  // Smooth scroll
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 2
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  positionSections();
  animateHeroIn();
  initHeroTransition();
  initFrameScrub();
  initDarkOverlay();
  initMarquee();
  initCounters();

  document.querySelectorAll('.scroll-section').forEach(setupSectionAnimation);

  window.addEventListener('resize', () => {
    ScrollTrigger.refresh();
    positionSections();
  });
}

// ── START ──────────────────────────────────────────────────
preloadFrames();
