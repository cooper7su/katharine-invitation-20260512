const selectedChoices = new Set();

const choiceSummary = document.querySelector("[data-summary-choice]");
const timeSummary = document.querySelector("[data-summary-time]");
const output = document.querySelector("[data-response-output]");
const dateInput = document.querySelector("[data-date-input]");
const timeInput = document.querySelector("[data-time-input]");
const vibeInput = document.querySelector("[data-vibe-input]");
const soundButton = document.querySelector("[data-sound-toggle]");
const soundLabel = document.querySelector("[data-sound-label]");

let audioContext;
let musicTimer;
let isPlaying = false;

function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${month}/${day}/${year}`;
}

function getAdventureText() {
  if (selectedChoices.size === 0) {
    return "Awaiting your selection";
  }

  return Array.from(selectedChoices).join(" + ");
}

function getTimeText() {
  const dateText = formatDate(dateInput.value);
  const timeText = timeInput.value;
  const vibeText = vibeInput.value;

  if (!dateText && !timeText) {
    return `${vibeText}, chosen by you`;
  }

  return [dateText, timeText, vibeText].filter(Boolean).join(" / ");
}

function updateSummary() {
  choiceSummary.textContent = getAdventureText();
  timeSummary.textContent = getTimeText();
}

function setMinimumDate() {
  const today = new Date();
  const offset = today.getTimezoneOffset();
  const localDate = new Date(today.getTime() - offset * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  dateInput.min = localDate;
}

function buildAcceptMessage(extraCharm = false) {
  const adventure = getAdventureText();
  const time = getTimeText();
  const charmLine = extraCharm
    ? "Additional charm requested. The host has been notified to raise the standard."
    : "Invitation accepted. The host may now behave like this matters, because it does.";

  return [
    charmLine,
    "",
    `Guest of honor: Katharine`,
    `Chosen adventure: ${adventure}`,
    `Chosen time: ${time}`,
    "",
    "Prepared by Cooper."
  ].join("\n");
}

async function showResponse(extraCharm = false) {
  const message = buildAcceptMessage(extraCharm);
  output.hidden = false;
  output.textContent = message;

  try {
    await navigator.clipboard.writeText(message);
    output.textContent = `${message}\n\nCopied for sending.`;
  } catch {
    output.textContent = message;
  }
}

function playNote(frequency, startTime, duration, gainValue) {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  filter.type = "lowpass";
  filter.frequency.value = 900;
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(gainValue, startTime + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.04);
}

function scheduleChord() {
  if (!audioContext) return;

  const now = audioContext.currentTime;
  const progressions = [
    [196, 246.94, 293.66],
    [174.61, 220, 261.63],
    [164.81, 196, 246.94],
    [185, 233.08, 277.18]
  ];
  const chord = progressions[Math.floor(Math.random() * progressions.length)];

  chord.forEach((frequency, index) => {
    playNote(frequency, now + index * 0.04, 3.2, 0.018);
  });
}

async function toggleSound() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;

    if (!AudioCtor) {
      soundLabel.textContent = "No audio";
      return;
    }

    audioContext = new AudioCtor();
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  if (isPlaying) {
    clearInterval(musicTimer);
    musicTimer = undefined;
    isPlaying = false;
    soundButton.classList.remove("is-playing");
    soundLabel.textContent = "Sound";
    return;
  }

  scheduleChord();
  musicTimer = setInterval(scheduleChord, 3600);
  isPlaying = true;
  soundButton.classList.add("is-playing");
  soundLabel.textContent = "Vibe on";
}

function attachChoiceHandlers() {
  document.querySelectorAll("[data-choice]").forEach((card) => {
    card.addEventListener("click", () => {
      const choice = card.dataset.choice;

      if (choice === "Surprise Plan") {
        selectedChoices.clear();
        document.querySelectorAll("[data-choice]").forEach((item) => {
          item.classList.remove("is-selected");
        });
      }

      if (selectedChoices.has(choice)) {
        selectedChoices.delete(choice);
        card.classList.remove("is-selected");
      } else {
        selectedChoices.add(choice);
        card.classList.add("is-selected");
      }

      updateSummary();
    });
  });
}

function attachRevealObserver() {
  const revealBlock = document.querySelector(".reveal-lines");

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        revealBlock.classList.add("is-visible");
        observer.disconnect();
      }
    },
    { threshold: 0.32 }
  );

  observer.observe(revealBlock);
}

function attachSecret() {
  const button = document.querySelector("[data-secret-button]");
  const copy = document.querySelector("[data-secret-copy]");

  button.addEventListener("click", () => {
    copy.hidden = false;
    button.textContent = "Clause Revealed";
  });
}

function attachActions() {
  document.querySelector("[data-accept-button]").addEventListener("click", () => {
    showResponse(false);
  });

  document.querySelector("[data-charm-button]").addEventListener("click", () => {
    showResponse(true);
  });

  [dateInput, timeInput, vibeInput].forEach((input) => {
    input.addEventListener("input", updateSummary);
  });

  soundButton.addEventListener("click", toggleSound);
}

setMinimumDate();
attachChoiceHandlers();
attachRevealObserver();
attachSecret();
attachActions();
updateSummary();
