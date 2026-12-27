import { useState, useCallback } from 'react';
import MemeCanvas from '../MemeCanvas';
import { CloseIcon, DownloadIcon, SlidersIcon, TrashIcon } from './Icons';

const VaultTile = ({ meme, onRemix, onDelete, onNotify }) => {
  const [url, setUrl] = useState('');

  const handleRendered = useCallback((dataUrl) => {
    setUrl(dataUrl);
  }, []);

  const handleDownload = () => {
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = `brainrot-vault-${meme.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify?.('VAULT PNG DOWNLOADED');
  };

  return (
    <div className="vault-tile">
      <MemeCanvas
        imageSrc={meme.image}
        topText={meme.topText}
        bottomText={meme.bottomText}
        effects={meme.effects}
        onRendered={handleRendered}
      />
      <div className="vault-tile-actions">
        <button type="button" onClick={handleDownload} disabled={!url} title="Download PNG">
          <DownloadIcon size={15} /> PNG
        </button>
        <button type="button" onClick={() => onRemix(meme)} title="Remix Meme">
          <SlidersIcon size={15} /> REMIX
        </button>
        <button type="button" className="is-danger" onClick={() => onDelete(meme.id)} title="Remove from Vault">
          <TrashIcon size={15} />
        </button>
      </div>
    </div>
  );
};

const SavedVault = ({ items, onClose, onDelete, onClearAll, onRemix, onNotify }) => {
  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Saved Meme Vault">
      <aside className="vault-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">// SAVED_VAULT ({items.length})</h2>
            <p className="modal-subtitle">PERSISTED LOCALLY IN BROWSER STORAGE</p>
          </div>
          <div className="vault-header-btns">
            {items.length > 0 && (
              <button type="button" className="btn-danger-sm" onClick={onClearAll}>
                CLEAR ALL
              </button>
            )}
            <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close Vault">
              <CloseIcon size={20} />
            </button>
          </div>
        </div>

        <div className="vault-body">
          {items.length === 0 ? (
            <div className="vault-empty">
              <p>&gt; NO ARTIFACTS ARCHIVED YET.</p>
              <p className="vault-empty-hint">
                Press <kbd>S</kbd> or click the Heart button on any meme to store it here permanently.
              </p>
            </div>
          ) : (
            <div className="vault-grid">
              {items.map((meme) => (
                <VaultTile
                  key={meme.id}
                  meme={meme}
                  onRemix={(m) => {
                    onClose();
                    onRemix(m);
                  }}
                  onDelete={onDelete}
                  onNotify={onNotify}
                />
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

export default SavedVault;
