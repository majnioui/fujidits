import type { FilmSim } from "../lib/filmsims";
import type { Adjustments } from "../lib/adjust";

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

function SliderRow({
  label,
  min,
  max,
  value,
  disabled,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <div className="slider-row">
      <span className="mono slider-label">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <output>{min < 0 && value > 0 ? `+${value}` : value}</output>
    </div>
  );
}

function Segmented({
  label,
  options,
  selected,
  disabled,
  onChange,
}: {
  label: string;
  options: string[];
  selected: number;
  disabled?: boolean;
  onChange: (i: number) => void;
}) {
  return (
    <div className="seg-row">
      <span className="mono slider-label">{label}</span>
      <div className="segmented" role="group" aria-label={label}>
        {options.map((opt, i) => (
          <button
            key={opt}
            type="button"
            className={selected === i ? "is-on" : ""}
            disabled={disabled}
            onClick={() => onChange(i)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ToolRailProps {
  sim: FilmSim;
  strength: number;
  onStrength: (v: number) => void;
  adj: Adjustments;
  onAdj: (patch: Partial<Adjustments>) => void;
  copied: boolean;
  onCopyRecipe: () => void;
  onResetRecipe: () => void;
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
  adj,
  onAdj,
  copied,
  onCopyRecipe,
  onResetRecipe,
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
          <span className="mono slider-label">INT</span>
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
          <span>Recipe</span>
          <button type="button" className="link-btn mono" onClick={onResetRecipe}>
            Reset
          </button>
        </div>
        <Segmented
          label="GRAIN"
          options={["OFF", "WEAK", "STRONG"]}
          selected={adj.grain}
          disabled={!hasPhoto}
          onChange={(i) => onAdj({ grain: i as 0 | 1 | 2 })}
        />
        <Segmented
          label="SIZE"
          options={["SMALL", "LARGE"]}
          selected={adj.grainSize}
          disabled={!hasPhoto || adj.grain === 0}
          onChange={(i) => onAdj({ grainSize: i as 0 | 1 })}
        />
        <SliderRow
          label="COLOR"
          min={-4}
          max={4}
          value={adj.color}
          disabled={!hasPhoto}
          onChange={(v) => onAdj({ color: v })}
        />
        <SliderRow
          label="TONE H"
          min={-2}
          max={4}
          value={adj.toneHighlight}
          disabled={!hasPhoto}
          onChange={(v) => onAdj({ toneHighlight: v })}
        />
        <SliderRow
          label="TONE S"
          min={-2}
          max={4}
          value={adj.toneShadow}
          disabled={!hasPhoto}
          onChange={(v) => onAdj({ toneShadow: v })}
        />
        <SliderRow
          label="WB R·B"
          min={-9}
          max={9}
          value={adj.wbRB}
          disabled={!hasPhoto}
          onChange={(v) => onAdj({ wbRB: v })}
        />
        <SliderRow
          label="WB M·G"
          min={-9}
          max={9}
          value={adj.wbMG}
          disabled={!hasPhoto}
          onChange={(v) => onAdj({ wbMG: v })}
        />
        <Segmented
          label="FX BLUE"
          options={["OFF", "WEAK", "STRONG"]}
          selected={adj.fxBlue}
          disabled={!hasPhoto}
          onChange={(i) => onAdj({ fxBlue: i as 0 | 1 | 2 })}
        />
        <button type="button" className="btn" onClick={onCopyRecipe}>
          {copied ? "Copied to clipboard" : "Copy recipe link"}
        </button>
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
