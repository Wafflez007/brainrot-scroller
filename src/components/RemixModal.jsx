import { useState, useCallback } from 'react';
import MemeCanvas from '../MemeCanvas';
import { CloseIcon, DownloadIcon, HeartIcon } from './Icons';

const RemixModal = ({ meme, onClose, onApply, onSaveToVault, onNotify }) => {
  const [topText, setTopText] = useState(meme.topText || '');
  const [bottomText, setBottomText] = useState(meme.bottomText || '');
  const [effects, setEffects] = useState({
    deepFry: meme.effects?.deepFry ?? 0,
    rgbSplit: meme.effects?.rgbSplit ?? 0,
    pixelate: meme.effects?.pixelate ?? 0,
    scanlines: meme.effects?.scanlines ?? 18,
    font: meme.effects?.font || 'Anton',
  });
  const [previewUrl, setPreviewUrl] = useState('');

  const handleRendered = useCallback((url) => {
    setPreviewUrl(url);
  }, []);

  const updateEffect = (key, value) => {
    setEffects((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (preset) => {
    if (preset === 'clean') {
      setEffects((prev) => ({ ...prev, deepFry: 0, rgbSplit: 0, pixelate: 0, scanlines: 0 }));
    } else if (preset === 'crt') {
      setEffects((prev) => ({ ...prev, deepFry: 25, rgbSplit: 30, pixelate: 0, scanlines: 75, font: 'VT323' }));
    } else if (preset === 'lobotomy') {
      setEffects((prev) => ({ ...prev, deepFry: 100, rgbSplit: 85, pixelate: 65, scanlines: 60 }));
    }
  };

  const buildUpdatedMeme = () => ({
    ...meme,
    topText: topText.toUpperCase(),
    bottomText: bottomText.toUpperCase(),
    effects,
    source: 'remix',
  });

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = `brainrot-remix-${meme.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify?.('REMIX PNG DOWNLOADED');
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Meme Remix Studio">
      <div className="remix-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">// REMIX_STUDIO.EXE</h2>
            <p className="modal-subtitle">EDIT CAPTION &amp; DISTORTION SHADERS IN REAL TIME</p>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close Remix Studio">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="remix-body">
          <div className="remix-preview-col">
            <MemeCanvas
              imageSrc={meme.image}
              topText={topText}
              bottomText={bottomText}
              effects={effects}
              onRendered={handleRendered}
            />
          </div>

          <div className="remix-controls-col">
            <label className="remix-field">
              <span>TOP CAPTION</span>
              <input
                type="text"
                value={topText}
                onChange={(e) => setTopText(e.target.value)}
                placeholder="POV: SOMETHING UNHINGED..."
                maxLength={120}
              />
            </label>

            <label className="remix-field">
              <span>BOTTOM CAPTION</span>
              <input
                type="text"
                value={bottomText}
                onChange={(e) => setBottomText(e.target.value)}
                placeholder="BOTTOM TEXT..."
                maxLength={120}
              />
            </label>

            <div className="remix-font-row">
              <span>FONT</span>
              <div className="remix-btn-group">
                <button
                  type="button"
                  className={effects.font === 'Anton' ? 'is-selected' : ''}
                  onClick={() => updateEffect('font', 'Anton')}
                >
                  ANTON (CLASSIC)
                </button>
                <button
                  type="button"
                  className={effects.font === 'VT323' ? 'is-selected' : ''}
                  onClick={() => updateEffect('font', 'VT323')}
                >
                  VT323 (TERMINAL)
                </button>
              </div>
            </div>

            <div className="remix-presets">
              <span>PRESETS</span>
              <div className="remix-btn-group">
                <button type="button" onClick={() => applyPreset('clean')}>CLEAN</button>
                <button type="button" onClick={() => applyPreset('crt')}>CRT GLITCH</button>
                <button type="button" onClick={() => applyPreset('lobotomy')}>MAX DEEP-FRY</button>
              </div>
            </div>

            <div className="remix-sliders">
              <label className="remix-slider-row">
                <span>DEEP-FRY <strong>{effects.deepFry}%</strong></span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={effects.deepFry}
                  onChange={(e) => updateEffect('deepFry', Number(e.target.value))}
                />
              </label>

              <label className="remix-slider-row">
                <span>RGB CHROMATIC SPLIT <strong>{effects.rgbSplit}%</strong></span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={effects.rgbSplit}
                  onChange={(e) => updateEffect('rgbSplit', Number(e.target.value))}
                />
              </label>

              <label className="remix-slider-row">
                <span>JPEG CRUST / PIXELATE <strong>{effects.pixelate}%</strong></span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={effects.pixelate}
                  onChange={(e) => updateEffect('pixelate', Number(e.target.value))}
                />
              </label>

              <label className="remix-slider-row">
                <span>CRT SCANLINES <strong>{effects.scanlines}%</strong></span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={effects.scanlines}
                  onChange={(e) => updateEffect('scanlines', Number(e.target.value))}
                />
              </label>
            </div>

            <div className="remix-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onApply(buildUpdatedMeme());
                  onClose();
                }}
              >
                APPLY TO FEED
              </button>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => onSaveToVault(buildUpdatedMeme())}
              >
                <HeartIcon size={16} /> SAVE TO VAULT
              </button>

              <button
                type="button"
                className="btn-secondary"
                onClick={handleDownload}
                disabled={!previewUrl}
              >
                <DownloadIcon size={16} /> PNG
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RemixModal;
