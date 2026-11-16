const logoDock = document.getElementById('logoDock');
const opening = document.getElementById('opening');
const siteNav = document.getElementById('siteNav');
const brandButton = document.getElementById('brandButton');
const home = document.getElementById('home');
const navLinks = [...document.querySelectorAll('.site-nav a')];
const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

let ticking = false;
let doorAnimating = false;
let doorAnimationFrame = 0;
let siteUnlocked = false;
const TRANSITION_DISTANCE = 108;
const DOOR_DURATION = 1120;

function clamp(v, min, max){ return Math.min(max, Math.max(min, v)); }
function ease(v){
  // Premium ease: soft acceleration, a long glide, then a gentle settle.
  const t = clamp(v, 0, 1);
  return 1 - Math.pow(1 - t, 4);
}

function smoothEase(v){
  // Slightly more balanced easing for the reverse/return motion.
  const t = clamp(v, 0, 1);
  return t < 0.5
    ? 8 * t * t * t * t
    : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function updateOpening(){
  if (!doorAnimating && window.scrollY <= 2) siteUnlocked = false;
  const p = clamp(window.scrollY / TRANSITION_DISTANCE, 0, 1);
  const e = smoothEase(p);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const startW = Math.min(vw * .66, 700);
  // The supplied wordmark is 2.86:1, so width is what drives legibility here:
  // 176px restores roughly the optical height of the old 2:1 logo (~62px vs the 90px nav).
  const endW = Math.min(vw * .30, 176);
  const width = startW + (endW - startW) * e;
  const startX = vw / 2;
  const startY = vh / 2;
  // Centre derived from the width, so the docked left edge always sits 10px in.
  const endX = endW / 2 + 10;
  const endY = vw <= 650 ? 34 : 40;
  const x = startX + (endX - startX) * e;
  const y = startY + (endY - startY) * e;

  logoDock.style.width = `${width}px`;
  logoDock.style.left = `${x}px`;
  logoDock.style.top = `${y}px`;
  logoDock.style.transform = 'translate(-50%, -50%)';

  // Let the navigation arrive slightly after the logo starts moving.
  const navProgress = clamp((p - .16) / .52, 0, 1);
  siteNav.style.setProperty('--nav-progress', navProgress.toFixed(3));
  siteNav.classList.toggle('is-visible', navProgress > .01);
  opening.classList.toggle('is-done', p > .78);
  // Touch devices have no wheel handler, so the scroll position alone unlocks the site.
  if (p > .78) siteUnlocked = true;

  ticking = false;
}

function requestUpdate(){
  if (!ticking) {
    requestAnimationFrame(updateOpening);
    ticking = true;
  }
}

window.addEventListener('scroll', requestUpdate, {passive:true});
window.addEventListener('resize', requestUpdate);

function animateDoor(target){
  if (doorAnimating) return;
  const start = window.scrollY;
  const distance = target - start;
  if (Math.abs(distance) < 1) return;

  doorAnimating = true;
  const startedAt = performance.now();
  cancelAnimationFrame(doorAnimationFrame);

  const frame = (now) => {
    const progress = clamp((now - startedAt) / DOOR_DURATION, 0, 1);
    const eased = smoothEase(progress);
    window.scrollTo({top: start + distance * eased, left: 0, behavior: 'auto'});
    updateOpening();

    if (progress < 1) {
      doorAnimationFrame = requestAnimationFrame(frame);
    } else {
      window.scrollTo({top: target, left: 0, behavior: 'auto'});
      updateOpening();
      siteUnlocked = target >= TRANSITION_DISTANCE;
      doorAnimating = false;
    }
  };

  doorAnimationFrame = requestAnimationFrame(frame);
}

// Full-page scroll: one wheel gesture moves cleanly between the website sections.
// The opening logo keeps its original center -> top-left transition; after that,
// wheel gestures snap one section at a time in either direction.
let sectionAnimating = false;
let wheelGestureLocked = false;
let wheelUnlockTimer = 0;
let lastWheelAt = 0;
const SECTION_DURATION = 1320;
const WHEEL_GESTURE_GAP = 420;

function sectionStops(){
  return sections.map(section => Math.max(0, section.offsetTop));
}

function animateToScrollTarget(target, duration = SECTION_DURATION){
  const start = window.scrollY;
  const distance = target - start;
  if (Math.abs(distance) < 2) return;
  sectionAnimating = true;
  const startedAt = performance.now();
  cancelAnimationFrame(doorAnimationFrame);
  const frame = (now) => {
    const progress = clamp((now - startedAt) / duration, 0, 1);
    const eased = smoothEase(progress);
    window.scrollTo({top: start + distance * eased, left: 0, behavior: 'auto'});
    requestUpdate();
    if (progress < 1) {
      doorAnimationFrame = requestAnimationFrame(frame);
    } else {
      window.scrollTo({top: target, left: 0, behavior: 'auto'});
      requestUpdate();
      sectionAnimating = false;
    }
  };
  doorAnimationFrame = requestAnimationFrame(frame);
}

function moveOneSection(direction){
  if (sectionAnimating || doorAnimating || wheelGestureLocked) return;
  const stops = sectionStops();
  const current = window.scrollY;
  let index = 0;
  let smallest = Infinity;
  stops.forEach((stop, i) => {
    const delta = Math.abs(stop - current);
    if (delta < smallest) { smallest = delta; index = i; }
  });
  const nextIndex = clamp(index + direction, 0, stops.length - 1);
  if (nextIndex === index && direction < 0 && current > 2) {
    animateToScrollTarget(0);
    return;
  }
  if (nextIndex === index) return;
  wheelGestureLocked = true;
  animateToScrollTarget(stops[nextIndex]);
}

window.addEventListener('wheel', (event) => {
  const now = performance.now();
  lastWheelAt = now;

  // Always consume the wheel while our section controller owns the page.
  if (doorAnimating || sectionAnimating || wheelGestureLocked) {
    event.preventDefault();
    if (wheelGestureLocked && wheelUnlockTimer) clearTimeout(wheelUnlockTimer);
    if (wheelGestureLocked) {
      wheelUnlockTimer = setTimeout(() => {
        wheelGestureLocked = false;
      }, WHEEL_GESTURE_GAP);
    }
    return;
  }

  // Opening: one downward wheel gesture moves the logo to the top-left and enters About.
  if (!siteUnlocked && window.scrollY <= 2 && event.deltaY > 0) {
    event.preventDefault();
    wheelGestureLocked = true;
    doorAnimating = true;
    const start = window.scrollY;
    const target = TRANSITION_DISTANCE;
    const startedAt = performance.now();
    const frame = (time) => {
      const progress = clamp((time - startedAt) / DOOR_DURATION, 0, 1);
      const eased = smoothEase(progress);
      window.scrollTo({top: start + (target - start) * eased, left: 0, behavior: 'auto'});
      updateOpening();
      if (progress < 1) {
        doorAnimationFrame = requestAnimationFrame(frame);
      } else {
        window.scrollTo({top: target, left: 0, behavior: 'auto'});
        updateOpening();
        siteUnlocked = true;
        doorAnimating = false;
        const about = document.getElementById('about');
        if (about) setTimeout(() => {
          animateToScrollTarget(about.offsetTop, 980);
        }, 40);
        wheelUnlockTimer = setTimeout(() => { wheelGestureLocked = false; }, WHEEL_GESTURE_GAP);
      }
    };
    doorAnimationFrame = requestAnimationFrame(frame);
    return;
  }

  if (siteUnlocked && Math.abs(event.deltaY) > 2) {
    event.preventDefault();
    moveOneSection(event.deltaY > 0 ? 1 : -1);
    if (wheelGestureLocked) {
      if (wheelUnlockTimer) clearTimeout(wheelUnlockTimer);
      wheelUnlockTimer = setTimeout(() => { wheelGestureLocked = false; }, WHEEL_GESTURE_GAP);
    }
  }
}, {passive:false});

updateOpening();

// The logo is the door: center -> site on click, and site -> center on click.
brandButton.addEventListener('click', () => {
  animateDoor(siteUnlocked ? 0 : TRANSITION_DISTANCE);
});

navLinks.forEach(link => {
  link.addEventListener('click', event => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    if (target.id === 'home') {
      animateDoor(0);
      return;
    }
    siteUnlocked = true;
    animateToScrollTarget(target.offsetTop, 1120);
  });
});

// Navigation active state.
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const active = navLinks.find(a => a.getAttribute('href') === `#${entry.target.id}`);
    if (!active) return;
    navLinks.forEach(a => a.classList.remove('active'));
    active.classList.add('active');
  });
}, {rootMargin:'-35% 0px -55% 0px', threshold:0});
sections.forEach(section => observer.observe(section));

// Reveal sections as they enter the viewport.
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, {threshold:.14});
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// Problem section: use the supplied cinematic HoReCa video as the visual layer.
const problemVideo = document.getElementById('problemVideo');
if (problemVideo) {
  const tryPlayProblemVideo = () => {
    const play = problemVideo.play();
    if (play && typeof play.catch === 'function') play.catch(() => {});
  };
  tryPlayProblemVideo();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tryPlayProblemVideo();
  });
}

// --- Problem form delivery -------------------------------------------------
// Free, no-account delivery through FormSubmit, which forwards each submission to
// the inbox below. Swap PROBLEM_FORM_ENDPOINT for a Formspree endpoint
// (https://formspree.io/f/xxxxxxxx) if you prefer that service: both take the same
// JSON POST, so nothing else needs to change.
const PROBLEM_FORM_ENDPOINT = 'https://formsubmit.co/ajax/info@velocityforze.com';

const problemForm = document.getElementById('problemForm');
const problemInput = document.getElementById('problemInput');
const problemResponse = document.getElementById('problemResponse');
const problemHoney = document.getElementById('problemHoney');

function showProblemResponse(message, isError){
  problemResponse.textContent = message;
  problemResponse.classList.toggle('is-error', Boolean(isError));
  problemResponse.classList.remove('show');
  void problemResponse.offsetWidth;
  problemResponse.classList.add('show');
}

function resetProblemInput(){
  problemInput.value = '';
  problemPromptText?.classList.remove('is-hidden');
}

problemForm.addEventListener('submit', async event => {
  event.preventDefault();
  const value = problemInput.value.trim();
  if (!value) return;

  // Honeypot: only an automated client fills the hidden field. Thank it and drop the
  // message without touching the network, so the trap never looks broken to a bot.
  if (problemHoney && problemHoney.value) {
    problemHoney.value = '';
    showProblemResponse('Thanks. We\u2019ve received your problem and our team will get back to you.');
    resetProblemInput();
    return;
  }

  // Keep a copy on this device first, so a failed send never loses the message.
  const key = 'velocityForzeProblemQueries';
  let savedQueries = [];
  try { savedQueries = JSON.parse(localStorage.getItem(key) || '[]'); } catch (_) {}
  savedQueries.push({ query: value, savedAt: new Date().toISOString() });
  try { localStorage.setItem(key, JSON.stringify(savedQueries)); } catch (_) {}

  const submitButton = problemForm.querySelector('button');
  if (submitButton) submitButton.disabled = true;
  problemForm.classList.add('is-sending');

  try {
    const response = await fetch(PROBLEM_FORM_ENDPOINT, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
      body: JSON.stringify({
        problem: value,
        _honey: problemHoney ? problemHoney.value : '',
        page: location.href,
        submittedAt: new Date().toISOString(),
        _subject: 'New problem submitted from velocityforze.com',
        _template: 'table',
        _captcha: 'false'
      })
    });
    if (!response.ok) throw new Error('Form service responded ' + response.status);
    // FormSubmit answers 200 even when it refuses a submission (form not activated,
    // spam filter, invalid payload), so the body decides whether it really went out.
    let result = null;
    try { result = await response.json(); } catch (_) {}
    if (result && result.success === 'false') {
      throw new Error(result.message || 'Form service refused the submission');
    }
    showProblemResponse('Thanks. We’ve received your problem and our team will get back to you.');
    resetProblemInput();
  } catch (error) {
    console.error('Problem submission failed:', error);
    showProblemResponse('We could not send that just now. It is saved on this device — please email info@velocityforze.com so we do not miss it.', true);
  } finally {
    problemForm.classList.remove('is-sending');
    if (submitButton) submitButton.disabled = false;
  }
});

// Problem-section typography loop: animate the prompt inside the input dialog.
const problemPromptText = document.getElementById('problemPromptText');
const problemInputEl = document.getElementById('problemInput');
if (problemPromptText && problemInputEl) {
  // Typed characters go into their own text node, before the caret, so the caret keeps
  // its 1px box and the blink animation only affects the caret itself.
  const caret = problemPromptText.querySelector('.typing-caret');
  const promptTextNode = document.createTextNode('');
  if (caret) problemPromptText.insertBefore(promptTextNode, caret);
  else problemPromptText.appendChild(promptTextNode);
  const setPrompt = text => { promptTextNode.nodeValue = text; };

  const prompts = ['How can we help?'];
  let promptIndex = 0;
  let promptChar = 0;
  let deleting = false;

  const typePrompt = () => {
    if (document.activeElement === problemInputEl || problemInputEl.value) {
      setTimeout(typePrompt, 250);
      return;
    }
    const current = prompts[promptIndex];
    if (deleting) {
      if (promptChar > 0) {
        promptChar -= 1;
        setPrompt(current.slice(0, promptChar));
        setTimeout(typePrompt, 55);
      } else {
        deleting = false;
        promptIndex = (promptIndex + 1) % prompts.length;
        promptChar = 0;
        setTimeout(typePrompt, 420);
      }
    } else {
      const next = prompts[promptIndex];
      if (promptChar < next.length) {
        promptChar += 1;
        setPrompt(next.slice(0, promptChar));
        setTimeout(typePrompt, 72);
      } else {
        deleting = true;
        setTimeout(typePrompt, 1500);
      }
    }
  };

  problemInputEl.addEventListener('focus', () => problemPromptText.classList.add('is-hidden'));
  problemInputEl.addEventListener('input', () => {
    problemPromptText.classList.toggle('is-hidden', Boolean(problemInputEl.value));
  });
  problemInputEl.addEventListener('blur', () => {
    if (!problemInputEl.value) problemPromptText.classList.remove('is-hidden');
  });

  setTimeout(typePrompt, 1500);
}
