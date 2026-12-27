import { pipeline, env } from '@xenova/transformers';

// Skip local model path checks so browser fetches directly from Hugging Face Hub / cache
env.allowLocalModels = false;

const BACKUP_CAPTIONS = [
  { topText: 'REALITY.EXE', bottomText: 'HAS STOPPED WORKING', format: 'ALERT' },
  { topText: 'POV: YOU DELETED SYSTEM32', bottomText: 'FOR EXTRA FPS', format: 'POV' },
  { topText: 'PLEASE DO NOT PERCEIVE ME', bottomText: 'I AM STILL BUFFERING', format: 'ALERT' },
  { topText: 'NO THOUGHTS', bottomText: 'JUST 144P STATIC', format: 'CLASSIC' },
  { topText: 'ERROR 404:', bottomText: 'SOUL NOT FOUND', format: 'ALERT' },
  { topText: 'IT STARES BACK AT YOU', bottomText: 'FROM THE ABYSS', format: 'CLASSIC' },
  { topText: 'AVERAGE TUESDAY', bottomText: 'IN THE ALGORITHM MINES', format: 'CLASSIC' },
];

const MEME_FORMATS = [
  {
    name: 'POV',
    buildPrompt: (desc) => `Image: A cat screaming in a kitchen.
Caption: POV YOU JUST STEPPED ON A LEGO AT 3AM

Image: A dark empty hallway.
Caption: POV YOU FORGOT YOUR PHONE IN THE CAR

Image: ${desc}.
Caption: POV`,
    prefix: 'POV',
  },
  {
    name: 'WHEN',
    buildPrompt: (desc) => `Image: A dog staring intensely at pizza.
Caption: WHEN YOUR FRIEND SAYS JUST ONE BITE

Image: A tired student at a laptop.
Caption: WHEN THE CODE COMPILES ON THE FIRST TRY

Image: ${desc}.
Caption: WHEN`,
    prefix: 'WHEN',
  },
  {
    name: 'NOBODY',
    buildPrompt: (desc) => `Image: A raccoon holding a snack.
Caption: ME AT 2AM RAIDING THE FRIDGE FOR CHEESE

Image: A bird screaming on a fence.
Caption: MY BRAIN REPLAYING ONE CRINGE MEMORY

Image: ${desc}.
Caption: ME`,
    prefix: 'ME',
    forceTop: 'NOBODY:',
  },
  {
    name: 'BRO',
    buildPrompt: (desc) => `Image: A man looking confused at a sign.
Caption: BRO REALLY THOUGHT THIS WAS A GOOD IDEA

Image: A cat sitting in a tiny box.
Caption: BRO REALLY SAID IF I FITS I SITS

Image: ${desc}.
Caption: BRO REALLY`,
    prefix: 'BRO REALLY',
  },
  {
    name: 'LIVE',
    buildPrompt: (desc) => `Image: A shocked cat staring at the camera.
Caption: LIVE REACTION TO THE MONDAY MORNING EMAIL

Image: A pigeon standing on a keyboard.
Caption: LIVE REACTION TO DEPLOYING ON FRIDAY NIGHT

Image: ${desc}.
Caption: LIVE REACTION TO`,
    prefix: 'LIVE REACTION TO',
  },
  {
    name: '3AM',
    buildPrompt: (desc) => `Image: A frog sitting under a streetlight.
Caption: ME AT 3AM QUESTIONING EVERY LIFE CHOICE

Image: A blurry pigeon on a sidewalk.
Caption: ME AT 3AM ON ZERO SLEEP AND ICED COFFEE

Image: ${desc}.
Caption: ME AT 3AM`,
    prefix: 'ME AT 3AM',
  },
];

// Vision description cache keyed by imageKey so repeated images skip slow ViT-GPT2 inference
const visionCache = new Map();

class AIPipeline {
  static visionTask = null;
  static textTask = null;
  static loadingPromise = null;
  static lastFormatIdx = -1;

  static async getInstance(onProgress) {
    if (this.visionTask && this.textTask) {
      return { vision: this.visionTask, text: this.textTask };
    }

    if (!this.loadingPromise) {
      this.loadingPromise = (async () => {
        const fileProgress = new Map();

        const emitAggregatedProgress = (stage, basePct, spanPct, info) => {
          if (!onProgress) return;
          if (info?.file && typeof info.progress === 'number') {
            fileProgress.set(`${stage}:${info.file}`, info.progress);
          }
          const stageKeys = Array.from(fileProgress.keys()).filter((k) => k.startsWith(`${stage}:`));
          const avg =
            stageKeys.length > 0
              ? stageKeys.reduce((sum, k) => sum + (fileProgress.get(k) || 0), 0) / stageKeys.length
              : 0;
          const totalPct = Math.min(99, Math.round(basePct + (avg / 100) * spanPct));
          onProgress({
            progress: totalPct,
            stage,
            file: info?.file || '',
            message:
              stage === 'vision'
                ? `LOADING VISION CORTEX (${totalPct}%)`
                : `LOADING CAPTION LLM (${totalPct}%)`,
          });
        };

        if (!this.visionTask) {
          onProgress?.({ progress: 4, stage: 'vision', message: 'INITIALIZING VISION CORTEX...' });
          this.visionTask = await pipeline('image-to-text', 'Xenova/vit-gpt2-image-captioning', {
            progress_callback: (info) => emitAggregatedProgress('vision', 4, 54, info),
          });
        }

        if (!this.textTask) {
          onProgress?.({ progress: 60, stage: 'text', message: 'INITIALIZING CAPTION LLM...' });
          this.textTask = await pipeline('text-generation', 'Xenova/distilgpt2', {
            progress_callback: (info) => emitAggregatedProgress('text', 60, 38, info),
          });
        }

        return { vision: this.visionTask, text: this.textTask };
      })().catch((err) => {
        this.loadingPromise = null;
        throw err;
      });
    }

    return this.loadingPromise;
  }

  static pickFormat() {
    let idx = Math.floor(Math.random() * MEME_FORMATS.length);
    if (idx === this.lastFormatIdx) {
      idx = (idx + 1) % MEME_FORMATS.length;
    }
    this.lastFormatIdx = idx;
    return MEME_FORMATS[idx];
  }
}

function splitCaptionToTopBottom(fullCaption, format) {
  if (format.forceTop) {
    return {
      topText: format.forceTop,
      bottomText: fullCaption,
    };
  }

  const words = fullCaption.split(/\s+/).filter(Boolean);
  if (words.length <= 3) {
    return { topText: fullCaption, bottomText: '' };
  }

  const midpoint = Math.ceil(words.length / 2);
  return {
    topText: words.slice(0, midpoint).join(' '),
    bottomText: words.slice(midpoint).join(' '),
  };
}

function cleanGeneratedCaption(rawText, prompt, prefix) {
  let generatedPart = rawText.startsWith(prompt)
    ? rawText.slice(prompt.length)
    : rawText.split(prompt)[1] || '';

  generatedPart = generatedPart.split('\n')[0];
  generatedPart = generatedPart.split(/[.!?]/)[0];
  generatedPart = generatedPart
    .replace(/Image:.*$/i, '')
    .replace(/Caption:.*$/i, '')
    .replace(/["'`:;[\]{}()*_~<>|\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Keep length punchy for memes (max ~10 words)
  const trimmedWords = generatedPart.split(/\s+/).filter(Boolean).slice(0, 10);
  const combined = `${prefix} ${trimmedWords.join(' ')}`.trim().toUpperCase();

  return combined;
}

self.addEventListener('message', async (event) => {
  const payload = event.data || {};
  const { type = 'generate' } = payload;

  if (type === 'preload') {
    try {
      await AIPipeline.getInstance((progressInfo) => {
        self.postMessage({ status: 'progress', ...progressInfo });
      });
      self.postMessage({ status: 'ready', progress: 100, message: 'NEURAL ROT ONLINE' });
    } catch (error) {
      self.postMessage({
        status: 'preload_error',
        message: 'OFFLINE / MODEL LOAD FAILED — USING INSTANT ENGINE',
        error: error?.message || 'Unknown error',
      });
    }
    return;
  }

  const {
    requestId,
    image,
    imageKey,
    originalSrc,
    sourceType = 'local',
    label = 'MEME',
    rotLevel = 25,
  } = payload;

  const safeImageUsed = originalSrc || image;

  try {
    self.postMessage({ status: 'loading', requestId, message: 'ANALYZING PIXELS...' });
    const pipe = await AIPipeline.getInstance((progressInfo) => {
      self.postMessage({ status: 'progress', ...progressInfo });
    });

    // 1. Vision with cache lookup
    const cacheKey = imageKey || safeImageUsed;
    let description = visionCache.get(cacheKey);
    let cacheHit = true;

    if (!description) {
      cacheHit = false;
      const visionResult = await pipe.vision(image);
      description = visionResult?.[0]?.generated_text?.trim() || 'a surreal cursed image';
      visionCache.set(cacheKey, description);
    }

    self.postMessage({
      status: 'update',
      requestId,
      message: cacheHit ? 'VISION CACHED // HALLUCINATING...' : 'HALLUCINATING CAPTION...',
    });

    // 2. Diverse few-shot meme generation (tuned temperature so distilgpt2 stays readable & punchy)
    const format = AIPipeline.pickFormat();
    const prompt = format.buildPrompt(description);
    const temp = Math.min(0.95, Math.max(0.75, 0.78 + (rotLevel / 100) * 0.16));

    const textResult = await pipe.text(prompt, {
      max_new_tokens: 18,
      temperature: temp,
      do_sample: true,
      top_k: 35,
      top_p: 0.9,
      repetition_penalty: 1.3,
      no_repeat_ngram_size: 2,
    });

    const rawText = textResult?.[0]?.generated_text || '';
    const cleaned = cleanGeneratedCaption(rawText, prompt, format.prefix);

    let topText;
    let bottomText;
    let usedFormat = format.name;

    if (cleaned.length < format.prefix.length + 5) {
      const backup = BACKUP_CAPTIONS[Math.floor(Math.random() * BACKUP_CAPTIONS.length)];
      topText = backup.topText;
      bottomText = backup.bottomText;
      usedFormat = backup.format;
    } else {
      ({ topText, bottomText } = splitCaptionToTopBottom(cleaned, format));
    }

    self.postMessage({
      status: 'complete',
      requestId,
      result: {
        description,
        topText,
        bottomText,
        format: usedFormat,
        imageUsed: safeImageUsed,
        imageKey: cacheKey,
        sourceType,
        label,
        source: 'ai',
        cacheHit,
      },
    });
  } catch (error) {
    console.error('WORKER ERROR:', error);
    const panic = BACKUP_CAPTIONS[Math.floor(Math.random() * BACKUP_CAPTIONS.length)];
    self.postMessage({
      status: 'complete',
      requestId,
      result: {
        description: 'Neural fallback triggered',
        topText: panic.topText,
        bottomText: panic.bottomText,
        format: panic.format,
        imageUsed: safeImageUsed,
        imageKey: imageKey || safeImageUsed,
        sourceType,
        label,
        source: 'fallback',
      },
    });
  }
});
