import type { Photo } from "../lib/image";

interface TopBarProps {
  photo: Photo | null;
  compare: boolean;
  onCompareDown: () => void;
  onCompareUp: () => void;
  onNew: () => void;
}

export function TopBar({ photo, compare, onCompareDown, onCompareUp, onNew }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="wordmark">
        <span className="rec-dot" aria-hidden="true" />
        FUJIDITS
      </div>
      <p className="mono topbar-file">
        {photo
          ? `${photo.name} · ${photo.width} × ${photo.height} · ${photo.sizeKB} KB`
          : "No film loaded"}
      </p>
      <div className="topbar-actions">
        {photo && (
          <button type="button" className="btn" onClick={onNew}>
            New frame
          </button>
        )}
        <button
          type="button"
          className="btn"
          disabled={!photo}
          onPointerDown={onCompareDown}
          onPointerUp={onCompareUp}
          onPointerLeave={onCompareUp}
        >
          {compare ? "Original" : "Hold · compare"}
        </button>
      </div>
    </header>
  );
}
