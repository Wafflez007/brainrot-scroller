import { useState, useRef, useEffect } from 'react';
import {
  BoltIcon,
  CameraIcon,
  CpuIcon,
  GlobeIcon,
  ShieldIcon,
  SlidersIcon,
  TtsIcon,
  UploadIcon,
  VaultIcon,
  VolumeIcon,
} from './Icons';

const HudHeader = ({
  metrics,
  aiState,
  prefs,
  manualChaos,
  vaultCount,
  onlineLoading,
  faceSurvivalOn,
  health,
  isSmiling,
  onToggleFaceSurvival,
  onToggleMute,
  onVolumeChange,
  onToggleTts,
  onToggleSafeMode,
  onToggleOnline,
  onToggleInstantMode,
  onManualChaosChange,
  onUploadClick,
  onOpenVault,
}) => {
  const [openMenu, setOpenMenu] = useState(null); // 'audio' | 'chaos' | null
  const hudRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (hudRef.current && !hudRef.current.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleMenu = (name) => {
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  const aiPillLabel = prefs.instantMode
    ? 'INSTANT'
    : aiState.status === 'ready'
      ? 'AI READY'
      : aiState.status === 'error'
        ? 'INSTANT'
        : `AI ${aiState.progress}%`;

  const isAiActive = !prefs.instantMode && aiState.status === 'ready';

  return (
    <header className="hud-header" ref={hudRef}>
      {/* Left: Brand & Brainrot Telemetry */}
      <div className="hud-left">
        <div className="hud-brand">
          <span className="hud-brand-dot" style={{ backgroundColor: metrics.tier.color }} />
          <span className="hud-title">BRAINROT_FEED</span>
        </div>

        <div className="hud-telemetry">
          <div className="hud-stat">
            <span className="hud-stat-label">IQ</span>
            <span
              className="hud-stat-value"
              style={{ color: metrics.iq <= 40 ? '#ff2a55' : metrics.iq <= 80 ? '#ffb000' : '#39ff14' }}
            >
              {metrics.iq}
            </span>
          </div>

          <div className="hud-rot-meter" title={`Rot Level: ${metrics.rotLevel}% (${metrics.tier.label})`}>
            <div className="hud-rot-head">
              <span className="hud-tier-badge" style={{ color: metrics.tier.color, borderColor: metrics.tier.color }}>
                {metrics.tier.label}
              </span>
              <span className="hud-rot-pct">{metrics.rotLevel}%</span>
            </div>
            <div className="hud-rot-track">
              <div
                className="hud-rot-fill"
                style={{
                  width: `${metrics.rotLevel}%`,
                  backgroundColor: metrics.tier.color,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Right: Interactive Controls */}
      <div className="hud-controls">
        {/* AI / Instant Engine Switch */}
        <button
          type="button"
          className={`hud-pill ${isAiActive ? 'is-ai-ready' : 'is-warmup'}`}
          onClick={onToggleInstantMode}
          title={
            prefs.instantMode
              ? 'Instant Warmup Mode forced ON — click to allow Neural AI'
              : aiState.status === 'ready'
                ? 'Local Neural AI active — click to switch to Instant Mode'
                : `${aiState.message || 'Loading models...'} (Click to force Instant Mode)`
          }
        >
          {isAiActive ? <CpuIcon size={14} /> : <BoltIcon size={14} />}
          <span>{aiPillLabel}</span>
        </button>

        {/* Audio & Volume Popover */}
        <div className="hud-popover-anchor">
          <button
            type="button"
            className={`hud-icon-btn ${prefs.muted ? 'is-danger' : 'is-active'}`}
            onClick={() => toggleMenu('audio')}
            title="Audio & Volume Controls (M to Mute)"
          >
            <VolumeIcon muted={prefs.muted} size={17} />
          </button>

          {openMenu === 'audio' && (
            <div className="hud-popover">
              <div className="popover-row">
                <span>AUDIO OUTPUT</span>
                <button type="button" className="popover-mini-btn" onClick={onToggleMute}>
                  {prefs.muted ? 'UNMUTE' : 'MUTE'}
                </button>
              </div>
              <label className="popover-slider-label">
                <span>VOLUME: {Math.round(prefs.volume * 100)}%</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(prefs.volume * 100)}
                  onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
                />
              </label>
            </div>
          )}
        </div>

        {/* TTS Toggle */}
        <button
          type="button"
          className={`hud-icon-btn ${prefs.ttsEnabled ? 'is-magenta' : ''}`}
          onClick={onToggleTts}
          title="Toggle Browser TTS Caption Voiceover (T)"
        >
          <TtsIcon size={17} />
          <span className="hud-btn-text">TTS</span>
        </button>

        {/* Chaos Override Popover */}
        <div className="hud-popover-anchor">
          <button
            type="button"
            className={`hud-icon-btn ${manualChaos !== null ? 'is-amber' : ''}`}
            onClick={() => toggleMenu('chaos')}
            title="Chaos Intensity Override"
          >
            <SlidersIcon size={17} />
            <span className="hud-btn-text">{manualChaos !== null ? `${manualChaos}%` : 'AUTO'}</span>
          </button>

          {openMenu === 'chaos' && (
            <div className="hud-popover">
              <div className="popover-row">
                <span>CHAOS ENGINE</span>
                <button
                  type="button"
                  className={`popover-mini-btn ${manualChaos === null ? 'is-selected' : ''}`}
                  onClick={() => onManualChaosChange(null)}
                >
                  AUTO-ESCALATE
                </button>
              </div>
              <label className="popover-slider-label">
                <span>MANUAL ROT: {manualChaos ?? metrics.rotLevel}%</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={manualChaos ?? metrics.rotLevel}
                  onChange={(e) => onManualChaosChange(Number(e.target.value))}
                />
              </label>
              <p className="popover-hint">
                Controls deep-fry, RGB split, pixelation, and motion chaos on upcoming memes.
              </p>
            </div>
          )}
        </div>

        {/* Smile-to-Survive Webcam Mode */}
        <button
          type="button"
          className={`hud-icon-btn ${faceSurvivalOn ? (isSmiling ? 'is-active' : 'is-danger') : ''}`}
          onClick={onToggleFaceSurvival}
          title="Toggle Smile-to-Survive Webcam Mode (MediaPipe Face Tracking)"
        >
          <CameraIcon size={17} />
          <span className="hud-btn-text">
            {faceSurvivalOn ? `${Math.round(health)}%` : 'CAM'}
          </span>
        </button>

        {/* Online Meme Templates Toggle */}
        <button
          type="button"
          className={`hud-icon-btn ${prefs.onlineTemplates ? 'is-cyan' : ''}`}
          onClick={onToggleOnline}
          title="Toggle Online Meme Templates (Imgflip API with local fallback)"
        >
          <GlobeIcon size={17} />
          <span className="hud-btn-text">{onlineLoading ? '...' : 'WEB'}</span>
        </button>

        {/* Upload Photo */}
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onUploadClick}
          title="Upload your own photo into the rot feed (or drag & drop)"
        >
          <UploadIcon size={17} />
          <span className="hud-btn-text">ADD</span>
        </button>

        {/* Safe Mode Toggle */}
        <button
          type="button"
          className={`hud-icon-btn ${prefs.safeMode ? 'is-safe' : ''}`}
          onClick={onToggleSafeMode}
          title="Safe Mode: disables flashing, rainbow, and shake animations"
        >
          <ShieldIcon size={17} />
          <span className="hud-btn-text">SAFE</span>
        </button>

        {/* Saved Vault */}
        <button
          type="button"
          className={`hud-icon-btn hud-vault-btn ${vaultCount > 0 ? 'is-active' : ''}`}
          onClick={onOpenVault}
          title="Open Saved Meme Vault"
        >
          <VaultIcon size={17} />
          <span className="hud-vault-count">{vaultCount}</span>
        </button>
      </div>
    </header>
  );
};

export default HudHeader;
