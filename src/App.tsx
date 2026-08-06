import { useEffect, useRef, useState } from "react";
import { TopBar } from "./components/TopBar";
import { Stage } from "./components/Stage";
import { ToolRail } from "./components/ToolRail";
import { FilmDial } from "./components/FilmDial";
import { centeredCrop, isFullFrame } from "./components/CropOverlay";
import type { CropRect } from "./components/CropOverlay";
import { DEFAULT_SIM_ID, FILM_SIMS, getSim } from "./lib/filmsims";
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

export default function App() {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [simId, setSimId] = useState(DEFAULT_SIM_ID);
  const [strength, setStrength] = useState(1);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [draft, setDraft] = useState<CropRect | null>(null);
  const [mode, setMode] = useState<"idle" | "crop">("idle");
  const [aspect, setAspect] = useState<number | null>(null);
  const [compare, setCompare] = useState(false);
  const [longEdge, setLongEdge] = useState(0);
  const [format, setFormat] = useState<"jpeg" | "png">("jpeg");
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hot, setHot] = useState(false);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  const inputRef = useRef<HTMLInputElement>(null);
  const exportRef = useRef<{ engine: GradeEngine; canvas: HTMLCanvasElement } | null>(null);

  const sim = getSim(simId);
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
      setError("Not a readable image — try JPEG, PNG or WebP.");
    }
  }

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

  // Demo mode: /?demo loads the bundled test frame (also handy for a first run).
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("demo")) return;
    fetch("/demo.png")
      .then((r) => r.blob())
      .then((b) => loadFile(new File([b], "demo-frame.png", { type: "image/png" })))
      .catch(() => setError("Demo frame missing — run scripts/make-demo.mjs."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render a small contact sheet — one thumbnail per sim — whenever a new frame loads.
  useEffect(() => {
    if (!photo) {
      setThumbs({});
      return;
    }
    const canvas = document.createElement("canvas");
    const engine = new GradeEngine(canvas);
    engine.setImage(photo.bitmap);
    const fit = fitLongEdge(photo.width, photo.height, 216);
    canvas.width = fit.w;
    canvas.height = fit.h;
    const next: Record<string, string> = {};
    for (const s of FILM_SIMS) {
      engine.render(s.params, { crop: null, strength: 1, seed });
      next[s.id] = canvas.toDataURL("image/jpeg", 0.72);
    }
    engine.dispose();
    setThumbs(next);
  }, [photo, seed]);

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

  const cropped = photo ? croppedSize(photo.width, photo.height, crop) : null;
  const outSize = cropped ? fitLongEdge(cropped.w, cropped.h, longEdge) : null;
  const exportLabel = outSize ? `${outSize.w} × ${outSize.h}` : "—";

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
      engine.render(sim.params, { crop: cropToUV(crop), strength, seed });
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
    <div className="app">
      <TopBar
        photo={photo}
        compare={compare}
        onCompareDown={() => setCompare(true)}
        onCompareUp={() => setCompare(false)}
        onNew={() => inputRef.current?.click()}
      />
      <div className="bench">
        <Stage
          photo={photo}
          sim={sim}
          strength={strength}
          crop={crop}
          draft={draft}
          mode={mode}
          aspect={aspect}
          compare={compare}
          seed={seed}
          error={error}
          hot={hot}
          onDraftChange={setDraft}
          onBrowse={() => inputRef.current?.click()}
        />
        <ToolRail
          sim={sim}
          strength={strength}
          onStrength={setStrength}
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
  );
}
