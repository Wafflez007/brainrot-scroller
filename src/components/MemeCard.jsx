import { useState, useCallback } from 'react';
import MemeCanvas from '../MemeCanvas';
import {
  BoltIcon,
  CopyIcon,
  CpuIcon,
  DownloadIcon,
  HeartIcon,
  RefreshIcon,
  SlidersIcon,
} from './Icons';

const MemeCard = ({
  meme,
  index,
  isSaved,
  isRegenerating,
  safeMode,
  onToggleSave,
  onRegenerate,
  onOpenRemix,
  onNotify,
  onFallbackImage,
  onRenderedUrl,
}) => {
  const [renderedUrl, setRenderedUrl] = useState('');

  const handleRendered = useCallback(
    (url) => {
      setRenderedUrl(url);
      onRenderedUrl?.(meme.id, url);
    },
    [meme.id, onRenderedUrl]
  );

  const handleDownload = useCallback(() => {
    if (!renderedUrl) return;
    const link = document.createElement('a');
    link.href = renderedUrl;
    link.download = `brainrot-meme-${meme.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify?.('PNG DOWNLOADED');
  }, [renderedUrl, meme.id, onNotify]);

  const handleCopy = useCallback(async () => {
    if (!renderedUrl) return;
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        const res = await fetch(renderedUrl);
        const blob = await res.blob();
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
        onNotify?.('MEME COPIED TO CLIPBOARD');
        return;
      }
      throw new Error('Clipboard image unsupported');
    } catch {
      try {
        const textCaption = [meme.topText, meme.bottomText].filter(Boolean).join(' / ');
        await navigator.clipboard.writeText(textCaption);
        onNotify?.('CAPTION COPIED (IMAGE CLIPBOARD BLOCKED)');
      } catch {
        onNotify?.('CLIPBOARD UNAVAILABLE — USE DOWNLOAD');
      }
    }
  }, [renderedUrl, meme.topText, meme.bottomText, onNotify]);

  const activeChaosClass = safeMode ? '' : meme.chaosClass || '';
  const sourceBadge =
    meme.source === 'ai'
      ? { label: 'AI NEURAL', icon: <CpuIcon size={12} />, cls: 'badge-ai' }
      : meme.source === 'remix'
        ? { label: 'REMIXED', icon: <SlidersIcon size={12} />, cls: 'badge-remix' }
        : { label: 'WARMUP', icon: <BoltIcon size={12} />, cls: 'badge-warmup' };

  return (
    <section
      className="feed-slide"
      data-index={index}
      aria-label={`Meme ${index + 1}`}
    >
      <div className="meme-stage">
        {/* Main CRT Bezel Card */}
        <div className={`meme-card ${activeChaosClass}`}>
          <div className="meme-card-meta">
            <div className="meme-meta-left">
              <span className="meme-index">#{String(index + 1).padStart(3, '0')}</span>
              <span className={`meme-badge ${sourceBadge.cls}`}>
                {sourceBadge.icon}
                <span>{sourceBadge.label}</span>
              </span>
              {meme.format && <span className="meme-badge badge-format">{meme.format}</span>}
              {meme.sourceType === 'upload' && (
                <span className="meme-badge badge-upload">UPLOAD</span>
              )}
              {meme.sourceType === 'online' && (
                <span className="meme-badge badge-online">WEB</span>
              )}
            </div>

            <div className="meme-meta-right">
              <span className="meme-rot-tag">ROT {meme.rotLevel}%</span>
            </div>
          </div>

          <div className="meme-canvas-wrap">
            <MemeCanvas
              imageSrc={meme.image}
              topText={meme.topText}
              bottomText={meme.bottomText}
              effects={meme.effects}
              onRendered={handleRendered}
              onFallbackImage={(fallback) => onFallbackImage?.(meme.id, fallback)}
            />
            {isRegenerating && (
              <div className="meme-regen-overlay">
                <RefreshIcon size={28} spinning />
                <span>HALLUCINATING NEW ROT...</span>
              </div>
            )}
          </div>

          <div className="meme-card-footer">
            <span className="meme-source-label" title={meme.description || meme.label}>
              {meme.source === 'ai' && meme.description
                ? `VISION: "${meme.description}"`
                : `SRC: ${meme.label || 'LOCAL_FEED'}`}
            </span>
            <span className="meme-fx-summary">
              FRY:{meme.effects?.deepFry ?? 0} RGB:{meme.effects?.rgbSplit ?? 0} PX:{meme.effects?.pixelate ?? 0}
            </span>
          </div>
        </div>

        {/* TikTok-style Side Action Rail */}
        <aside className="action-rail" aria-label="Meme actions">
          <button
            type="button"
            className={`rail-btn ${isSaved ? 'is-saved' : ''}`}
            onClick={() => onToggleSave(meme)}
            title="Save to Vault (S)"
          >
            <HeartIcon filled={isSaved} size={22} />
            <span>{isSaved ? 'SAVED' : 'SAVE'}</span>
          </button>

          <button
            type="button"
            className="rail-btn"
            onClick={handleDownload}
            disabled={!renderedUrl}
            title="Download PNG (D)"
          >
            <DownloadIcon size={22} />
            <span>PNG</span>
          </button>

          <button
            type="button"
            className="rail-btn"
            onClick={handleCopy}
            disabled={!renderedUrl}
            title="Copy Image to Clipboard"
          >
            <CopyIcon size={22} />
            <span>COPY</span>
          </button>

          <button
            type="button"
            className="rail-btn"
            onClick={() => onRegenerate(meme)}
            disabled={isRegenerating}
            title="Regenerate Caption & Shaders (R)"
          >
            <RefreshIcon size={22} spinning={isRegenerating} />
            <span>REROLL</span>
          </button>

          <button
            type="button"
            className="rail-btn rail-btn-accent"
            onClick={() => onOpenRemix(meme)}
            title="Open Remix Studio"
          >
            <SlidersIcon size={22} />
            <span>REMIX</span>
          </button>
        </aside>
      </div>
    </section>
  );
};

export default MemeCard;
