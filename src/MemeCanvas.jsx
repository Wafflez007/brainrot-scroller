import { useRef, useEffect, useState } from 'react';
import { getRandomLocalFallback } from './utils/imagePool';

const CANVAS_SIZE = 600;
const DEFAULT_EFFECTS = {
  deepFry: 0,
  rgbSplit: 0,
  pixelate: 0,
  scanlines: 18,
  font: 'Anton',
};

function computeWrappedLines(ctx, text, maxWidth) {
  if (!text) return [];
  const rawWords = text.toUpperCase().trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let currentLine = '';

  const pushWord = (word) => {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      currentLine = candidate;
      return;
    }
    if (currentLine) {
      lines.push(currentLine);
      currentLine = '';
    }
    // Break overly long single words cleanly
    if (ctx.measureText(word).width > maxWidth) {
      let chunk = '';
      for (const ch of word) {
        if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      currentLine = chunk;
    } else {
      currentLine = word;
    }
  };

  for (const word of rawWords) {
    pushWord(word);
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

function drawMemeCaption(ctx, text, { y, maxWidth, isBottom, fontFamily, baseSize, deepFry }) {
  if (!text || !text.trim()) return;

  let fontSize = baseSize;
  let lines = [];

  // Shrink font smoothly if caption is long so top & bottom never collide
  for (let attempt = 0; attempt < 5; attempt++) {
    ctx.font =
      fontFamily === 'VT323'
        ? `${fontSize}px "VT323", "Courier New", monospace`
        : `${fontSize}px "Anton", Impact, "Arial Black", sans-serif`;
    lines = computeWrappedLines(ctx, text, maxWidth);
    if (lines.length <= 3 || fontSize <= 28) break;
    fontSize -= 6;
  }

  const lineHeight = fontSize * (fontFamily === 'VT323' ? 0.98 : 1.12);
  const startY = isBottom ? y - (lines.length - 1) * lineHeight : y;

  ctx.textAlign = 'center';
  ctx.textBaseline = isBottom ? 'bottom' : 'top';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(6, Math.round(fontSize * 0.16));
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = deepFry > 65 ? '#fff7c2' : '#ffffff';

  lines.forEach((line, i) => {
    const drawY = startY + i * lineHeight;
    ctx.strokeText(line, CANVAS_SIZE / 2, drawY);
    ctx.fillText(line, CANVAS_SIZE / 2, drawY);
  });
}

function applyRgbSplit(ctx, amount) {
  const shift = Math.round((amount / 100) * 14);
  if (shift < 1) return;

  const imageData = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  const src = imageData.data;
  const out = new Uint8ClampedArray(src);

  for (let y = 0; y < CANVAS_SIZE; y++) {
    const rowOffset = y * CANVAS_SIZE;
    for (let x = 0; x < CANVAS_SIZE; x++) {
      const idx = (rowOffset + x) * 4;
      const rX = Math.min(CANVAS_SIZE - 1, x + shift);
      const bX = Math.max(0, x - shift);
      out[idx] = src[(rowOffset + rX) * 4]; // R shifted
      out[idx + 2] = src[(rowOffset + bX) * 4 + 2]; // B shifted
    }
  }

  imageData.data.set(out);
  ctx.putImageData(imageData, 0, 0);
}

function applyScanlines(ctx, amount) {
  if (amount <= 0) return;
  const alpha = Math.min(0.4, (amount / 100) * 0.36);
  ctx.fillStyle = `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
  for (let y = 0; y < CANVAS_SIZE; y += 4) {
    ctx.fillRect(0, y, CANVAS_SIZE, 2);
  }
}

const MemeCanvas = ({
  imageSrc,
  topText,
  bottomText,
  effects = DEFAULT_EFFECTS,
  onRendered,
  onFallbackImage,
  className = '',
  alt = 'Generated Brainrot Meme',
}) => {
  const canvasRef = useRef(null);
  const onRenderedRef = useRef(onRendered);
  const onFallbackRef = useRef(onFallbackImage);
  const [dataUrl, setDataUrl] = useState('');
  const [isRendering, setIsRendering] = useState(true);

  useEffect(() => {
    onRenderedRef.current = onRendered;
    onFallbackRef.current = onFallbackImage;
  }, [onRendered, onFallbackImage]);

  const deepFry = effects?.deepFry ?? 0;
  const rgbSplit = effects?.rgbSplit ?? 0;
  const pixelate = effects?.pixelate ?? 0;
  const scanlines = effects?.scanlines ?? 18;
  const fontFamily = effects?.font || 'Anton';

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const renderSource = (srcToLoad, allowFallback) => {
      const img = new Image();
      if (!srcToLoad.startsWith('data:') && !srcToLoad.startsWith('/')) {
        img.crossOrigin = 'anonymous';
      }

      const fallbackNow = () => {
        if (cancelled) return;
        if (allowFallback) {
          const fallback = getRandomLocalFallback(srcToLoad);
          onFallbackRef.current?.(fallback);
          renderSource(fallback.src, false);
        } else {
          setIsRendering(false);
        }
      };

      img.onerror = fallbackNow;

      img.onload = async () => {
        if (cancelled) return;
        try {
          if (document.fonts && document.fonts.ready) {
            await document.fonts.ready;
          }
        } catch {
          // Proceed with fallback fonts
        }
        if (cancelled) return;

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        canvas.width = CANVAS_SIZE;
        canvas.height = CANVAS_SIZE;

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

        // Object-fit: cover center crop
        const scale = Math.max(CANVAS_SIZE / img.width, CANVAS_SIZE / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const offsetX = (CANVAS_SIZE - drawW) / 2;
        const offsetY = (CANVAS_SIZE - drawH) / 2;

        // 1. Deep-fry filter string (contrast + saturation + slight warmth)
        if (deepFry > 0) {
          const contrast = 100 + Math.round(deepFry * 1.45);
          const saturate = 100 + Math.round(deepFry * 2.1);
          const brightness = 100 + Math.round(deepFry * 0.12);
          ctx.filter = `contrast(${contrast}%) saturate(${saturate}%) brightness(${brightness}%)`;
        } else {
          ctx.filter = 'none';
        }

        // 2. Pixelation / JPEG crust simulation
        if (pixelate > 0) {
          const block = Math.max(2, Math.round(2 + (pixelate / 100) * 14));
          const tinySize = Math.max(28, Math.floor(CANVAS_SIZE / block));
          const offscreen = document.createElement('canvas');
          offscreen.width = tinySize;
          offscreen.height = tinySize;
          const offCtx = offscreen.getContext('2d');
          const tinyScale = tinySize / CANVAS_SIZE;
          offCtx.drawImage(
            img,
            offsetX * tinyScale,
            offsetY * tinyScale,
            drawW * tinyScale,
            drawH * tinyScale
          );
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(offscreen, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
          ctx.imageSmoothingEnabled = true;
        } else {
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        }

        ctx.filter = 'none';

        // Warm deep-fry burn vignette
        if (deepFry > 35) {
          const glowAlpha = Math.min(0.28, ((deepFry - 35) / 65) * 0.28);
          ctx.save();
          ctx.globalCompositeOperation = 'overlay';
          ctx.fillStyle = `rgba(255, 110, 0, ${glowAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
          ctx.restore();
        }

        // 3. RGB Chromatic Aberration Split (also tests CORS cleanliness)
        try {
          if (rgbSplit > 0) {
            applyRgbSplit(ctx, rgbSplit);
          }

          // 4. CRT Scanlines
          if (scanlines > 0) {
            applyScanlines(ctx, scanlines);
          }

          // 5. Captions
          const maxWidth = CANVAS_SIZE * 0.9;
          const baseSize = fontFamily === 'VT323' ? 62 : 52;
          drawMemeCaption(ctx, topText, {
            y: 22,
            maxWidth,
            isBottom: false,
            fontFamily,
            baseSize,
            deepFry,
          });
          drawMemeCaption(ctx, bottomText, {
            y: CANVAS_SIZE - 22,
            maxWidth,
            isBottom: true,
            fontFamily,
            baseSize,
            deepFry,
          });

          const url = canvas.toDataURL('image/png');
          if (!cancelled) {
            setDataUrl(url);
            setIsRendering(false);
            onRenderedRef.current?.(url);
          }
        } catch {
          // Tainted canvas (CORS blocked on external image) -> cleanly fall back to local asset
          fallbackNow();
        }
      };

      img.src = srcToLoad || getRandomLocalFallback().src;
    };

    renderSource(imageSrc || getRandomLocalFallback().src, true);

    return () => {
      cancelled = true;
    };
  }, [imageSrc, topText, bottomText, deepFry, rgbSplit, pixelate, scanlines, fontFamily]);

  return (
    <div className={`meme-canvas-frame ${className}`}>
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      {dataUrl ? (
        <img src={dataUrl} alt={alt} className="meme-canvas-img" draggable={false} />
      ) : (
        <div className="meme-canvas-placeholder">
          <span>{isRendering ? 'RENDERING PIXELS...' : 'SIGNAL LOST'}</span>
        </div>
      )}
    </div>
  );
};

export default MemeCanvas;
