import { CanvasElement } from '../types/editor';

export interface SnapGuide {
  orientation: 'vertical' | 'horizontal';
  position: number;
}

export interface SnapResult {
  x: number;
  y: number;
  guides: SnapGuide[];
}

export function computeSnappedPosition(
  targetId: string,
  rawX: number,
  rawY: number,
  width: number,
  height: number,
  canvasWidth: number,
  canvasHeight: number,
  elements: CanvasElement[],
  threshold = 12
): SnapResult {
  const xCandidates: number[] = [0, canvasWidth / 2, canvasWidth, 48, canvasWidth - 48];
  const yCandidates: number[] = [0, canvasHeight / 2, canvasHeight, 48, canvasHeight - 48];

  for (const el of elements) {
    if (el.id === targetId || !el.visible) continue;
    xCandidates.push(el.x, el.x + el.width / 2, el.x + el.width);
    yCandidates.push(el.y, el.y + el.height / 2, el.y + el.height);
  }

  let bestX = rawX;
  let bestDx = threshold + 1;
  let snappedGuideX: number | null = null;

  const targetXs = [
    { offset: 0, val: rawX },
    { offset: width / 2, val: rawX + width / 2 },
    { offset: width, val: rawX + width },
  ];

  for (const cand of xCandidates) {
    for (const tx of targetXs) {
      const diff = Math.abs(tx.val - cand);
      if (diff <= threshold && diff < bestDx) {
        bestDx = diff;
        bestX = cand - tx.offset;
        snappedGuideX = cand;
      }
    }
  }

  let bestY = rawY;
  let bestDy = threshold + 1;
  let snappedGuideY: number | null = null;

  const targetYs = [
    { offset: 0, val: rawY },
    { offset: height / 2, val: rawY + height / 2 },
    { offset: height, val: rawY + height },
  ];

  for (const cand of yCandidates) {
    for (const ty of targetYs) {
      const diff = Math.abs(ty.val - cand);
      if (diff <= threshold && diff < bestDy) {
        bestDy = diff;
        bestY = cand - ty.offset;
        snappedGuideY = cand;
      }
    }
  }

  const guides: SnapGuide[] = [];
  if (snappedGuideX !== null) guides.push({ orientation: 'vertical', position: snappedGuideX });
  if (snappedGuideY !== null) guides.push({ orientation: 'horizontal', position: snappedGuideY });

  return { x: Math.round(bestX), y: Math.round(bestY), guides };
}
