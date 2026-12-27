import { BoltIcon, CpuIcon, ShieldIcon } from './Icons';

const EntryScreen = ({
  aiState,
  safeMode,
  onToggleSafeMode,
  onEnter,
}) => {
  const { status, progress, message } = aiState;

  return (
    <div className={`entry-screen ${safeMode ? 'safe-mode' : ''}`}>
      <div className="entry-terminal">
        <div className="entry-topbar">
          <span className="entry-dot red" />
          <span className="entry-dot amber" />
          <span className="entry-dot green" />
          <span className="entry-terminal-title">BRAINROT_OS // TERMINAL_FEED v2.0</span>
        </div>

        <div className="entry-body">
          <p className="entry-boot-tag">&gt; BOOT SEQUENCE INITIATED // IN-BROWSER NEURAL ROT ENGINE</p>

          <h1 className={`entry-title ${safeMode ? '' : 'chaos-glitch-soft'}`}>
            BRAINROT SCROLLER
          </h1>

          <p className="entry-subtitle">
            Infinite TikTok-style AI meme feed with escalating deep-fry shaders, IQ decay telemetry,
            sound effects, TTS voiceover, and live meme remixing.
          </p>

          {/* Real-time Web Worker Model Preload Bar */}
          <div className="entry-progress-box">
            <div className="entry-progress-head">
              <span className="entry-progress-label">
                {status === 'ready' ? (
                  <>
                    <CpuIcon size={15} /> AI CORTEX ONLINE (VISION + LLM)
                  </>
                ) : status === 'error' ? (
                  <>
                    <BoltIcon size={15} /> INSTANT WARMUP ENGINE READY
                  </>
                ) : (
                  <>
                    <CpuIcon size={15} /> {message || 'PRELOADING NEURAL MODELS...'}
                  </>
                )}
              </span>
              <span className="entry-progress-pct">
                {status === 'ready' ? '100%' : status === 'error' ? 'OFFLINE' : `${progress}%`}
              </span>
            </div>

            <div className="entry-progress-track">
              <div
                className={`entry-progress-fill ${status === 'ready' ? 'is-ready' : status === 'error' ? 'is-fallback' : ''}`}
                style={{ width: `${status === 'ready' ? 100 : status === 'error' ? 100 : Math.max(4, progress)}%` }}
              />
            </div>

            <p className="entry-progress-note">
              {status === 'ready'
                ? 'Local ViT-GPT2 + DistilGPT2 models are cached in memory and ready.'
                : 'No need to wait — Instant Warmup Engine serves memes immediately while local AI finishes loading.'}
            </p>
          </div>

          <div className="entry-controls">
            <button type="button" className="btn-enter" onClick={onEnter}>
              [ ENTER THE ROT ]
            </button>

            <button
              type="button"
              className={`btn-safe-pre ${safeMode ? 'is-active' : ''}`}
              onClick={onToggleSafeMode}
              title="Disable aggressive flashing, shaking, and chromatic motion effects"
            >
              <ShieldIcon size={16} />
              <span>SAFE MODE: {safeMode ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="entry-shortcuts">
            <span><kbd>↑</kbd>/<kbd>↓</kbd> or <kbd>SPACE</kbd> Scroll</span>
            <span><kbd>M</kbd> Mute</span>
            <span><kbd>T</kbd> TTS</span>
            <span><kbd>S</kbd> Save</span>
            <span><kbd>R</kbd> Reroll</span>
            <span>DROP ANY IMAGE TO INJECT</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EntryScreen;
