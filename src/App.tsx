import { useEffect, useMemo, useRef, useState } from "react";
import { TopBar } from "./components/TopBar";
import { Stage } from "./components/Stage";
import { ToolRail } from "./components/ToolRail";
import { FilmDial } from "./components/FilmDial";
import { About } from "./components/About";
import { centeredCrop, isFullFrame } from "./lib/crop";
import type { CropRect } from "./lib/crop";
import { DEFAULT_SIM_ID, FILM_SIMS, getSim } from "./lib/filmsims";
import { DEFAULT_ADJUSTMENTS, mergeAdjustments } from "./lib/adjust";
import type { Adjustments } from "./lib/adjust";
import { decodeRecipe, encodeRecipe } from "./lib/recipe";
import { GradeEngine } from "./lib/gl/engine";
import {
  croppedSize,
  cropToUV,
  downloadBlob,
  fitLongEdge,
  loadPhoto,
} from "./lib/image";
import type { Photo } from "./lib/image";

const FULL: CropRect = { x: 0, y: 0, w: 1, h: 1 };

// A shared recipe link boots the app straight into that look.
const initialRecipe = decodeRecipe(window.location.hash);

const defaultRecipeEncoded = encodeRecipe({
  simId: DEFAULT_SIM_ID,
  strength: 1,
  adj: DEFAULT_ADJUSTMENTS,
});

export default function App() {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [simId, setSimId] = useState(initialRecipe?.simId ?? DEFAULT_SIM_ID);
  const [strength, setStrength] = useState(initialRecipe?.strength ?? 1);
  const [adj, setAdj] = useState<Adjustments>(initialRecipe?.adj ?? DEFAULT_ADJUSTMENTS);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [draft, setDraft] = useState<CropRect | null>(null);
  const [mode, setMode] = useState<"idle" | "crop">("idle");
  const [aspect, setAspect] = useState<number | null>(null);
  const [compare, setCompare] = useState(false);
  const [split, setSplit] = useState<number | null>(null);
  const [longEdge, setLongEdge] = useState(0);
  const [format, setFormat] = useState<"jpeg" | "png">("jpeg");
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hot, setHot] = useState(false);
  const [copied, setCopied] = useState(false);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  // Feeds the dial thumbnails before the user imports a frame. Never shown on stage.
  const [thumbSource, setThumbSource] = useState<Photo | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const exportRef = useRef<{ engine: GradeEngine; canvas: HTMLCanvasElement } | null>(null);

  const sim = getSim(simId);
  const grade = useMemo(() => mergeAdjustments(sim.params, adj), [sim, adj]);
  const seed = photo ? (photo.width * 31 + photo.height) % 997 : 1;

  async function loadFile(file: File): Promise<void> {
    setError(null);
    try {
      const next = await loadPhoto(file);
      setPhoto(next);
      setCrop(null);
      setDraft(null);
      setMode("idle");
      setAspect(null);
      setCompare(false);
    } catch {
      setError("Not a readable image - try JPEG, PNG or WebP.");
    }
  }

  // On boot, use the bundled example frame only to populate the film dial -
  // the stage keeps the dropzone until the user imports their own frame.
  // ?demo loads the synthetic test card onto the stage instead (dev helper).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("demo")) {
      fetch("/demo.png")
        .then((r) => {
          if (!r.ok) throw new Error("missing");
          return r.blob();
        })
        .then((b) => loadFile(new File([b], "demo-photo.png", { type: b.type })))
        .catch(() => {});
      return;
    }
    fetch("/example.jpg")
      .then((r) => {
        if (!r.ok) throw new Error("missing");
        return r.blob();
      })
      .then((b) => loadPhoto(new File([b], "example.jpg", { type: b.type })))
      .then((p) => setThumbSource(p))
      .catch(() => {
        /* no bundled frame - dial shows placeholder tiles */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drag a frame anywhere onto the window.
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      setHot(true);
    };
    const onDragLeave = (e: DragEvent) => {
      if (!e.relatedTarget) setHot(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      setHot(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) void loadFile(file);
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  // Keep the URL hash in sync so the current look is always shareable -
  // but only once it diverges from the defaults; a default look gets a clean URL.
  useEffect(() => {
    const encoded = encodeRecipe({ simId, strength, adj });
    if (encoded === defaultRecipeEncoded) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } else {
      window.history.replaceState(null, "", `#r=${encoded}`);
    }
  }, [simId, strength, adj]);

  // Render a small contact sheet - one thumbnail per sim - from the current
  // frame, or the bundled example until one is imported.
  useEffect(() => {
    const source = photo ?? thumbSource;
    if (!source) {
      setThumbs({});
      return;
    }
    const thumbSeed = (source.width * 31 + source.height) % 997;
    const canvas = document.createElement("canvas");
    const engine = new GradeEngine(canvas);
    engine.setImage(source.bitmap);
    const fit = fitLongEdge(source.width, source.height, 216);
    canvas.width = fit.w;
    canvas.height = fit.h;
    const next: Record<string, string> = {};
    for (const s of FILM_SIMS) {
      engine.render(s.params, { crop: null, strength: 1, seed: thumbSeed, split: 0 });
      next[s.id] = canvas.toDataURL("image/jpeg", 0.72);
    }
    engine.dispose();
    setThumbs(next);
  }, [photo, thumbSource]);

  function enterCrop(): void {
    if (!photo) return;
    setDraft(crop ?? FULL);
    setAspect(null);
    setMode("crop");
  }

  function pickAspect(a: number | null): void {
    if (!photo) return;
    setAspect(a);
    setDraft(centeredCrop(photo.width, photo.height, a));
  }

  function applyCrop(): void {
    if (draft) setCrop(isFullFrame(draft) ? null : draft);
    setDraft(null);
    setMode("idle");
  }

  function clearCrop(): void {
    setCrop(null);
    setDraft(mode === "crop" ? FULL : null);
    setAspect(null);
  }

  function patchAdj(patch: Partial<Adjustments>): void {
    setAdj((a) => ({ ...a, ...patch }));
  }

  function resetRecipe(): void {
    setAdj({ ...DEFAULT_ADJUSTMENTS });
  }

  async function copyRecipe(): Promise<void> {
    const url = `${window.location.origin}${window.location.pathname}#r=${encodeRecipe({ simId, strength, adj })}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const cropped = photo ? croppedSize(photo.width, photo.height, crop) : null;
  const outSize = cropped ? fitLongEdge(cropped.w, cropped.h, longEdge) : null;
  const exportLabel = outSize ? `${outSize.w} × ${outSize.h}` : "-";

  async function handleExport(): Promise<void> {
    if (!photo || exporting) return;
    setExporting(true);
    try {
      if (!exportRef.current) {
        const canvas = document.createElement("canvas");
        exportRef.current = { engine: new GradeEngine(canvas), canvas };
      }
      const { engine, canvas } = exportRef.current;
      engine.setImage(photo.bitmap);
      const size = fitLongEdge(
        croppedSize(photo.width, photo.height, crop).w,
        croppedSize(photo.width, photo.height, crop).h,
        longEdge,
      );
      canvas.width = size.w;
      canvas.height = size.h;
      engine.render(grade, { crop: cropToUV(crop), strength, seed, split: 0 });
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, `image/${format}`, 0.92),
      );
      if (blob) {
        const ext = format === "jpeg" ? "jpg" : "png";
        downloadBlob(blob, `${photo.name}-${sim.id}.${ext}`);
      }
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <div className="app" role="main">
        <TopBar
        photo={photo}
        compare={compare}
        splitOn={split !== null}
        onCompareDown={() => setCompare(true)}
        onCompareUp={() => setCompare(false)}
        onToggleSplit={() => setSplit((s) => (s === null ? 0.5 : null))}
        onNew={() => inputRef.current?.click()}
      />
      <div className="bench">
        <Stage
          photo={photo}
          grade={grade}
          strength={strength}
          crop={crop}
          draft={draft}
          mode={mode}
          aspect={aspect}
          compare={compare}
          split={split}
          seed={seed}
          error={error}
          hot={hot}
          onDraftChange={setDraft}
          onSplitChange={setSplit}
          onBrowse={() => inputRef.current?.click()}
        />
        <ToolRail
          sim={sim}
          strength={strength}
          onStrength={setStrength}
          adj={adj}
          onAdj={patchAdj}
          copied={copied}
          onCopyRecipe={() => void copyRecipe()}
          onResetRecipe={resetRecipe}
          hasPhoto={!!photo}
          hasCrop={!!crop}
          mode={mode}
          aspect={aspect}
          onEnterCrop={enterCrop}
          onAspect={pickAspect}
          onApplyCrop={applyCrop}
          onClearCrop={clearCrop}
          longEdge={longEdge}
          onLongEdge={setLongEdge}
          format={format}
          onFormat={setFormat}
          exportLabel={exportLabel}
          exporting={exporting}
          onExport={() => void handleExport()}
        />
      </div>
      <FilmDial selected={simId} thumbs={thumbs} onSelect={setSimId} />
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void loadFile(file);
          e.target.value = "";
        }}
      />
      </div>
      <About />
    </>
  );
}
