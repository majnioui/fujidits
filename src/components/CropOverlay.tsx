import { useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { CropRect } from "../lib/crop";

type Corner = "nw" | "ne" | "sw" | "se";

const CORNERS: Corner[] = ["nw", "ne", "sw", "se"];
const MIN_PX = 32;

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), Math.max(min, max));
}

function resizeCorner(
  start: CropRect,
  corner: Corner,
  relX: number,
  relY: number,
  aspect: number | null,
  imgW: number,
  imgH: number,
): CropRect {
  // Work in image pixel space so aspect math is trivial.
  const ax = corner === "nw" || corner === "sw" ? start.x + start.w : start.x; // anchor x (px)
  const ay = corner === "nw" || corner === "ne" ? start.y + start.h : start.y; // anchor y (px)
  const anchorX = ax * imgW;
  const anchorY = ay * imgH;
  const px = clamp(relX * imgW, 0, imgW);
  const py = clamp(relY * imgH, 0, imgH);

  const dragE = corner === "ne" || corner === "se";
  const dragS = corner === "se" || corner === "sw";
  const maxW = dragE ? imgW - anchorX : anchorX;
  const maxH = dragS ? imgH - anchorY : anchorY;

  let w = clamp(Math.abs(px - anchorX), MIN_PX, maxW);
  let h = clamp(Math.abs(py - anchorY), MIN_PX, maxH);

  if (aspect) {
    h = w / aspect;
    if (h > maxH) {
      h = maxH;
      w = h * aspect;
    }
    if (w < MIN_PX) {
      w = MIN_PX;
      h = w / aspect;
    }
  }

  const x0 = dragE ? anchorX : anchorX - w;
  const y0 = dragS ? anchorY : anchorY - h;
  return { x: x0 / imgW, y: y0 / imgH, w: w / imgW, h: h / imgH };
}

interface DragState {
  kind: "move" | Corner;
  startX: number;
  startY: number;
  start: CropRect;
  box: DOMRect;
}

interface Props {
  draft: CropRect;
  imgW: number;
  imgH: number;
  aspect: number | null;
  onChange: (d: CropRect) => void;
}

export function CropOverlay({ draft, imgW, imgH, aspect, onChange }: Props) {
  const drag = useRef<DragState | null>(null);

  function begin(kind: "move" | Corner, e: ReactPointerEvent<HTMLElement>): void {
    e.preventDefault();
    e.stopPropagation();
    const overlay = (e.currentTarget as HTMLElement).closest(".crop-overlay");
    if (!overlay) return;
    drag.current = {
      kind,
      startX: e.clientX,
      startY: e.clientY,
      start: draft,
      box: overlay.getBoundingClientRect(),
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function move(e: ReactPointerEvent<HTMLElement>): void {
    const d = drag.current;
    if (!d) return;
    if (d.kind === "move") {
      const dx = (e.clientX - d.startX) / d.box.width;
      const dy = (e.clientY - d.startY) / d.box.height;
      onChange({
        ...d.start,
        x: clamp(d.start.x + dx, 0, 1 - d.start.w),
        y: clamp(d.start.y + dy, 0, 1 - d.start.h),
      });
      return;
    }
    const relX = (e.clientX - d.box.left) / d.box.width;
    const relY = (e.clientY - d.box.top) / d.box.height;
    onChange(resizeCorner(d.start, d.kind, relX, relY, aspect, imgW, imgH));
  }

  function end(): void {
    drag.current = null;
  }

  const style = {
    left: `${draft.x * 100}%`,
    top: `${draft.y * 100}%`,
    width: `${draft.w * 100}%`,
    height: `${draft.h * 100}%`,
  };

  return (
    <div className="crop-overlay">
      <div
        className="crop-rect"
        style={style}
        onPointerDown={(e) => begin("move", e)}
        onPointerMove={move}
        onPointerUp={end}
      >
        <div className="crop-grid" />
        {CORNERS.map((c) => (
          <span
            key={c}
            className="crop-handle"
            data-corner={c}
            onPointerDown={(e) => begin(c, e)}
            onPointerMove={move}
            onPointerUp={end}
          />
        ))}
      </div>
    </div>
  );
}
