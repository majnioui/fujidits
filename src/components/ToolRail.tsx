import type { FilmSim } from "../lib/filmsims";

const ASPECTS: { label: string; value: number | null }[] = [
  { label: "FREE", value: null },
  { label: "3:2", value: 3 / 2 },
  { label: "4:3", value: 4 / 3 },
  { label: "1:1", value: 1 },
  { label: "16:9", value: 16 / 9 },
];

const SIZES: { label: string; value: number }[] = [
  { label: "ORIG", value: 0 },
  { label: "4096", value: 4096 },
  { label: "2560", value: 2560 },
  { label: "1920", value: 1920 },
  { label: "1080", value: 1080 },
];

interface ToolRailProps {
  sim: FilmSim;
  strength: number;
  onStrength: (v: number) => void;
  hasPhoto: boolean;
  hasCrop: boolean;
  mode: "idle" | "crop";
  aspect: number | null;
  onEnterCrop: () => void;
  onAspect: (a: number | null) => void;
  onApplyCrop: () => void;
  onClearCrop: () => void;
  longEdge: number;
  onLongEdge: (v: number) => void;
  format: "jpeg" | "png";
  onFormat: (f: "jpeg" | "png") => void;
  exportLabel: string;
  exporting: boolean;
  onExport: () => void;
}

export function ToolRail({
  sim,
  strength,
  onStrength,
  hasPhoto,
  hasCrop,
  mode,
  aspect,
  onEnterCrop,
  onAspect,
  onApplyCrop,
  onClearCrop,
  longEdge,
  onLongEdge,
  format,
  onFormat,
  exportLabel,
  exporting,
  onExport,
}: ToolRailProps) {
  return (
    <aside className="rail">
      <section className="rail-section">
        <div className="rail-heading mono">
          <span>Film simulation</span>
          <span className="value">{sim.index}</span>
        </div>
        <h2 className="sim-name">{sim.name}</h2>
        <p className="sim-desc">{sim.description}</p>
        <div className="slider-row">
          <span className="mono" style={{ color: "var(--color-ink-3)" }}>
            INT
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(strength * 100)}
            disabled={!hasPhoto}
            aria-label="Simulation intensity"
            onChange={(e) => onStrength(Number(e.target.value) / 100)}
          />
          <output>{Math.round(strength * 100)}</output>
        </div>
      </section>

      <section className="rail-section">
        <div className="rail-heading mono">
          <span>Crop</span>
          {hasCrop && mode === "idle" && <span className="value">SET</span>}
        </div>
        {mode === "crop" ? (
          <>
            <div className="preset-row">
              {ASPECTS.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  className={`preset${aspect === a.value ? " is-on" : ""}`}
                  onClick={() => onAspect(a.value)}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <div className="preset-row">
              <button type="button" className="btn btn-accent" onClick={onApplyCrop}>
                Apply
              </button>
              <button type="button" className="btn" onClick={onClearCrop}>
                Reset
              </button>
            </div>
          </>
        ) : (
          <div className="preset-row">
            <button type="button" className="btn" disabled={!hasPhoto} onClick={onEnterCrop}>
              Crop frame
            </button>
            {hasCrop && (
              <button type="button" className="btn" onClick={onClearCrop}>
                Clear
              </button>
            )}
          </div>
        )}
      </section>

      <section className="rail-section">
        <div className="rail-heading mono">
          <span>Output</span>
          <span className="value">{exportLabel}</span>
        </div>
        <div className="preset-row" role="group" aria-label="Long edge">
          {SIZES.map((s) => (
            <button
              key={s.label}
              type="button"
              className={`preset${longEdge === s.value ? " is-on" : ""}`}
              onClick={() => onLongEdge(s.value)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="Format">
          <button
            type="button"
            className={format === "jpeg" ? "is-on" : ""}
            onClick={() => onFormat("jpeg")}
          >
            JPEG
          </button>
          <button
            type="button"
            className={format === "png" ? "is-on" : ""}
            onClick={() => onFormat("png")}
          >
            PNG
          </button>
        </div>
        <button
          type="button"
          className="btn btn-accent"
          disabled={!hasPhoto || exporting}
          data-state={exporting ? "loading" : undefined}
          onClick={onExport}
        >
          {exporting ? "Developing…" : "Export frame"}
        </button>
      </section>
    </aside>
  );
}
