(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sections = [...document.querySelectorAll(".game-section")];
  const navLinks = [...document.querySelectorAll(".hud-links a")];
  const scoreElement = document.getElementById("score");
  const progressElement = document.getElementById("progress");
  const discovered = new Set();
  let score = 0;

  function playBlip(frequency = 420) {
    if (document.getElementById("sound-toggle").getAttribute("aria-pressed") !== "true") {
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }

    const context = playBlip.context || new AudioContextClass();
    playBlip.context = context;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    gain.gain.setValueAtTime(0.045, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.08);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.08);
  }

  function setPressed(button, pressed, onText, offText) {
    button.setAttribute("aria-pressed", String(pressed));
    button.textContent = pressed ? onText : offText;
  }

  function markSection(section) {
    if (!section || discovered.has(section.id)) {
      return;
    }

    discovered.add(section.id);
    score += 100;
    scoreElement.textContent = String(score).padStart(6, "0");
    progressElement.textContent = `${discovered.size}/${sections.length}`;
  }

  function activateNav(sectionId) {
    navLinks.forEach((link) => {
      const active = link.getAttribute("href") === `#${sectionId}`;
      if (active) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        markSection(entry.target);
        activateNav(entry.target.id);
      }
    });
  }, { threshold: 0.35 });

  sections.forEach((section) => sectionObserver.observe(section));

  document.getElementById("press-start").addEventListener("click", () => {
    playBlip(520);
    document.getElementById("stats").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  });

  const crtToggle = document.getElementById("crt-toggle");
  crtToggle.addEventListener("click", () => {
    const enabled = crtToggle.getAttribute("aria-pressed") !== "true";
    document.body.classList.toggle("crt-off", !enabled);
    setPressed(crtToggle, enabled, "CRT ON", "CRT OFF");
    crtToggle.setAttribute("aria-label", enabled ? "Turn CRT effect off" : "Turn CRT effect on");
    playBlip(360);
  });

  const soundToggle = document.getElementById("sound-toggle");
  soundToggle.addEventListener("click", () => {
    const enabled = soundToggle.getAttribute("aria-pressed") !== "true";
    setPressed(soundToggle, enabled, "SOUND ON", "SOUND OFF");
    soundToggle.setAttribute("aria-label", enabled ? "Turn sound off" : "Turn sound on");
    if (enabled) {
      playBlip(480);
    }
  });

  const resumeToggle = document.getElementById("resume-toggle");
  resumeToggle.addEventListener("click", () => {
    const enabled = resumeToggle.getAttribute("aria-pressed") !== "true";
    document.body.classList.toggle("resume-view", enabled);
    setPressed(resumeToggle, enabled, "GAME VIEW", "CLASSIC VIEW");
    resumeToggle.setAttribute("aria-label", enabled ? "Switch to game view" : "Switch to Classic Resume View");
    playBlip(300);
  });

  document.querySelectorAll("button, a, summary").forEach((control) => {
    control.addEventListener("click", () => playBlip());
  });

  const typewriterElements = [...document.querySelectorAll(".typewriter")];
  const skipButton = document.getElementById("skip-typewriter");
  let typeTimer;

  function finishTypewriter() {
    window.clearTimeout(typeTimer);
    typewriterElements.forEach((element) => {
      element.textContent = element.dataset.text;
    });
    skipButton.hidden = true;
  }

  function typeNext(elementIndex = 0, characterIndex = 0) {
    if (elementIndex >= typewriterElements.length) {
      skipButton.hidden = true;
      return;
    }

    const element = typewriterElements[elementIndex];
    const text = element.dataset.text;
    element.textContent = text.slice(0, characterIndex + 1);

    if (characterIndex + 1 < text.length) {
      typeTimer = window.setTimeout(() => typeNext(elementIndex, characterIndex + 1), 12);
    } else {
      typeTimer = window.setTimeout(() => typeNext(elementIndex + 1), 180);
    }
  }

  if (reduceMotion) {
    finishTypewriter();
  } else {
    typewriterElements.forEach((element) => {
      element.textContent = "";
    });
    typeNext();
  }

  skipButton.addEventListener("click", () => {
    finishTypewriter();
    playBlip(600);
  });

  function currentSectionIndex() {
    const focusedSection = document.activeElement.closest(".game-section");
    if (focusedSection) {
      return sections.findIndex((section) => section.id === focusedSection.id);
    }

    let closestIndex = 0;
    let closestDistance = Infinity;
    sections.forEach((section, index) => {
      const distance = Math.abs(section.getBoundingClientRect().top);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });
    return closestIndex;
  }

  function moveSection(direction) {
    const nextIndex = Math.max(0, Math.min(sections.length - 1, currentSectionIndex() + direction));
    sections[nextIndex].scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    sections[nextIndex].focus({ preventScroll: true });
  }

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const key = event.key.toLowerCase();
    if (["arrowdown", "arrowright", "s", "d"].includes(key)) {
      event.preventDefault();
      moveSection(1);
    } else if (["arrowup", "arrowleft", "w", "a"].includes(key)) {
      event.preventDefault();
      moveSection(-1);
    }
  });

  const konami = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  let konamiIndex = 0;

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    konamiIndex = key === konami[konamiIndex] ? konamiIndex + 1 : 0;

    if (konamiIndex === konami.length) {
      konamiIndex = 0;
      const message = document.getElementById("cheat-message");
      message.classList.add("show");
      window.setTimeout(() => message.classList.remove("show"), 1800);
      playBlip(760);
    }
  });
})();
