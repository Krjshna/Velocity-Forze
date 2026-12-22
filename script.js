const logoDock = document.getElementById('logoDock');
const opening = document.getElementById('opening');
const siteNav = document.getElementById('siteNav');
const brandButton = document.getElementById('brandButton');
const home = document.getElementById('home');
const about = document.getElementById('about');
const navLinks = [...siteNav.querySelectorAll('a')];
const sections = navLinks.map(link => document.querySelector(link.hash));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const compactHeader = matchMedia('(max-width: 620px)');

let layout;
let updateFrame = 0;
let scrollFrame = 0;
let lastWheel = -Infinity;
let lastOpeningScroll;
let activeSection;
let swipe;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function easeInOut(progress) {
  return progress * progress * (3 - 2 * progress);
}

function measureLayout() {
  const styles = getComputedStyle(document.documentElement);
  const viewportWidth = document.documentElement.clientWidth;
  const dockWidth = parseFloat(styles.getPropertyValue('--dock-width'));
  const gutter = parseFloat(getComputedStyle(siteNav).paddingRight);

  layout = {
    width: viewportWidth,
    height: window.innerHeight,
    openingWidth: logoDock.offsetWidth,
    dockWidth,
    dockX: compactHeader.matches ? viewportWidth / 2 : gutter + dockWidth / 2,
    dockY: compactHeader.matches ? 25 : siteNav.offsetHeight / 2,
    openingDistance: home.offsetHeight
  };
}

function updateNavigation(scroll) {
  const probe = scroll + Math.min(layout.height * .25, 160);
  let current = home;
  if (scroll > 2) {
    for (const section of sections) {
      if (section.offsetTop > probe) break;
      current = section;
    }
  }
  if (current === activeSection) return;
  activeSection = current;
  navLinks.forEach((link, index) => {
    const active = sections[index] === current;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function updateOpening() {
  const scroll = window.scrollY;
  const distance = clamp(scroll / layout.openingDistance, 0, 1);
  const progress = easeInOut(distance);

  if (scroll !== lastOpeningScroll) {
    const navProgress = clamp((progress - .58) / .42, 0, 1);
    const openingProgress = clamp((progress - .2) / .75, 0, 1);
    const docked = distance >= .5;
    const x = layout.width / 2 + (layout.dockX - layout.width / 2) * progress;
    const y = layout.height / 2 + (layout.dockY - layout.height / 2) * progress;
    const scale = 1 + (layout.dockWidth / layout.openingWidth - 1) * progress;

    logoDock.style.setProperty('--logo-x', x + 'px');
    logoDock.style.setProperty('--logo-y', y + 'px');
    logoDock.style.setProperty('--logo-scale', scale);
    opening.style.setProperty('--opening-progress', openingProgress);
    opening.classList.toggle('is-done', openingProgress === 1);
    siteNav.style.setProperty('--nav-progress', navProgress);
    siteNav.classList.toggle('is-visible', navProgress > .05);
    brandButton.hash = docked ? '#home' : '#about';
    brandButton.setAttribute('aria-label', docked ? 'Return to opening screen' : 'Enter the Velocity Forze site');
    lastOpeningScroll = scroll;
  }

  updateNavigation(scroll);
}

function requestUpdate() {
  if (updateFrame) return;
  updateFrame = requestAnimationFrame(() => {
    updateFrame = 0;
    updateOpening();
  });
}

function refreshLayout() {
  measureLayout();
  lastOpeningScroll = undefined;
  requestUpdate();
}

function stopScroll() {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
}

function scrollToPosition(position, onComplete) {
  stopScroll();
  const start = window.scrollY;
  const limit = document.documentElement.scrollHeight - layout.height;
  const target = clamp(position, 0, Math.max(0, limit));
  const distance = target - start;

  if (Math.abs(distance) < 2) {
    window.scrollTo(0, target);
    updateOpening();
    onComplete?.();
    return;
  }

  const duration = reducedMotion.matches ? 350 : 620;
  const startedAt = performance.now();
  const frame = now => {
    const progress = clamp((now - startedAt) / duration, 0, 1);
    window.scrollTo(0, start + distance * easeInOut(progress));
    updateOpening();
    if (progress < 1) {
      scrollFrame = requestAnimationFrame(frame);
    } else {
      scrollFrame = 0;
      onComplete?.();
    }
  };
  scrollFrame = requestAnimationFrame(frame);
}

function goToSection(section, moveFocus) {
  scrollToPosition(section.offsetTop, () => {
    if (moveFocus) (section === home ? brandButton : section).focus({ preventScroll: true });
  });
}

document.body.classList.add('has-intro');
measureLayout();
updateOpening();

window.addEventListener('scroll', requestUpdate, { passive: true });
window.addEventListener('resize', refreshLayout);

function handleJump(event, section) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  goToSection(section, event.detail === 0);
}

brandButton.addEventListener('click', event => {
  handleJump(event, brandButton.hash === '#home' ? home : about);
});

navLinks.forEach((link, index) => {
  link.addEventListener('click', event => handleJump(event, sections[index]));
});

document.querySelectorAll('.portrait-flip').forEach(portrait => {
  const front = portrait.querySelector('.portrait-front');
  const back = portrait.querySelector('.portrait-back');
  const returnButton = portrait.querySelector('.portrait-return');

  function setFlipped(flipped) {
    portrait.classList.toggle('is-flipped', flipped);
    front.setAttribute('aria-expanded', String(flipped));
    front.inert = flipped;
    back.inert = !flipped;
    back.setAttribute('aria-hidden', String(!flipped));
    (flipped ? returnButton : front).focus({ preventScroll: true });
  }

  front.addEventListener('click', () => setFlipped(true));
  returnButton.addEventListener('click', () => setFlipped(false));
  back.addEventListener('keydown', event => {
    if (event.key === 'Escape') setFlipped(false);
  });
});

function sectionScrollTarget(direction) {
  const current = window.scrollY;
  const nextIndex = sections.findIndex(section => section.offsetTop > current + 2);
  const index = nextIndex === -1 ? sections.length - 1 : nextIndex - 1;
  const start = sections[index].offsetTop;

  if (direction > 0 && nextIndex !== -1) {
    const next = sections[nextIndex].offsetTop;
    // Keep content below the fold reachable on short screens.
    if (index === 0 || current + layout.height >= next - 4) return next;
  } else if (direction < 0 && index > 0 && current <= start + 2) {
    const previous = sections[index - 1].offsetTop;
    return Math.max(previous, start - layout.height);
  } else if (direction < 0 && index === 0 && current > 0) {
    return 0;
  }
}

// Consume one wheel gesture at a time, including its trackpad momentum.
window.addEventListener('wheel', event => {
  if (!event.cancelable || event.ctrlKey || event.shiftKey ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
      event.target.closest?.('textarea')) return;

  const now = performance.now();
  if (scrollFrame || now - lastWheel < 150) {
    lastWheel = now;
    event.preventDefault();
    return;
  }

  const target = sectionScrollTarget(event.deltaY);
  if (target === undefined) return;
  event.preventDefault();
  lastWheel = now;
  scrollToPosition(target);
}, { passive: false });

window.addEventListener('touchstart', event => {
  const touch = event.touches[0];
  swipe = event.touches.length === 1 && !event.target.closest?.('textarea')
    ? { x: touch.clientX, y: touch.clientY, snapped: false }
    : null;
}, { passive: true });

window.addEventListener('touchmove', event => {
  if (!swipe || event.touches.length !== 1 || !event.cancelable) return;
  if (swipe.snapped || scrollFrame) {
    event.preventDefault();
    return;
  }

  const touch = event.touches[0];
  const distance = swipe.y - touch.clientY;
  if (Math.abs(distance) <= Math.abs(touch.clientX - swipe.x)) {
    swipe = null;
    return;
  }

  const target = sectionScrollTarget(distance);
  if (target === undefined) {
    swipe = null;
    return;
  }

  event.preventDefault();
  if (Math.abs(distance) < 8) return;
  swipe.snapped = true;
  scrollToPosition(target);
}, { passive: false });

for (const event of ['touchend', 'touchcancel']) {
  window.addEventListener(event, () => { swipe = null; }, { passive: true });
}

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  document.body.classList.add('reveals-enabled');
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: .12 });
  revealItems.forEach(item => revealObserver.observe(item));
}

// The native HTTPS form lets FormSubmit complete its own verification and
// redirects to the confirmation page only after the service accepts the request.
const problemForm = document.getElementById('problemForm');
const problemInput = document.getElementById('problemInput');
const problemResponse = document.getElementById('problemResponse');
const submitButton = problemForm.querySelector('button[type="submit"]');

// Remove copies retained by the previous version on this browser.
try { localStorage.removeItem('velocityForzeProblemQueries'); } catch (_) {}

problemInput.addEventListener('input', () => problemInput.setCustomValidity(''));

problemForm.addEventListener('submit', event => {
  if (submitButton.disabled) {
    event.preventDefault();
    return;
  }
  problemInput.value = problemInput.value.trim();
  if (!problemInput.value) {
    event.preventDefault();
    problemInput.setCustomValidity('Please describe your challenge.');
    problemInput.reportValidity();
    return;
  }
  submitButton.disabled = true;
  problemResponse.textContent = 'Opening secure verification…';
});

window.addEventListener('pageshow', () => {
  submitButton.disabled = false;
  problemResponse.textContent = '';
});

const problemVideo = document.getElementById('problemVideo');
const videoControl = document.getElementById('problemVideoControl');
const problemPromptText = document.getElementById('problemPromptText');
const promptLabel = problemInput.placeholder;
let problemInView = !('IntersectionObserver' in window);
let visitorPausedVideo = false;
let promptTimer;

function updateVideoControl() {
  const playing = !problemVideo.paused;
  const label = playing ? 'Pause background video' : 'Play background video';
  videoControl.classList.toggle('is-playing', playing);
  videoControl.setAttribute('aria-label', label);
  videoControl.title = label;
}

function playProblemVideo() {
  problemVideo.muted = true;
  problemVideo.play().catch(updateVideoControl);
}

function stopPrompt() {
  clearTimeout(promptTimer);
  problemForm.classList.remove('has-typing-prompt');
}

function startPrompt() {
  stopPrompt();
  if (!problemInView || document.hidden || problemInput.value || document.activeElement === problemInput) return;

  let letters = 3;
  const typeLetter = () => {
    problemPromptText.textContent = promptLabel.slice(0, letters);
    if (letters < promptLabel.length) {
      letters += 1;
      promptTimer = setTimeout(typeLetter, 75);
    } else {
      stopPrompt();
    }
  };

  problemForm.classList.add('has-typing-prompt');
  typeLetter();
}

function updateProblemMedia() {
  if (!problemInView || document.hidden) {
    problemVideo.pause();
    stopPrompt();
    return;
  }
  if (!visitorPausedVideo) playProblemVideo();
  startPrompt();
}

problemVideo.addEventListener('play', updateVideoControl);
problemVideo.addEventListener('pause', updateVideoControl);
videoControl.hidden = false;
updateVideoControl();
videoControl.addEventListener('click', () => {
  visitorPausedVideo = !problemVideo.paused;
  if (visitorPausedVideo) problemVideo.pause();
  else playProblemVideo();
});

if ('IntersectionObserver' in window) {
  const problemObserver = new IntersectionObserver(([entry]) => {
    problemInView = entry.isIntersecting && entry.intersectionRatio >= .4;
    updateProblemMedia();
  }, { threshold: .4 });
  problemObserver.observe(document.getElementById('problem'));
}

problemInput.addEventListener('focus', stopPrompt);
problemInput.addEventListener('blur', startPrompt);
document.addEventListener('visibilitychange', updateProblemMedia);
updateProblemMedia();
