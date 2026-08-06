import { useEffect, useRef } from "react";
import { GradeEngine } from "../lib/gl/engine";
import { cropToUV, croppedSize, fitLongEdge } from "../lib/image";
import type { Photo } from "../lib/image";
import type { FilmSim } from "../lib/filmsims";
import { CropOverlay } from "./CropOverlay";
import type { CropRect } from "./CropOverlay";

/** Longest edge of the preview backing store. */
const PREVIEW_EDGE = 2048;

interface StageProps {
  photo: Photo | null;
  sim: FilmSim;
  strength: number;
  crop: CropRect | null;
  draft: CropRect | null;
  mode: "idle" | "crop";
  aspect: number | null;
  compare: boolean;
  seed: number;
  error: string | null;
  hot: boolean;
  onDraftChange: (d: CropRect) => void;
  onBrowse: () => void;
}

export function Stage({
  photo,
  sim,
  strength,
  crop,
  draft,
  mode,
  aspect,
  compare,
  seed,
  error,
  hot,
  onDraftChange,
  onBrowse,
}: StageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GradeEngine | null>(null);
  const uploadedRef = useRef<ImageBitmap | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !photo) return;
    if (!engineRef.current) {
      engineRef.current = new GradeEngine(canvas);
    }
    const engine = engineRef.current;
    if (uploadedRef.current !== photo.bitmap) {
      engine.setImage(photo.bitmap);
      uploadedRef.current = photo.bitmap;
    }
    // While cropping, show the full frame so the overlay sits on the whole image.
    const activeCrop = mode === "crop" ? null : crop;
    const size = croppedSize(photo.width, photo.height, activeCrop);
    const disp = fitLongEdge(size.w, size.h, PREVIEW_EDGE);
    canvas.width = disp.w;
    canvas.height = disp.h;
    engine.render(sim.params, {
      crop: cropToUV(activeCrop),
      strength: compare ? 0 : strength,
      seed,
    });
  }, [photo, sim, strength, crop, mode, compare, seed]);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  if (!photo) {
    return (
      <div className="stage">
        <div
          className={`dropzone${hot ? " is-hot" : ""}`}
          role="button"
          tabIndex={0}
          onClick={onBrowse}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") onBrowse();
          }}
        >
          <p className="mono dropzone-hint">DARKROOM · IN CAMERA ONLY</p>
          <h1 className="dropzone-title">
            Drop a frame.
            <br />
            Pick a <em>film</em>.
          </h1>
          <p className="dropzone-sub">
            Thirteen Fujifilm film simulations, graded on your device. Nothing leaves the darkroom.
          </p>
          <p className="mono dropzone-hint">Click to browse · JPG PNG WebP</p>
          {error && <p className="mono dropzone-error">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="stage">
      <div className="canvas-box">
        <canvas ref={canvasRef} className="stage-canvas" aria-label="Graded frame preview" />
        {mode === "crop" && draft && (
          <CropOverlay
            draft={draft}
            imgW={photo.width}
            imgH={photo.height}
            aspect={aspect}
            onChange={onDraftChange}
          />
        )}
      </div>
    </div>
  );
}
