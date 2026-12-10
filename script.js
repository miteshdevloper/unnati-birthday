// Set an exact birthday here as YYYY-MM-DD (e.g. "2026-12-20").
// Leave blank to unlock at the next midnight in the visitor's local time.
const BIRTHDAY_DATE = "";
// For a shared midnight in India, keep this as Asia/Kolkata.
const TIME_ZONE = "Asia/Kolkata";

const gate = document.getElementById("gate");
const birthday = document.getElementById("birthday");
const pad = value => String(value).padStart(2, "0");
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const getZonedDate = now => Object.fromEntries(dateParts.formatToParts(now).filter(part => part.type !== "literal").map(part => [part.type, part.value]));
const zonedToday = getZonedDate(new Date());
const todayString = `${zonedToday.year}-${zonedToday.month}-${zonedToday.day}`;

// India is UTC+05:30 year-round. The gate is a visual surprise, not secure access control.
function indiaMidnight(dateString) {
  return Date.parse(`${dateString}T00:00:00+05:30`);
}

const nextDay = new Date(Date.parse(`${todayString}T00:00:00Z`) + 86400000);
const tomorrowIndia = `${nextDay.getUTCFullYear()}-${pad(nextDay.getUTCMonth() + 1)}-${pad(nextDay.getUTCDate())}`;
const storedTarget = localStorage.getItem("unnatiMidnight");
const targetDate = BIRTHDAY_DATE || storedTarget || tomorrowIndia;
if (!BIRTHDAY_DATE && !storedTarget) localStorage.setItem("unnatiMidnight", targetDate);
const target = indiaMidnight(targetDate);
let unlocked = false;
let toastTimer;
let motionReady = false;

function startMotion() {
  if (motionReady || !window.gsap || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  motionReady = true;
  if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  gsap.timeline({ defaults: { ease: "power3.out" } })
    .from(".hero-kicker", { y: 18, opacity: 0, duration: .45 })
    .from(".hero-overline", { y: 20, opacity: 0, duration: .45 }, "-=.2")
    .from(".hero-title .title-line", { y: 85, opacity: 0, rotation: -3, stagger: .12, duration: .9 }, "-=.22")
    .from(".hero-photo", { x: 135, y: 65, rotation: 19, scale: .8, opacity: 0, duration: 1.05 }, "-=.86")
    .from(".hero-photo-mini, .hero-sticker, .hero-doodle", { scale: .2, rotation: -30, opacity: 0, stagger: .1, ease: "back.out(2)", duration: .65 }, "-=.43");

  gsap.to(".hero-doodle", { y: -15, rotation: "+=8", duration: 2.6, repeat: -1, yoyo: true, ease: "sine.inOut", stagger: .35 });
  gsap.to(".gift-box", { y: -10, duration: 1.8, repeat: -1, yoyo: true, ease: "sine.inOut" });
  if (window.ScrollTrigger) {
    gsap.utils.toArray(".lore-heading, .trait, .photo-feature-grid, .dossier-intro, .dossier-row, .gift-copy, .gift-stage, .letter-copy, .envelope-stage, .final-section h2").forEach((element, index) => {
      gsap.from(element, {
        scrollTrigger: { trigger: element, start: "top 92%", once: true },
        y: 32, opacity: 0, scale: .97, duration: .68,
        delay: index % 4 * .045, ease: "power2.out"
      });
    });
    ScrollTrigger.refresh();
  }
  document.querySelectorAll(".trait").forEach(card => {
    card.addEventListener("pointerenter", () => gsap.to(card, { y: -6, duration: .25, ease: "power2.out", overwrite: true }));
    card.addEventListener("pointerleave", () => gsap.to(card, { y: 0, duration: .3, ease: "power2.out", overwrite: true }));
  });
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  birthday.removeAttribute("inert");
  birthday.removeAttribute("aria-hidden");
  document.body.classList.add("unlocked");
  gate.classList.add("opening");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) gate.style.display = "none";
  setTimeout(startMotion, reduced ? 0 : 380);
  setTimeout(() => { gate.style.display = "none"; launchConfetti(); }, reduced ? 0 : 1250);
}

function tick() {
  if (location.hash === "#preview") { unlock(); return; }
  const now = Date.now();
  document.getElementById("localClock").textContent = `${clock.format(now)} IST`;
  const remaining = Math.max(0, target - now);
  if (remaining === 0) { unlock(); return; }
  const seconds = Math.floor(remaining / 1000);
  document.getElementById("days").textContent = pad(Math.floor(seconds / 86400));
  document.getElementById("hours").textContent = pad(Math.floor(seconds % 86400 / 3600));
  document.getElementById("minutes").textContent = pad(Math.floor(seconds % 3600 / 60));
  document.getElementById("seconds").textContent = pad(seconds % 60);
}
tick();
setInterval(tick, 250);
document.addEventListener("visibilitychange", tick);

const canvas = document.getElementById("confetti");
const ctx = canvas.getContext("2d");
let particles = [];
let animationId;
function launchConfetti() {
  playSound("confetti");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !ctx) return;
  cancelAnimationFrame(animationId);
  canvas.width = innerWidth * Math.min(devicePixelRatio, 2);
  canvas.height = innerHeight * Math.min(devicePixelRatio, 2);
  ctx.setTransform(canvas.width / innerWidth, 0, 0, canvas.height / innerHeight, 0, 0);
  const colors = ["#f96cae", "#d7bef8", "#c9f5d8", "#fff0b6", "#ffffff"];
  particles = Array.from({ length: 170 }, () => ({
    x: Math.random() * innerWidth, y: -Math.random() * innerHeight,
    vx: (Math.random() - .5) * 4, vy: 2 + Math.random() * 4,
    size: 4 + Math.random() * 8, rotation: Math.random() * 6,
    spin: (Math.random() - .5) * .16, color: colors[Math.floor(Math.random() * colors.length)]
  }));
  let frames = 0;
  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    particles.forEach(p => {
      p.x += p.vx + Math.sin(frames * .025 + p.rotation) * .55;
      p.y += p.vy; p.rotation += p.spin;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rotation);
      ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * .55);
      ctx.restore();
    });
    if (++frames < 260) animationId = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  draw();
}
document.getElementById("replayConfetti").addEventListener("click", launchConfetti);

const giftButton = document.getElementById("openGift");
const giftSurprise = document.getElementById("giftSurprise");
giftButton.addEventListener("click", () => {
  playSound("pop");
  if (!giftSurprise.hidden) {
    giftSurprise.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
    return;
  }
  giftButton.setAttribute("aria-expanded", "true");
  giftButton.disabled = true;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const box = document.querySelector(".gift-box");
  const revealGift = () => {
    playSound("teddy");
    giftSurprise.hidden = false;
    giftButton.disabled = false;
    giftButton.querySelector("span").textContent = "♡";
    giftButton.firstChild.textContent = "YOUR PRESENT IS OPEN ";
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    if (!reduced && window.gsap) {
      gsap.from(".teddy-card", { y: 45, scale: .84, opacity: 0, duration: .78, ease: "back.out(1.5)" });
      gsap.from(".teddy-card img", { rotation: -15, scale: .6, duration: .8, delay: .1, ease: "back.out(2)" });
    }
    giftSurprise.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "center" });
    giftSurprise.focus({ preventScroll: true });
    launchConfetti();
  };
  if (!reduced && window.gsap) {
    gsap.killTweensOf(box);
    gsap.timeline({ onComplete: revealGift })
      .to(box, { y: -18, rotation: -14, duration: .16, ease: "power2.in" })
      .to(box, { y: 0, rotation: 0, duration: .32, ease: "back.out(2)" })
      .to(".gift-lid", { y: -125, x: -58, rotation: -24, duration: .58, ease: "power3.out" }, "-=.07")
      .to(box, { scale: 1.1, duration: .34, ease: "back.out(2)" }, "-=.35");
  } else {
    box.classList.add("is-open");
    setTimeout(revealGift, reduced ? 0 : 600);
  }
});

const letter = document.getElementById("letterMessage");
const letterButton = document.getElementById("openLetter");
const closeLetter = document.getElementById("closeLetter");
function closeMessage() {
  playSound("paper");
  letter.hidden = true;
  document.body.style.overflow = "";
  document.getElementById("envelope").classList.remove("is-open");
  letterButton.setAttribute("aria-expanded", "false");
  letterButton.focus();
}
letterButton.addEventListener("click", () => {
  playSound("letter");
  document.getElementById("envelope").classList.add("is-open");
  letterButton.setAttribute("aria-expanded", "true");
  setTimeout(() => {
    letter.hidden = false;
    document.body.style.overflow = "hidden";
    closeLetter.focus();
  }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650);
});
closeLetter.addEventListener("click", closeMessage);
letter.addEventListener("click", event => { if (event.target === letter) closeMessage(); });
document.addEventListener("keydown", event => { if (event.key === "Escape" && !letter.hidden) closeMessage(); });

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 4000);
}

// Easter egg: click the star in the U✳C logo three times.
let starClicks = 0;
document.querySelector(".wordmark").addEventListener("click", event => {
  if (event.target.tagName !== "SPAN") return;
  event.preventDefault();
  if (++starClicks >= 3) {
    playSound("secret");
    starClicks = 0;
    showToast("SECRET UNLOCKED: Unnati's official superpower is making everyone feel included. ♡");
    launchConfetti();
  } else { playSound("twinkle"); showToast("Hmm... that star looks suspicious. Try again ✳"); }
});

// Tiny self-contained soundtrack and sound effects. Audio only starts after a tap.
let audioContext;
let soundOn = false;
let soundtrack;
let musicStep = 0;
let output;
const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46, 659.25, 783.99, 1046.5, 783.99, 698.46, 587.33, 523.25, null];
function initAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return false;
  audioContext ||= new Context();
  if (!output) {
    output = audioContext.createGain();
    output.gain.value = .37;
    output.connect(audioContext.destination);
  }
  audioContext.resume();
  return true;
}
function note(frequency, when = 0, length = .23, volume = .12, type = "sine") {
  if (!soundOn || !audioContext || !frequency) return;
  const at = audioContext.currentTime + when;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, at);
  osc.connect(gain); gain.connect(output);
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + .018);
  gain.gain.exponentialRampToValueAtTime(.0001, at + length);
  osc.start(at); osc.stop(at + length + .015);
}
function playSound(kind) {
  if (!soundOn || document.hidden) return;
  if (kind === "twinkle") [1046, 1318, 1568].forEach((n, i) => note(n, i * .075, .28, .075));
  if (kind === "pop") { note(392, 0, .15, .18, "triangle"); note(784, .075, .22, .15); }
  if (kind === "letter") [523, 659, 784, 1046].forEach((n, i) => note(n, i * .095, .4, .11, "triangle"));
  if (kind === "paper") note(440, 0, .12, .065, "triangle");
  if (kind === "teddy") [659, 784, 1046, 1175, 1318].forEach((n, i) => {
    note(n, i * .13, .38, .15, "triangle");
    note(n / 2, i * .13, .3, .04);
  });
  if (kind === "secret") [523, 659, 784, 1046, 1318, 1568].forEach((n, i) => note(n, i * .075, .36, .12));
  if (kind === "confetti") [1046, 1568, 1318, 2093, 1568].forEach((n, i) => note(n, i * .055, .32, .07));
}
function startSoundtrack() {
  clearInterval(soundtrack);
  soundtrack = setInterval(() => {
    if (!soundOn || document.hidden || !unlocked) return;
    const n = melody[musicStep++ % melody.length];
    if (n) {
      note(n, 0, .33, .033, "sine");
      if (musicStep % 4 === 1) note(n / 2, 0, .62, .018, "triangle");
    }
  }, 340);
}
const soundButton = document.getElementById("soundToggle");
soundButton.addEventListener("click", () => {
  if (!soundOn && !initAudio()) return;
  soundOn = !soundOn;
  soundButton.setAttribute("aria-pressed", String(soundOn));
  soundButton.setAttribute("aria-label", soundOn ? "Turn sound off" : "Turn sound on");
  soundButton.innerHTML = `<span class="sound-icon" aria-hidden="true">♪</span> SOUND ${soundOn ? "OFF" : "ON"}`;
  if (soundOn) { playSound("secret"); startSoundtrack(); }
  else { clearInterval(soundtrack); audioContext.suspend(); }
});
document.querySelectorAll(".button-primary, .round-arrow, .trait").forEach(element => {
  element.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") playSound("twinkle"); });
});
