export const ROT_TIERS = [
  { id: 'normie', min: 0, label: 'NORMIE', color: '#39ff14', subtitle: 'NEURAL INTEGRITY NOMINAL' },
  { id: 'online', min: 20, label: 'CHRONICALLY ONLINE', color: '#00f0ff', subtitle: 'DOPAMINE RECEPTORS WARMING' },
  { id: 'terminal', min: 40, label: 'TERMINAL ROT', color: '#ffb000', subtitle: 'SYNAPTIC CORRUPTION DETECTED' },
  { id: 'lobotomy', min: 65, label: 'LOBOTOMY CORE', color: '#ff00aa', subtitle: 'CRITICAL CORTEX MELTDOWN' },
  { id: 'singularity', min: 85, label: 'SINGULARITY', color: '#ff2a55', subtitle: 'NO THOUGHTS // ONLY STATIC' },
];

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function getRotTier(rotLevel) {
  let active = ROT_TIERS[0];
  for (const tier of ROT_TIERS) {
    if (rotLevel >= tier.min) {
      active = tier;
    }
  }
  return active;
}

export function computeRotMetrics(scrolledCount, manualChaos = null) {
  const autoRot = clamp(Math.round(scrolledCount * 7.5), 0, 100);
  const rotLevel = manualChaos !== null ? clamp(Math.round(manualChaos), 0, 100) : autoRot;
  const iq = Math.max(-42, 120 - scrolledCount * 7);
  const tier = getRotTier(rotLevel);

  return {
    rotLevel,
    autoRot,
    iq,
    tier,
  };
}

export function generateEffectsForRot(rotLevel) {
  const r = clamp(rotLevel, 0, 100);

  const deepFry =
    r < 12 ? 0 : clamp(Math.round(r * (0.45 + Math.random() * 0.55)), 0, 100);
  const rgbSplit =
    r < 25 ? 0 : clamp(Math.round((r - 18) * (0.35 + Math.random() * 0.65)), 0, 100);
  const pixelate =
    r < 42 ? 0 : clamp(Math.round((r - 32) * (0.28 + Math.random() * 0.6)), 0, 100);
  const scanlines = clamp(Math.round(14 + r * 0.62), 0, 100);
  const font = Math.random() < 0.58 ? 'Anton' : 'VT323';

  return {
    deepFry,
    rgbSplit,
    pixelate,
    scanlines,
    font,
  };
}

export function pickChaosClass(rotLevel) {
  if (rotLevel < 20) return '';
  if (rotLevel < 45) {
    const pool = ['', '', 'chaos-border', 'chaos-chromatic'];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (rotLevel < 75) {
    const pool = ['', 'chaos-border', 'chaos-chromatic', 'chaos-shake', 'chaos-rainbow'];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const pool = ['chaos-shake', 'chaos-rainbow', 'chaos-glitch', 'chaos-chromatic', 'chaos-border'];
  return pool[Math.floor(Math.random() * pool.length)];
}
