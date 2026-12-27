const VAULT_KEY = 'brainrot_vault_v1';
const PREFS_KEY = 'brainrot_prefs_v1';

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getDefaultPrefs() {
  return {
    muted: false,
    volume: 0.55,
    ttsEnabled: false,
    safeMode: prefersReducedMotion(),
    onlineTemplates: false,
    instantMode: false,
  };
}

export function loadPrefs() {
  const defaults = getDefaultPrefs();
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : defaults.volume,
    };
  } catch {
    return defaults;
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage write failures for preferences
  }
}

export function loadVault() {
  try {
    const raw = localStorage.getItem(VAULT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function serializeMemeForVault(meme) {
  return {
    id: meme.id,
    image: meme.image,
    imageKey: meme.imageKey,
    sourceType: meme.sourceType || 'local',
    label: meme.label || 'MEME',
    topText: meme.topText || '',
    bottomText: meme.bottomText || '',
    effects: meme.effects || { deepFry: 0, rgbSplit: 0, pixelate: 0, scanlines: 20, font: 'Anton' },
    rotLevel: meme.rotLevel ?? 0,
    source: meme.source || 'warmup',
    description: meme.description || '',
    savedAt: meme.savedAt || Date.now(),
  };
}

export function saveVaultList(items) {
  const clean = items.map(serializeMemeForVault);
  try {
    localStorage.setItem(VAULT_KEY, JSON.stringify(clean));
    return { ok: true, items: clean };
  } catch {
    // Quota exceeded (e.g., multiple large user uploads): trim oldest entries until it fits
    const trimmed = [...clean];
    while (trimmed.length > 1) {
      trimmed.pop();
      try {
        localStorage.setItem(VAULT_KEY, JSON.stringify(trimmed));
        return { ok: true, trimmed: true, items: trimmed };
      } catch {
        // continue trimming
      }
    }
    return { ok: false, reason: 'quota', items: loadVault() };
  }
}
