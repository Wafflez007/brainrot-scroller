import { useState, useEffect, useRef, useCallback } from 'react';
import EntryScreen from './components/EntryScreen';
import HudHeader from './components/HudHeader';
import MemeCard from './components/MemeCard';
import RemixModal from './components/RemixModal';
import SavedVault from './components/SavedVault';
import FaceTracker from './FaceTracker';
import { ChevronDownIcon, ChevronUpIcon, RefreshIcon } from './components/Icons';
import { computeRotMetrics, generateEffectsForRot, pickChaosClass } from './utils/rotEngine';
import { generateWarmupCaption } from './utils/warmupCaptions';
import {
  getNextImage,
  preloadOnlineTemplates,
  resizeImageFileToDataUrl,
} from './utils/imagePool';
import { playChaosSound, speakCaption, stopAllAudio, stopSpeech } from './utils/audioEngine';
import { loadPrefs, loadVault, savePrefs, saveVaultList } from './utils/vaultStorage';
import './Brainrot.css';

const PREFETCH_AHEAD = 3;

function createId(prefix = 'meme') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function App() {
  // --- USER PREFERENCES & VAULT ---
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [vaultItems, setVaultItems] = useState(() => loadVault());

  // --- APP & FEED STATE ---
  const [hasStarted, setHasStarted] = useState(false);
  const [memes, setMemes] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [maxSeenIndex, setMaxSeenIndex] = useState(0);
  const [manualChaos, setManualChaos] = useState(null);
  const [onlineLoading, setOnlineLoading] = useState(false);

  // --- OPTIONAL SMILE-TO-SURVIVE MODE (from main's FaceTracker) ---
  const [faceSurvivalOn, setFaceSurvivalOn] = useState(false);
  const [isSmiling, setIsSmiling] = useState(false);
  const [health, setHealth] = useState(100);
  const [isDead, setIsDead] = useState(false);

  // --- WORKER & GENERATION STATE ---
  const [aiState, setAiState] = useState({
    status: 'loading', // 'loading' | 'ready' | 'error'
    progress: 2,
    message: 'BOOTING AI WORKER...',
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [regeneratingIds, setRegeneratingIds] = useState(() => new Set());

  // --- MODALS / DRAWERS / FEEDBACK ---
  const [remixTarget, setRemixTarget] = useState(null);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [toast, setToast] = useState(null);

  // --- REFS (stable across worker & observer callbacks) ---
  const workerRef = useRef(null);
  const pendingRequestsRef = useRef(new Map());
  const workerQueueRef = useRef(Promise.resolve());
  const inFlightBufferRef = useRef(0);
  const feedRef = useRef(null);
  const fileInputRef = useRef(null);
  const toastTimerRef = useRef(null);
  const lastAudioIndexRef = useRef(-1);
  const renderedUrlsRef = useRef(new Map());

  const prefsRef = useRef(prefs);
  const aiStateRef = useRef(aiState);
  const memesRef = useRef(memes);
  const activeIndexRef = useRef(activeIndex);
  const maxSeenIndexRef = useRef(maxSeenIndex);
  const manualChaosRef = useRef(manualChaos);

  useEffect(() => {
    prefsRef.current = prefs;
    savePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    aiStateRef.current = aiState;
  }, [aiState]);

  useEffect(() => {
    memesRef.current = memes;
  }, [memes]);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    maxSeenIndexRef.current = maxSeenIndex;
  }, [maxSeenIndex]);

  useEffect(() => {
    manualChaosRef.current = manualChaos;
  }, [manualChaos]);

  // --- TELEMETRY ---
  const metrics = computeRotMetrics(maxSeenIndex, manualChaos);

  // --- TOAST HELPER ---
  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }, []);

  // --- SMILE-TO-SURVIVE LOOP (runs only when user toggles CAM on) ---
  useEffect(() => {
    if (!hasStarted || !faceSurvivalOn || isDead || memes.length === 0) return undefined;

    const decayInterval = setInterval(() => {
      setHealth((prev) => {
        const delta = isSmiling ? 0.35 : -0.32;
        const next = Math.min(100, Math.max(0, prev + delta));
        if (next <= 0) {
          setIsDead(true);
          stopAllAudio();
        }
        return next;
      });
    }, 50);

    return () => clearInterval(decayInterval);
  }, [hasStarted, faceSurvivalOn, isSmiling, isDead, memes.length]);

  // --- SINGLE PERSISTENT WORKER LIFECYCLE ---
  useEffect(() => {
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    workerRef.current = worker;

    const pendingMap = pendingRequestsRef.current;

    worker.onmessage = (event) => {
      const data = event.data || {};
      const { status, requestId, result, progress, message } = data;

      if (status === 'progress') {
        setAiState((prev) => ({
          ...prev,
          status: prev.status === 'ready' ? 'ready' : 'loading',
          progress: typeof progress === 'number' ? progress : prev.progress,
          message: message || prev.message,
        }));
      } else if (status === 'ready') {
        setAiState({ status: 'ready', progress: 100, message: 'NEURAL ROT ONLINE' });
      } else if (status === 'preload_error') {
        setAiState({
          status: 'error',
          progress: 0,
          message: message || 'OFFLINE — INSTANT ENGINE ACTIVE',
        });
      } else if (status === 'complete' && requestId) {
        const pending = pendingMap.get(requestId);
        if (pending) {
          pendingMap.delete(requestId);
          pending.resolve(result);
        }
      }
    };

    worker.onerror = () => {
      setAiState({
        status: 'error',
        progress: 0,
        message: 'WORKER FALLBACK — INSTANT ENGINE ACTIVE',
      });
      pendingMap.forEach((p) => p.reject(new Error('Worker crashed')));
      pendingMap.clear();
    };

    // True background preload immediately on app mount (even on Entry Screen)
    worker.postMessage({ type: 'preload' });

    return () => {
      pendingMap.clear();
      worker.terminate();
      workerRef.current = null;
      stopAllAudio();
    };
  }, []);

  // Preload online templates if user enabled the preference in a prior session
  useEffect(() => {
    if (prefs.onlineTemplates) {
      preloadOnlineTemplates();
    }
  }, [prefs.onlineTemplates]);

  // --- SEQUENTIAL AI WORKER REQUEST HELPER ---
  const requestAiCaption = useCallback((imgItem, rotLevel) => {
    const runTask = () =>
      new Promise((resolve, reject) => {
        if (!workerRef.current) {
          reject(new Error('Worker unavailable'));
          return;
        }
        const requestId = createId('req');
        const workerImageUrl =
          imgItem.src.startsWith('data:') || imgItem.src.startsWith('http')
            ? imgItem.src
            : window.location.origin + imgItem.src;

        pendingRequestsRef.current.set(requestId, { resolve, reject });
        workerRef.current.postMessage({
          type: 'generate',
          requestId,
          image: workerImageUrl,
          imageKey: imgItem.key,
          originalSrc: imgItem.src,
          sourceType: imgItem.sourceType,
          label: imgItem.label,
          rotLevel,
        });
      });

    // Chain onto sequential worker queue so ViT/GPT2 inferences never race
    const chained = workerQueueRef.current.then(runTask, runTask);
    workerQueueRef.current = chained.catch(() => {});
    return chained;
  }, []);

  // --- BUILD A MEME (AI WHEN READY, INSTANT WARMUP OTHERWISE) ---
  const createMeme = useCallback(
    async (customImage = null, forcedRot = null) => {
      const targetRot =
        forcedRot !== null
          ? forcedRot
          : computeRotMetrics(
              Math.max(maxSeenIndexRef.current, memesRef.current.length),
              manualChaosRef.current
            ).rotLevel;

      const imgItem = customImage || getNextImage({ onlineEnabled: prefsRef.current.onlineTemplates });
      const useAi = !prefsRef.current.instantMode && aiStateRef.current.status === 'ready';

      let captionResult;
      if (useAi) {
        try {
          captionResult = await requestAiCaption(imgItem, targetRot);
        } catch {
          captionResult = generateWarmupCaption(targetRot);
        }
      } else {
        captionResult = generateWarmupCaption(targetRot);
      }

      return {
        id: createId('meme'),
        image: captionResult.imageUsed || imgItem.src,
        imageKey: captionResult.imageKey || imgItem.key,
        sourceType: captionResult.sourceType || imgItem.sourceType,
        label: captionResult.label || imgItem.label,
        topText: captionResult.topText,
        bottomText: captionResult.bottomText,
        format: captionResult.format,
        description: captionResult.description || '',
        source: captionResult.source || 'warmup',
        rotLevel: targetRot,
        effects: generateEffectsForRot(targetRot),
        chaosClass: pickChaosClass(targetRot),
      };
    },
    [requestAiCaption]
  );

  // --- PREFETCH BUFFER ENGINE (KEEPS 3 MEMES AHEAD OF SCROLL) ---
  const ensurePrefetchBuffer = useCallback(async () => {
    const needed = activeIndexRef.current + 1 + PREFETCH_AHEAD - (memesRef.current.length + inFlightBufferRef.current);
    if (needed <= 0) return;

    inFlightBufferRef.current += needed;
    setIsGenerating(true);

    try {
      for (let i = 0; i < needed; i++) {
        const meme = await createMeme();
        setMemes((prev) => [...prev, meme]);
        inFlightBufferRef.current = Math.max(0, inFlightBufferRef.current - 1);
      }
    } finally {
      inFlightBufferRef.current = Math.max(0, inFlightBufferRef.current);
      if (inFlightBufferRef.current === 0) {
        setIsGenerating(false);
      }
    }
  }, [createMeme]);

  useEffect(() => {
    if (!hasStarted || isDead) return;
    ensurePrefetchBuffer();
  }, [hasStarted, isDead, activeIndex, memes.length, ensurePrefetchBuffer]);

  // --- SNAP FEED ACTIVE SLIDE OBSERVER ---
  useEffect(() => {
    if (!hasStarted || !feedRef.current) return undefined;

    const rootEl = feedRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.dataset.index);
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
              setMaxSeenIndex((prev) => Math.max(prev, idx));
            }
          }
        }
      },
      { root: rootEl, threshold: 0.6 }
    );

    const slides = rootEl.querySelectorAll('.feed-slide');
    slides.forEach((slide) => observer.observe(slide));

    return () => observer.disconnect();
  }, [hasStarted, memes.length]);

  // --- AUDIO & TTS ON ACTIVE SLIDE CHANGE ---
  useEffect(() => {
    if (!hasStarted || isDead) return;
    const currentMeme = memes[activeIndex];
    if (!currentMeme) return;

    if (lastAudioIndexRef.current !== activeIndex) {
      lastAudioIndexRef.current = activeIndex;
      playChaosSound({ muted: prefsRef.current.muted, volume: prefsRef.current.volume });
      speakCaption(currentMeme.topText, currentMeme.bottomText, {
        muted: prefsRef.current.muted,
        volume: prefsRef.current.volume,
        ttsEnabled: prefsRef.current.ttsEnabled,
        rotLevel: currentMeme.rotLevel,
      });
    }
  }, [hasStarted, isDead, activeIndex, memes]);

  // --- SCROLL NAVIGATION ---
  const scrollToIndex = useCallback((targetIndex) => {
    const rootEl = feedRef.current;
    if (!rootEl) return;
    const clamped = Math.max(0, Math.min(targetIndex, memesRef.current.length - 1));
    const slide = rootEl.querySelector(`.feed-slide[data-index="${clamped}"]`);
    if (slide) {
      slide.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // --- ENTER THE ROT ---
  const handleEnter = useCallback(() => {
    setHasStarted(true);
    // Unlock audio right inside click gesture
    if (!prefsRef.current.muted) {
      playChaosSound({ muted: false, volume: prefsRef.current.volume });
    }
    lastAudioIndexRef.current = 0;
  }, []);

  // --- ACTIONS: SAVE / REGENERATE / REMIX / UPLOAD / FALLBACK ---
  const handleToggleSave = useCallback(
    (meme) => {
      setVaultItems((prev) => {
        const exists = prev.some((item) => item.id === meme.id);
        const nextList = exists
          ? prev.filter((item) => item.id !== meme.id)
          : [{ ...meme, savedAt: Date.now() }, ...prev];

        const result = saveVaultList(nextList);
        if (!result.ok) {
          showToast('STORAGE FULL — DELETE OLD VAULT ITEMS');
          return prev;
        }
        showToast(exists ? 'REMOVED FROM VAULT' : result.trimmed ? 'SAVED (OLDEST TRIMMED)' : 'SAVED TO VAULT');
        return result.items;
      });
    },
    [showToast]
  );

  const handleSaveFromRemix = useCallback(
    (updatedMeme) => {
      setVaultItems((prev) => {
        const filtered = prev.filter((item) => item.id !== updatedMeme.id);
        const result = saveVaultList([{ ...updatedMeme, savedAt: Date.now() }, ...filtered]);
        if (!result.ok) {
          showToast('STORAGE FULL — DELETE OLD VAULT ITEMS');
          return prev;
        }
        showToast('REMIX SAVED TO VAULT');
        return result.items;
      });
    },
    [showToast]
  );

  const handleDeleteVaultItem = useCallback(
    (id) => {
      setVaultItems((prev) => {
        const next = prev.filter((item) => item.id !== id);
        const result = saveVaultList(next);
        showToast('REMOVED FROM VAULT');
        return result.items;
      });
    },
    [showToast]
  );

  const handleClearVault = useCallback(() => {
    saveVaultList([]);
    setVaultItems([]);
    showToast('VAULT CLEARED');
  }, [showToast]);

  const handleRegenerate = useCallback(
    async (meme) => {
      setRegeneratingIds((prev) => new Set(prev).add(meme.id));
      try {
        const currentRot = computeRotMetrics(maxSeenIndexRef.current, manualChaosRef.current).rotLevel;
        const fresh = await createMeme(
          {
            src: meme.image,
            key: meme.imageKey,
            sourceType: meme.sourceType,
            label: meme.label,
          },
          currentRot
        );

        setMemes((prev) =>
          prev.map((m) =>
            m.id === meme.id
              ? {
                  ...fresh,
                  id: meme.id,
                }
              : m
          )
        );
        playChaosSound({ muted: prefsRef.current.muted, volume: prefsRef.current.volume });
        showToast('CAPTION & SHADERS REROLLED');
      } finally {
        setRegeneratingIds((prev) => {
          const next = new Set(prev);
          next.delete(meme.id);
          return next;
        });
      }
    },
    [createMeme, showToast]
  );

  const handleApplyRemix = useCallback(
    (updatedMeme) => {
      setMemes((prev) => prev.map((m) => (m.id === updatedMeme.id ? updatedMeme : m)));
      setVaultItems((prev) => {
        if (!prev.some((v) => v.id === updatedMeme.id)) return prev;
        const next = prev.map((v) => (v.id === updatedMeme.id ? { ...updatedMeme, savedAt: Date.now() } : v));
        return saveVaultList(next).items;
      });
      showToast('REMIX APPLIED');
    },
    [showToast]
  );

  const handleFallbackImage = useCallback((memeId, fallback) => {
    setMemes((prev) =>
      prev.map((m) =>
        m.id === memeId
          ? { ...m, image: fallback.src, imageKey: fallback.key, sourceType: 'local', label: fallback.label }
          : m
      )
    );
  }, []);

  const handleRenderedUrl = useCallback((memeId, url) => {
    renderedUrlsRef.current.set(memeId, url);
  }, []);

  const handleDownloadMeme = useCallback(
    (meme) => {
      const url = renderedUrlsRef.current.get(meme.id);
      if (!url) return;
      const link = document.createElement('a');
      link.href = url;
      link.download = `brainrot-meme-${meme.id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('PNG DOWNLOADED');
    },
    [showToast]
  );

  const handleInjectFile = useCallback(
    async (file) => {
      try {
        const uploadedEntry = await resizeImageFileToDataUrl(file);
        showToast('INJECTING PHOTO INTO ROT...');
        const currentRot = computeRotMetrics(maxSeenIndexRef.current, manualChaosRef.current).rotLevel;
        const newMeme = await createMeme(uploadedEntry, currentRot);

        const insertIdx = Math.min(activeIndexRef.current + 1, memesRef.current.length);
        setMemes((prev) => {
          const copy = [...prev];
          copy.splice(insertIdx, 0, newMeme);
          return copy;
        });

        setTimeout(() => scrollToIndex(insertIdx), 80);
        showToast('CUSTOM PHOTO INJECTED');
      } catch (err) {
        showToast(err?.message?.toUpperCase() || 'UPLOAD FAILED');
      }
    },
    [createMeme, scrollToIndex, showToast]
  );

  // --- PREF & SURVIVAL TOGGLES ---
  const handleToggleFaceSurvival = useCallback(() => {
    setFaceSurvivalOn((prev) => {
      const next = !prev;
      if (next) {
        setHealth(100);
        setIsDead(false);
        setIsSmiling(false);
        showToast('SMILE SURVIVAL ON — SMILE TO KEEP INTEGRITY!');
      } else {
        setIsSmiling(false);
        setHealth(100);
        setIsDead(false);
        showToast('SMILE SURVIVAL OFF');
      }
      return next;
    });
  }, [showToast]);

  const handleFaceError = useCallback(
    (msg) => {
      setFaceSurvivalOn(false);
      showToast(`WEBCAM DISABLED (${msg.slice(0, 32).toUpperCase()})`);
    },
    [showToast]
  );

  const handleToggleMute = useCallback(() => {
    setPrefs((prev) => {
      const muted = !prev.muted;
      if (muted) stopAllAudio();
      showToast(muted ? 'AUDIO MUTED' : 'AUDIO UNMUTED');
      return { ...prev, muted };
    });
  }, [showToast]);

  const handleVolumeChange = useCallback((vol) => {
    setPrefs((prev) => ({ ...prev, volume: vol, muted: vol === 0 ? true : false }));
  }, []);

  const handleToggleTts = useCallback(() => {
    setPrefs((prev) => {
      const ttsEnabled = !prev.ttsEnabled;
      if (!ttsEnabled) {
        stopSpeech();
      } else {
        const active = memesRef.current[activeIndexRef.current];
        if (active) {
          speakCaption(active.topText, active.bottomText, {
            muted: prev.muted,
            volume: prev.volume,
            ttsEnabled: true,
            rotLevel: active.rotLevel,
          });
        }
      }
      showToast(ttsEnabled ? 'TTS VOICEOVER ENABLED' : 'TTS VOICEOVER OFF');
      return { ...prev, ttsEnabled };
    });
  }, [showToast]);

  const handleToggleSafeMode = useCallback(() => {
    setPrefs((prev) => {
      const safeMode = !prev.safeMode;
      showToast(safeMode ? 'SAFE MODE ON (MOTION DISABLED)' : 'SAFE MODE OFF (FULL CHAOS)');
      return { ...prev, safeMode };
    });
  }, [showToast]);

  const handleToggleInstantMode = useCallback(() => {
    setPrefs((prev) => {
      const instantMode = !prev.instantMode;
      showToast(instantMode ? 'INSTANT WARMUP ENGINE FORCED' : 'LOCAL NEURAL AI ENABLED');
      return { ...prev, instantMode };
    });
  }, [showToast]);

  const handleToggleOnline = useCallback(async () => {
    const nextEnabled = !prefsRef.current.onlineTemplates;
    if (!nextEnabled) {
      setPrefs((prev) => ({ ...prev, onlineTemplates: false }));
      showToast('ONLINE TEMPLATES OFF (LOCAL ONLY)');
      return;
    }

    setOnlineLoading(true);
    const res = await preloadOnlineTemplates();
    setOnlineLoading(false);

    if (res.ok) {
      setPrefs((prev) => ({ ...prev, onlineTemplates: true }));
      showToast(`WEB TEMPLATES LOADED (${res.count})`);
    } else {
      setPrefs((prev) => ({ ...prev, onlineTemplates: false }));
      showToast('WEB TEMPLATES OFFLINE — USING LOCAL');
    }
  }, [showToast]);

  // --- KEYBOARD NAVIGATION ---
  useEffect(() => {
    if (!hasStarted || isDead) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (remixTarget) setRemixTarget(null);
        else if (vaultOpen) setVaultOpen(false);
        return;
      }

      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || remixTarget || vaultOpen) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'j' || e.key === 'J' || e.key === ' ') {
        e.preventDefault();
        scrollToIndex(activeIndexRef.current + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        scrollToIndex(activeIndexRef.current - 1);
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      } else if (e.key === 't' || e.key === 'T') {
        handleToggleTts();
      } else if (e.key === 's' || e.key === 'S') {
        const current = memesRef.current[activeIndexRef.current];
        if (current) handleToggleSave(current);
      } else if (e.key === 'r' || e.key === 'R') {
        const current = memesRef.current[activeIndexRef.current];
        if (current) handleRegenerate(current);
      } else if (e.key === 'd' || e.key === 'D') {
        const current = memesRef.current[activeIndexRef.current];
        if (current) handleDownloadMeme(current);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    hasStarted,
    isDead,
    remixTarget,
    vaultOpen,
    scrollToIndex,
    handleToggleMute,
    handleToggleTts,
    handleToggleSave,
    handleRegenerate,
    handleDownloadMeme,
  ]);

  // --- DRAG & DROP HANDLERS ---
  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    if (e.currentTarget === e.target) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleInjectFile(file);
  };

  // ==========================================
  // VIEW 1: BLUE SCREEN OF DEATH (SMILE SURVIVAL)
  // ==========================================
  if (isDead) {
    return (
      <div className="bsod-screen" role="alertdialog" aria-label="Brainrot Fatal Exception">
        <div className="bsod-box">
          <h1 className="bsod-badge">FATAL EXCEPTION 0xBRAINROT</h1>
          <p>
            A fatal exception has occurred at address 0x00000000. Your Brain Integrity dropped to 0%
            during Smile-to-Survive mode.
          </p>
          <ul>
            <li>User failed to maintain Positive Facial Velocity.</li>
            <li>Memes scrolled before cortex failure: {maxSeenIndex + 1}</li>
            <li>Final IQ telemetry: {metrics.iq} ({metrics.tier.label})</li>
          </ul>
          <div className="bsod-actions">
            <button
              type="button"
              className="bsod-btn"
              onClick={() => {
                setHealth(100);
                setIsDead(false);
              }}
            >
              [ REBOOT SURVIVAL MODE ]
            </button>
            <button
              type="button"
              className="bsod-btn is-ghost"
              onClick={() => {
                setFaceSurvivalOn(false);
                setHealth(100);
                setIsDead(false);
              }}
            >
              [ RETURN WITHOUT WEBCAM ]
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: ENTRY SCREEN
  // ==========================================
  if (!hasStarted) {
    return (
      <EntryScreen
        aiState={aiState}
        safeMode={prefs.safeMode}
        onToggleSafeMode={handleToggleSafeMode}
        onEnter={handleEnter}
      />
    );
  }

  // ==========================================
  // VIEW 3: MAIN SNAP FEED
  // ==========================================
  const savedIdSet = new Set(vaultItems.map((v) => v.id));
  const survivalRedOpacity = faceSurvivalOn ? Math.max(0, (100 - health) / 100) * 0.45 : 0;

  return (
    <div
      className={`app-shell ${prefs.safeMode ? 'safe-mode' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden Upload Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleInjectFile(file);
          e.target.value = '';
        }}
      />

      {/* Optional Smile-to-Survive Webcam Tracker & Integrity Rail */}
      {faceSurvivalOn && (
        <>
          <FaceTracker
            onSmileChange={setIsSmiling}
            onError={handleFaceError}
            isSmiling={isSmiling}
          />
          {!prefs.safeMode && survivalRedOpacity > 0 && (
            <div className="survival-danger-tint" style={{ opacity: survivalRedOpacity }} />
          )}
          <div className="survival-health-rail" title={`Brain Integrity: ${Math.round(health)}%`}>
            <div
              className="survival-health-fill"
              style={{
                height: `${health}%`,
                backgroundColor: isSmiling ? '#39ff14' : health < 35 ? '#ff2a55' : '#ffb000',
              }}
            />
          </div>
        </>
      )}

      {/* Sticky Terminal HUD */}
      <HudHeader
        metrics={metrics}
        aiState={aiState}
        prefs={prefs}
        manualChaos={manualChaos}
        vaultCount={vaultItems.length}
        onlineLoading={onlineLoading}
        faceSurvivalOn={faceSurvivalOn}
        health={health}
        isSmiling={isSmiling}
        onToggleFaceSurvival={handleToggleFaceSurvival}
        onToggleMute={handleToggleMute}
        onVolumeChange={handleVolumeChange}
        onToggleTts={handleToggleTts}
        onToggleSafeMode={handleToggleSafeMode}
        onToggleOnline={handleToggleOnline}
        onToggleInstantMode={handleToggleInstantMode}
        onManualChaosChange={setManualChaos}
        onUploadClick={() => fileInputRef.current?.click()}
        onOpenVault={() => setVaultOpen(true)}
      />

      {/* TikTok / Reels Vertical Snap Feed */}
      <main className="snap-feed" ref={feedRef}>
        {memes.map((meme, idx) => (
          <MemeCard
            key={meme.id}
            meme={meme}
            index={idx}
            isSaved={savedIdSet.has(meme.id)}
            isRegenerating={regeneratingIds.has(meme.id)}
            safeMode={prefs.safeMode}
            onToggleSave={handleToggleSave}
            onRegenerate={handleRegenerate}
            onOpenRemix={setRemixTarget}
            onNotify={showToast}
            onFallbackImage={handleFallbackImage}
            onRenderedUrl={handleRenderedUrl}
          />
        ))}

        {/* Bottom Prefetch Loader Slide */}
        <div className="feed-loader-slide">
          <RefreshIcon size={34} spinning />
          <span>{isGenerating ? 'GENERATING NEXT ROT...' : 'BUFFERING FEED...'}</span>
        </div>
      </main>

      {/* Desktop Snap Nav Controls */}
      <div className="feed-nav-controls" aria-label="Feed navigation">
        <button
          type="button"
          className="feed-nav-btn"
          disabled={activeIndex <= 0}
          onClick={() => scrollToIndex(activeIndex - 1)}
          title="Previous Meme (↑)"
          aria-label="Previous Meme"
        >
          <ChevronUpIcon size={20} />
        </button>
        <button
          type="button"
          className="feed-nav-btn"
          disabled={activeIndex >= memes.length - 1}
          onClick={() => scrollToIndex(activeIndex + 1)}
          title="Next Meme (↓ / Space)"
          aria-label="Next Meme"
        >
          <ChevronDownIcon size={20} />
        </button>
      </div>

      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="drop-overlay">
          <span>[ DROP IMAGE TO INJECT INTO THE ROT ]</span>
        </div>
      )}

      {/* Remix Studio Modal */}
      {remixTarget && (
        <RemixModal
          meme={remixTarget}
          onClose={() => setRemixTarget(null)}
          onApply={handleApplyRemix}
          onSaveToVault={handleSaveFromRemix}
          onNotify={showToast}
        />
      )}

      {/* Saved Vault Drawer */}
      {vaultOpen && (
        <SavedVault
          items={vaultItems}
          onClose={() => setVaultOpen(false)}
          onDelete={handleDeleteVaultItem}
          onClearAll={handleClearVault}
          onRemix={setRemixTarget}
          onNotify={showToast}
        />
      )}

      {/* Terminal Toast */}
      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          &gt; {toast}
        </div>
      )}
    </div>
  );
}

export default App;
