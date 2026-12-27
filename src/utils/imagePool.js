const TOTAL_LOCAL_IMAGES = 20;

const LOCAL_IMAGES = Array.from({ length: TOTAL_LOCAL_IMAGES }, (_, idx) => {
  const num = idx + 1;
  return {
    src: `/memes/${num}.jpg`,
    key: `local:${num}`,
    sourceType: 'local',
    label: `LOCAL_${String(num).padStart(2, '0')}.JPG`,
  };
});

let localDeck = [];
let lastLocalKey = null;

let uploadedImages = [];
let uploadIndex = 0;

let onlineTemplates = [];
let onlineDeck = [];
let onlineFetchPromise = null;
let onlineFetchFailed = false;

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function nextFromLocalDeck(excludeKey = null) {
  if (localDeck.length === 0) {
    localDeck = shuffle(LOCAL_IMAGES);
    if (localDeck.length > 1 && (localDeck[0].key === lastLocalKey || localDeck[0].key === excludeKey)) {
      const swapIdx = Math.floor(Math.random() * (localDeck.length - 1)) + 1;
      [localDeck[0], localDeck[swapIdx]] = [localDeck[swapIdx], localDeck[0]];
    }
  }
  const picked = localDeck.shift();
  lastLocalKey = picked.key;
  return picked;
}

function nextFromOnlineDeck() {
  if (onlineTemplates.length === 0) return null;
  if (onlineDeck.length === 0) {
    onlineDeck = shuffle(onlineTemplates);
  }
  return onlineDeck.shift();
}

export async function preloadOnlineTemplates() {
  if (onlineTemplates.length > 0) return { ok: true, count: onlineTemplates.length };
  if (onlineFetchPromise) return onlineFetchPromise;

  onlineFetchPromise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    try {
      const response = await fetch('https://api.imgflip.com/get_memes', {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      const memes = json?.data?.memes || [];

      const filtered = memes
        .filter((m) => m.url && m.width >= 250 && m.height >= 250)
        .slice(0, 60)
        .map((m) => ({
          src: m.url,
          key: `imgflip:${m.id}`,
          sourceType: 'online',
          label: (m.name || 'ONLINE MEME').toUpperCase().slice(0, 26),
        }));

      if (filtered.length === 0) {
        throw new Error('No templates returned');
      }

      onlineTemplates = filtered;
      onlineDeck = shuffle(onlineTemplates);
      onlineFetchFailed = false;
      return { ok: true, count: onlineTemplates.length };
    } catch (err) {
      onlineFetchFailed = true;
      return { ok: false, error: err?.message || 'Failed to fetch online templates' };
    } finally {
      clearTimeout(timer);
      onlineFetchPromise = null;
    }
  })();

  return onlineFetchPromise;
}

export function getNextImage({ onlineEnabled = false } = {}) {
  // Prioritize user uploads occasionally so custom photos keep showing up
  if (uploadedImages.length > 0 && Math.random() < 0.35) {
    const item = uploadedImages[uploadIndex % uploadedImages.length];
    uploadIndex += 1;
    return item;
  }

  // Mix online templates (65%) with local deck (35%) when enabled and loaded
  if (onlineEnabled && !onlineFetchFailed && onlineTemplates.length > 0 && Math.random() < 0.65) {
    const onlineItem = nextFromOnlineDeck();
    if (onlineItem) return onlineItem;
  }

  return nextFromLocalDeck();
}

export function getRandomLocalFallback(excludeSrc = '') {
  const candidates = LOCAL_IMAGES.filter((img) => img.src !== excludeSrc);
  const pool = candidates.length > 0 ? candidates : LOCAL_IMAGES;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function resizeImageFileToDataUrl(file, maxDimension = 720) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read uploaded image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode uploaded image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        const id = `upload:${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const entry = {
          src: dataUrl,
          key: id,
          sourceType: 'upload',
          label: (file.name || 'CUSTOM_UPLOAD').toUpperCase().slice(0, 24),
        };
        uploadedImages = [entry, ...uploadedImages].slice(0, 20);
        resolve(entry);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function getUploadedCount() {
  return uploadedImages.length;
}
