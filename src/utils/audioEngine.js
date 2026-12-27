const TOTAL_SOUNDS = 10;
const SOUND_URLS = Array.from({ length: TOTAL_SOUNDS }, (_, i) => `/sounds/${i + 1}.mp3`);

let soundDeck = [];
let lastSoundUrl = null;
let activeAudio = null;

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function nextSoundUrl() {
  if (soundDeck.length === 0) {
    soundDeck = shuffle(SOUND_URLS);
    if (soundDeck.length > 1 && soundDeck[0] === lastSoundUrl) {
      const swapIdx = Math.floor(Math.random() * (soundDeck.length - 1)) + 1;
      [soundDeck[0], soundDeck[swapIdx]] = [soundDeck[swapIdx], soundDeck[0]];
    }
  }
  const picked = soundDeck.shift();
  lastSoundUrl = picked;
  return picked;
}

export function playChaosSound({ muted = false, volume = 0.6 } = {}) {
  if (muted || volume <= 0) return;

  try {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    }
    const url = nextSoundUrl();
    const audio = new Audio(url);
    audio.volume = Math.max(0, Math.min(1, volume));
    activeAudio = audio;
    audio.play().catch(() => {
      // Ignore autoplay lock errors cleanly
    });
  } catch {
    // Audio API unavailable
  }
}

export function stopAllAudio() {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }
  stopSpeech();
}

export function isTtsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function stopSpeech() {
  if (isTtsSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function speakCaption(topText, bottomText, { muted = false, volume = 0.6, ttsEnabled = false, rotLevel = 0 } = {}) {
  if (muted || !ttsEnabled || volume <= 0 || !isTtsSupported()) return;

  const phrase = [topText, bottomText].filter(Boolean).join('. ').trim();
  if (!phrase) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(phrase.toLowerCase());
    utterance.volume = Math.max(0.1, Math.min(1, volume));
    // Subtly destabilize speech rate & pitch as brainrot escalates
    const rotFactor = Math.max(0, Math.min(1, rotLevel / 100));
    utterance.rate = Number((1.05 + rotFactor * 0.3).toFixed(2));
    utterance.pitch = Number((1.0 + (Math.random() - 0.45) * rotFactor * 0.7).toFixed(2));
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors cleanly
  }
}
