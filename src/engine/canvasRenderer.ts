import { drawCoverShade, drawCoverStamp, drawInvitationFrame, invitations } from '../constants/coinInvitation';
import { DESIGN_THEMES } from '../constants/designThemes';
import { THEME_FILTERS } from '../constants/themeFilters';
import { buildThemeFrame, drawThemeCard, drawThemeOrnament, drawWindowBar } from './themeArtwork';
import { drawThemeTint, getThemePhoto } from './themePhoto';
import {
  BadgeElement,
  BackgroundConfig,
  CanvasElement,
  DEFAULT_SS_EVENT_INFO,
  EffectOverlayType,
  GuildInfo,
  ImageElement,
  InfoCardElement,
  InfoRow,
  Project,
  ShapeElement,
  SsEventInfo,
  WatermarkConfig,
} from '../types/editor';
import { drawRoundedRectPath, drawTextElement, hexToRgba } from './textLayout';
import { drawSeasonalShape } from './seasonalShapes';
import { drawStreetPart } from './streetParts';
import { drawGuildPart } from './guildParts';

export type LoadedImageMap = Record<string, HTMLImageElement>;

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom: number,
  offsetX: number,
  offsetY: number
) {
  const imgRatio = img instanceof HTMLCanvasElement
    ? img.width / Math.max(1, img.height)
    : img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgRatio;
  }
  const rawDx = x + (w - drawW) / 2 + offsetX * (w * 0.45);
  const rawDy = y + (h - drawH) / 2 + offsetY * (h * 0.45);
  const dx = drawW >= w ? Math.max(x + w - drawW, Math.min(x, rawDx)) : rawDx;
  const dy = drawH >= h ? Math.max(y + h - drawH, Math.min(y, rawDy)) : rawDy;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  bg: BackgroundConfig,
  width: number,
  height: number,
  images: LoadedImageMap
) {
  ctx.save();

  if (bg.type === 'solid') {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, width, height);
  } else if (bg.type === 'gradient') {
    const rad = ((bg.gradientAngle - 90) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const half = Math.hypot(width, height) / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * half,
      cy - Math.sin(rad) * half,
      cx + Math.cos(rad) * half,
      cy + Math.sin(rad) * half
    );
    grad.addColorStop(0, bg.gradientFrom);
    grad.addColorStop(1, bg.gradientTo);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (bg.type === 'image') {
    ctx.fillStyle = bg.color || '#0f172a';
    ctx.fillRect(0, 0, width, height);
    const img = bg.imageAssetId ? images[bg.imageAssetId] : undefined;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      const filters: string[] = [];
      if (bg.imageBrightness !== 100) filters.push(`brightness(${bg.imageBrightness}%)`);
      if (bg.imageBlur > 0) filters.push(`blur(${bg.imageBlur}px)`);
      if (filters.length > 0) ctx.filter = filters.join(' ');
      drawCoverImage(ctx, img, 0, 0, width, height, bg.imageZoom, bg.imageOffsetX, bg.imageOffsetY);
      ctx.restore();
    }
  }

  // 文字を見やすくする暗幕・グラデーションオーバーレイ
  if (bg.overlayType !== 'none' && bg.overlayOpacity > 0) {
    ctx.save();
    if (bg.overlayType === 'solid') {
      ctx.fillStyle = hexToRgba(bg.overlayColor, bg.overlayOpacity);
      ctx.fillRect(0, 0, width, height);
    } else if (bg.overlayType === 'gradient-bottom') {
      const grad = ctx.createLinearGradient(0, height * 0.25, 0, height);
      grad.addColorStop(0, hexToRgba(bg.overlayColor, 0));
      grad.addColorStop(1, hexToRgba(bg.overlayColor, bg.overlayOpacity));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else if (bg.overlayType === 'gradient-left') {
      const grad = ctx.createLinearGradient(width * 0.75, 0, 0, 0);
      grad.addColorStop(0, hexToRgba(bg.overlayColor, 0));
      grad.addColorStop(1, hexToRgba(bg.overlayColor, bg.overlayOpacity));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else if (bg.overlayType === 'gradient-right') {
      const grad = ctx.createLinearGradient(width * 0.25, 0, width, 0);
      grad.addColorStop(0, hexToRgba(bg.overlayColor, 0));
      grad.addColorStop(1, hexToRgba(bg.overlayColor, bg.overlayOpacity));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else if (bg.overlayType === 'vignette') {
      const grad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.25,
        width / 2,
        height / 2,
        Math.hypot(width, height) * 0.6
      );
      grad.addColorStop(0, hexToRgba(bg.overlayColor, 0));
      grad.addColorStop(1, hexToRgba(bg.overlayColor, bg.overlayOpacity));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawImageElement(
  ctx: CanvasRenderingContext2D,
  el: ImageElement,
  images: LoadedImageMap,
  isExport: boolean
) {
  const { width, height } = el;
  const img = el.assetId ? images[el.assetId] : undefined;

  ctx.save();

  if (el.shadowEnabled) {
    ctx.shadowColor = 'rgba(2, 6, 23, 0.42)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 12;
  }

  // ポラロイド枠
  if (el.frameStyle === 'polaroid') {
    const pad = Math.max(12, el.borderWidth || 16);
    const bottomPad = Math.max(64, height * 0.16);
    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius || 6);
    ctx.fillStyle = el.borderColor || '#ffffff';
    ctx.fill();

    // 影をリセットして写真本体を描画
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    const photoX = pad;
    const photoY = pad;
    const photoW = Math.max(20, width - pad * 2);
    const photoH = Math.max(20, height - pad - bottomPad);

    ctx.save();
    ctx.beginPath();
    ctx.rect(photoX, photoY, photoW, photoH);
    ctx.clip();
    drawImageOrPlaceholder(ctx, img, el, photoX, photoY, photoW, photoH, isExport);
    ctx.restore();

    if (el.caption) {
      ctx.fillStyle = '#334155';
      ctx.font = `500 ${Math.round(Math.min(34, bottomPad * 0.45))}px "Yomogi", "Kiwi Maru", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.caption, width / 2, height - bottomPad / 2, width - pad * 2);
    }
    ctx.restore();
    return;
  }

  // マステ留めZINE写真フレーム（白台紙＋上部中央に斜めストライプマステ付き）
  if (el.frameStyle === 'taped-photo') {
    const pad = Math.max(12, Math.round(Math.min(width, height) * 0.036));
    const bottomPad = Math.max(38, Math.round(height * 0.095));
    drawRoundedRectPath(ctx, 0, 0, width, height, 4);
    ctx.fillStyle = '#fff9fb';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    const photoX = pad;
    const photoY = pad;
    const photoW = Math.max(20, width - pad * 2);
    const photoH = Math.max(20, height - pad - bottomPad);

    ctx.save();
    ctx.beginPath();
    ctx.rect(photoX, photoY, photoW, photoH);
    ctx.clip();
    drawImageOrPlaceholder(ctx, img, el, photoX, photoY, photoW, photoH, isExport);
    ctx.restore();

    if (el.caption) {
      ctx.fillStyle = '#1f121b';
      ctx.font = `700 ${Math.round(Math.min(28, bottomPad * 0.56))}px "Caveat", "Zen Kaku Gothic New", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.caption, pad + 4, height - bottomPad / 2, width - pad * 2 - 8);
    }

    // 上部中央に半透明ストライプマステを斜めに貼る
    const tapeW = Math.max(92, Math.min(180, width * 0.36));
    const tapeH = Math.max(26, Math.min(36, height * 0.065));
    const tapeAccent = el.borderColor && el.borderColor !== '#ffffff' ? el.borderColor : '#f472b6';
    ctx.save();
    ctx.translate(width * 0.5, pad * 0.35);
    ctx.rotate(-0.11);
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.rect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
    ctx.clip();
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
    ctx.fillStyle = tapeAccent;
    for (let sx = -tapeW; sx < tapeW; sx += 20) {
      ctx.beginPath();
      ctx.moveTo(sx, tapeH);
      ctx.lineTo(sx + 10, tapeH);
      ctx.lineTo(sx + 10 + tapeH, -tapeH);
      ctx.lineTo(sx + tapeH, -tapeH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
    return;
  }

  // 映画風シネスコ黒帯フレーム（上下12.5%レターボックス）
  if (el.frameStyle === 'cinema-bars') {
    const barH = Math.max(18, Math.round(height * 0.125));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    drawImageOrPlaceholder(ctx, img, el, 0, 0, width, height, isExport);
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, width, barH);
    ctx.fillRect(0, height - barH, width, barH);
    ctx.restore();
    ctx.restore();
    return;
  }

  // 斜め雑誌パノラマ帯フレーム（上下2色アクセントライン＋白枠＋写真は水平キープ！）
  if (el.frameStyle === 'slant-magazine') {
    const slope = Math.round(Math.min(44, height * 0.062));
    const accent = Math.max(5, el.borderWidth || 7);
    const whitePad = Math.max(8, Math.round(accent * 1.45));
    const outerTopL = slope;
    const outerTopR = 0;
    const outerBotR = height - slope;
    const outerBotL = height;

    // 1) 白い斜め台紙＋ドロップシャドウ
    ctx.beginPath();
    ctx.moveTo(0, outerTopL);
    ctx.lineTo(width, outerTopR);
    ctx.lineTo(width, outerBotR);
    ctx.lineTo(0, outerBotL);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // 2) 上端ミント＆下端コーラルピンクの2色雑誌アクセント帯
    ctx.beginPath();
    ctx.moveTo(0, outerTopL);
    ctx.lineTo(width, outerTopR);
    ctx.lineTo(width, outerTopR + accent);
    ctx.lineTo(0, outerTopL + accent);
    ctx.closePath();
    ctx.fillStyle = el.borderColor || '#16b5a8';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, outerBotL - accent);
    ctx.lineTo(width, outerBotR - accent);
    ctx.lineTo(width, outerBotR);
    ctx.lineTo(0, outerBotL);
    ctx.closePath();
    ctx.fillStyle = '#ff5c93';
    ctx.fill();

    // 3) 内側の斜めクリップに写真を水平のまま美しく描画
    const inset = accent + whitePad;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, outerTopL + inset);
    ctx.lineTo(width, outerTopR + inset);
    ctx.lineTo(width, outerBotR - inset);
    ctx.lineTo(0, outerBotL - inset);
    ctx.closePath();
    ctx.clip();
    drawImageOrPlaceholder(ctx, img, el, 0, inset * 0.5, width, height - inset, isExport);
    ctx.restore();

    ctx.restore();
    return;
  }

  // フィルムコマ風フレーム（35mm映画ストリップ）
  if (el.frameStyle === 'film') {
    const isWide = width >= height;
    const rail = Math.max(24, Math.round(Math.min(width, height) * 0.085));
    const sidePad = Math.max(10, Math.round(rail * 0.45));
    drawRoundedRectPath(ctx, 0, 0, width, height, Math.min(12, el.borderRadius || 6));
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // フィルムのパーフォレーション（送り穴）
    ctx.fillStyle = '#f8fafc';
    const holeW = Math.round(rail * 0.46);
    const holeH = Math.round(rail * 0.34);
    if (isWide) {
      const step = Math.max(28, holeW * 2.1);
      for (let hx = sidePad + 8; hx < width - sidePad - holeW; hx += step) {
        drawRoundedRectPath(ctx, hx, (rail - holeH) / 2, holeW, holeH, 3);
        ctx.fill();
        drawRoundedRectPath(ctx, hx, height - rail + (rail - holeH) / 2, holeW, holeH, 3);
        ctx.fill();
      }
      const px = sidePad;
      const py = rail;
      const pw = Math.max(20, width - sidePad * 2);
      const ph = Math.max(20, height - rail * 2);
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      drawImageOrPlaceholder(ctx, img, el, px, py, pw, ph, isExport);
      ctx.restore();
    } else {
      const step = Math.max(28, holeW * 2.1);
      for (let hy = sidePad + 8; hy < height - sidePad - holeW; hy += step) {
        drawRoundedRectPath(ctx, (rail - holeH) / 2, hy, holeH, holeW, 3);
        ctx.fill();
        drawRoundedRectPath(ctx, width - rail + (rail - holeH) / 2, hy, holeH, holeW, 3);
        ctx.fill();
      }
      const px = rail;
      const py = sidePad;
      const pw = Math.max(20, width - rail * 2);
      const ph = Math.max(20, height - sidePad * 2);
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      drawImageOrPlaceholder(ctx, img, el, px, py, pw, ph, isExport);
      ctx.restore();
    }

    if (el.borderWidth > 0) {
      drawRoundedRectPath(ctx, 0, 0, width, height, Math.min(12, el.borderRadius || 6));
      ctx.lineWidth = Math.min(6, el.borderWidth);
      ctx.strokeStyle = el.borderColor || '#334155';
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // クリップ形状を作成
  const buildClipPath = () => {
    if (buildThemeFrame(ctx, el.frameStyle, width, height)) return;
    if (el.frameStyle === 'circle') {
      ctx.beginPath();
      ctx.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
      ctx.closePath();
    } else if (el.frameStyle === 'arch') {
      const archR = Math.min(width / 2, height * 0.48);
      const bottomR = Math.min(18, el.borderRadius || 10);
      ctx.beginPath();
      ctx.moveTo(0, archR);
      ctx.ellipse(width / 2, archR, width / 2, archR, 0, Math.PI, 0);
      ctx.lineTo(width, height - bottomR);
      ctx.arcTo(width, height, width - bottomR, height, bottomR);
      ctx.lineTo(bottomR, height);
      ctx.arcTo(0, height, 0, height - bottomR, bottomR);
      ctx.closePath();
    } else if (el.frameStyle === 'diagonal') {
      const cut = Math.min(width, height) * 0.1;
      ctx.beginPath();
      ctx.moveTo(cut, 0);
      ctx.lineTo(width, 0);
      ctx.lineTo(width - cut, height);
      ctx.lineTo(0, height);
      ctx.closePath();
    } else if (el.frameStyle === 'rounded' || el.frameStyle === 'rpg') {
      drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    } else {
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.closePath();
    }
  };

  // 影用の下地塗り
  if (el.shadowEnabled) {
    buildClipPath();
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
  }

  // クリッピングして写真描画
  ctx.save();
  buildClipPath();
  ctx.clip();
  drawImageOrPlaceholder(ctx, img, el, 0, 0, width, height, isExport);
  ctx.restore();

  // 枠線
  if (el.borderWidth > 0 && el.frameStyle !== 'none') {
    buildClipPath();
    ctx.lineWidth = el.borderWidth;
    ctx.strokeStyle = el.borderColor;
    ctx.stroke();
  }

  if (el.frameStyle === 'pixel-window') {
    drawWindowBar(ctx, width, height, el.borderColor);
  }

  // RPG風コーナー飾り
  if (el.frameStyle === 'rpg') {
    const corner = Math.min(34, width * 0.08, height * 0.08);
    ctx.save();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = Math.max(3, el.borderWidth + 1);
    const pad = 10;
    // 左上
    ctx.beginPath();
    ctx.moveTo(pad, pad + corner);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + corner, pad);
    // 右上
    ctx.moveTo(width - pad - corner, pad);
    ctx.lineTo(width - pad, pad);
    ctx.lineTo(width - pad, pad + corner);
    // 左下
    ctx.moveTo(pad, height - pad - corner);
    ctx.lineTo(pad, height - pad);
    ctx.lineTo(pad + corner, height - pad);
    // 右下
    ctx.moveTo(width - pad - corner, height - pad);
    ctx.lineTo(width - pad, height - pad);
    ctx.lineTo(width - pad, height - pad - corner);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

let cachedFilmGrainTile: HTMLCanvasElement | null = null;

function getFilmGrainTile(): HTMLCanvasElement {
  if (cachedFilmGrainTile) return cachedFilmGrainTile;
  const size = 128;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  if (tctx) {
    const imgData = tctx.createImageData(size, size);
    const data = imgData.data;
    let seed = 1337;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = (seed & 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    tctx.putImageData(imgData, 0, 0);
  }
  cachedFilmGrainTile = tile;
  return tile;
}

function getPhotoFilterCss(preset: ImageElement['photoFilter'], intensity = 1): string {
  const k = Math.max(0, Math.min(1, intensity));
  if (k <= 0.01) return '';
  const lerp = (base: number, target: number) => Math.round(base + (target - base) * k);
  const spec = preset && THEME_FILTERS[preset];
  if (spec) {
    return [
      `brightness(${lerp(100, spec.brightness)}%)`,
      `contrast(${lerp(100, spec.contrast)}%)`,
      `saturate(${lerp(100, spec.saturation)}%)`,
      `sepia(${lerp(0, spec.sepia)}%)`,
    ].join(' ');
  }
  switch (preset) {
    case 'clear-blue':
      return `brightness(${lerp(100, 106)}%) contrast(${lerp(100, 104)}%) saturate(${lerp(100, 112)}%)`;
    case 'dreamy-glow':
      return `brightness(${lerp(100, 104)}%) contrast(${lerp(100, 103)}%) saturate(${lerp(100, 108)}%)`;
    case 'anime-poster':
      return `brightness(${lerp(100, 105)}%) contrast(${lerp(100, 112)}%) saturate(${lerp(100, 122)}%)`;
    case 'cinematic':
      return `contrast(${lerp(100, 114)}%) saturate(${lerp(100, 92)}%) sepia(${lerp(0, 14)}%)`;
    case 'pastel':
      return `brightness(${lerp(100, 109)}%) contrast(${lerp(100, 91)}%) saturate(${lerp(100, 112)}%)`;
    case 'starlight':
      return `contrast(${lerp(100, 108)}%) saturate(${lerp(100, 118)}%) hue-rotate(${Math.round(12 * k)}deg)`;
    case 'moonlight':
      return `brightness(${lerp(100, 94)}%) contrast(${lerp(100, 114)}%) saturate(${lerp(100, 106)}%) hue-rotate(${Math.round(16 * k)}deg)`;
    case 'sunset-gold':
      return `brightness(${lerp(100, 105)}%) contrast(${lerp(100, 106)}%) saturate(${lerp(100, 122)}%) sepia(${lerp(0, 18)}%)`;
    case 'film-fade':
      return `brightness(${lerp(100, 104)}%) contrast(${lerp(100, 93)}%) saturate(${lerp(100, 88)}%) sepia(${lerp(0, 12)}%)`;
    case 'warm':
      return `brightness(${lerp(100, 104)}%) saturate(${lerp(100, 118)}%) sepia(${lerp(0, 24)}%)`;
    case 'vivid':
      return `contrast(${lerp(100, 110)}%) saturate(${lerp(100, 138)}%)`;
    case 'mono':
      return `grayscale(${lerp(0, 100)}%) contrast(${lerp(100, 114)}%)`;
    default:
      return '';
  }
}

function drawImageOrPlaceholder(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  el: ImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  isExport: boolean
) {
  if (img && img.complete && img.naturalWidth > 0) {
    const intensity = Math.max(0, Math.min(1, (el.filterIntensity ?? 100) / 100));
    const pf = el.photoFilter ?? 'none';

    ctx.save();
    const filters: string[] = [];
    const presetCss = getPhotoFilterCss(pf, intensity);
    if (presetCss) filters.push(presetCss);
    if (el.brightness !== 100) filters.push(`brightness(${el.brightness}%)`);
    if (el.contrast !== 100) filters.push(`contrast(${el.contrast}%)`);
    if ((el.saturation ?? 100) !== 100) filters.push(`saturate(${el.saturation}%)`);
    if (el.blur > 0) filters.push(`blur(${el.blur}px)`);
    if (filters.length > 0) ctx.filter = filters.join(' ');
    drawCoverImage(
      ctx,
      getThemePhoto(img, pf, intensity, {
        splitHighlightColor: el.splitHighlightColor,
        splitShadowColor: el.splitShadowColor,
        splitStrength: el.splitStrength,
        selectiveColor: el.selectiveColor,
        selectiveTolerance: el.selectiveTolerance,
      }),
      x,
      y,
      w,
      h,
      el.cropZoom,
      el.cropX,
      el.cropY
    );
    ctx.restore();

    drawThemeTint(ctx, pf, intensity, x, y, w, h);

    // プリセット固有の多層カラーグレーディング＆発光演出（強度スライダー対応）
    if (pf !== 'none' && intensity > 0.01) {
      if (pf === 'clear-blue') {
        // 透明感ブルー：青シアン空気感＋微細マゼンタ差し色＋ブラックミスト光にじみ
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        const tint = ctx.createLinearGradient(x, y, x + w, y + h);
        tint.addColorStop(0, `rgba(125, 211, 252, ${(0.34 * intensity).toFixed(2)})`);
        tint.addColorStop(0.6, `rgba(196, 181, 253, ${(0.18 * intensity).toFixed(2)})`);
        tint.addColorStop(1, `rgba(56, 189, 248, ${(0.28 * intensity).toFixed(2)})`);
        ctx.fillStyle = tint;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      } else if (pf === 'moonlight') {
        // 月光ファンタジー：深い藍シャドウ＋上部からの銀青月光
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = `rgba(30, 58, 138, ${(0.26 * intensity).toFixed(2)})`;
        ctx.fillRect(x, y, w, h);
        ctx.globalCompositeOperation = 'screen';
        const moon = ctx.createRadialGradient(x + w * 0.5, y + h * 0.14, 10, x + w * 0.5, y + h * 0.18, Math.max(w, h) * 0.72);
        moon.addColorStop(0, `rgba(186, 230, 253, ${(0.34 * intensity).toFixed(2)})`);
        moon.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = moon;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      } else if (pf === 'sunset-gold') {
        // 夕暮れゴールデンアワー：右上から斜めに差し込む黄金光漏れ
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const sun = ctx.createRadialGradient(x + w * 0.88, y + h * 0.12, 10, x + w * 0.78, y + h * 0.2, Math.hypot(w, h) * 0.78);
        sun.addColorStop(0, `rgba(254, 215, 170, ${(0.52 * intensity).toFixed(2)})`);
        sun.addColorStop(0.45, `rgba(251, 146, 60, ${(0.24 * intensity).toFixed(2)})`);
        sun.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = sun;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      } else if (pf === 'film-fade') {
        // フィルムノスタルジー：黒を少し持ち上げたマット調＋ほんのり暖色ハイライト
        ctx.save();
        ctx.globalCompositeOperation = 'lighten';
        ctx.fillStyle = `rgba(30, 36, 52, ${(0.32 * intensity).toFixed(2)})`;
        ctx.fillRect(x, y, w, h);
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillStyle = `rgba(254, 240, 138, ${(0.18 * intensity).toFixed(2)})`;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      } else if (pf === 'cinematic') {
        // ティール＆オレンジ映画配色
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        const cg = ctx.createLinearGradient(x, y + h, x + w, y);
        cg.addColorStop(0, `rgba(13, 148, 136, ${(0.34 * intensity).toFixed(2)})`);
        cg.addColorStop(1, `rgba(251, 146, 60, ${(0.28 * intensity).toFixed(2)})`);
        ctx.fillStyle = cg;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      } else if (pf === 'pastel') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(251, 207, 232, ${(0.14 * intensity).toFixed(2)})`;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      }
    }

    // 色温度（クール青み ↔ 暖かみ）スライダー
    const warmth = el.warmth ?? 0;
    if (warmth !== 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      const wAlpha = Math.min(0.45, Math.abs(warmth) / 100);
      ctx.fillStyle =
        warmth > 0
          ? `rgba(251, 146, 60, ${wAlpha.toFixed(2)})`
          : `rgba(56, 189, 248, ${wAlpha.toFixed(2)})`;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    // 光のにじみ（ソフトブルーム：プリセット既定＋手動スライダー合算）
    const presetBloom =
      pf === 'dreamy-glow' || pf === 'marshmallow'
        ? 0.28 * intensity
        : pf === 'clear-blue'
          ? 0.2 * intensity
          : pf === 'anime-poster'
            ? 0.16 * intensity
            : 0;
    const totalBloom = Math.min(0.55, presetBloom + (el.bloom ?? 0) / 180);
    if (totalBloom > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = totalBloom;
      ctx.filter = 'blur(14px) brightness(115%)';
      drawCoverImage(ctx, img, x, y, w, h, el.cropZoom, el.cropX, el.cropY);
      ctx.restore();
    }

    // ハレーション（35mmフィルム特有の赤〜暖色ハイライト輪郭にじみ）
    const halation = Math.max(0, Math.min(100, el.halation ?? 0));
    if (halation > 1) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = (halation / 100) * 0.42;
      ctx.filter = 'blur(12px) contrast(165%) brightness(92%) sepia(100%) saturate(420%) hue-rotate(-36deg)';
      drawCoverImage(ctx, img, x, y, w, h, el.cropZoom, el.cropX, el.cropY);
      ctx.restore();
    }

    // 周辺を暗く（ビネット：プリセット既定＋手動スライダー合算）
    const presetVig =
      pf === 'moonlight' || pf === 'crt'
        ? 0.42 * intensity
        : pf === 'dreamy-glow' || pf === 'anime-poster' || pf === 'cinematic' || pf === 'mono'
          ? 0.26 * intensity
          : 0;
    const totalVig = Math.min(0.75, presetVig + (el.vignette ?? 0) / 145);
    if (totalVig > 0.01) {
      ctx.save();
      const vig = ctx.createRadialGradient(
        x + w / 2,
        y + h * 0.44,
        Math.min(w, h) * 0.26,
        x + w / 2,
        y + h / 2,
        Math.hypot(w, h) * 0.62
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(10,15,30,${totalVig.toFixed(2)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    // フィルム粒子（アナロググレイン：プリセット既定＋手動スライダー合算）
    const presetGrain =
      pf === 'film-fade' || pf === 'old-map' || pf === 'digicam'
        ? 0.14 * intensity
        : pf === 'mono' ? 0.11 * intensity : 0;
    const totalGrain = Math.min(0.32, presetGrain + (el.grain ?? 0) / 360);
    if (totalGrain > 0.01) {
      ctx.save();
      const pat = ctx.createPattern(getFilmGrainTile(), 'repeat');
      if (pat) {
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = totalGrain;
        ctx.fillStyle = pat;
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();
    }
    return;
  }

  // 未設定時のわかりやすいプレースホルダー
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(1, '#334155');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // 星屑っぽい装飾
  ctx.fillStyle = 'rgba(125, 211, 252, 0.16)';
  for (let i = 0; i < 12; i++) {
    const sx = x + ((i * 197) % Math.max(1, Math.floor(w)));
    const sy = y + ((i * 131) % Math.max(1, Math.floor(h)));
    ctx.beginPath();
    ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  if (!isExport) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(x + 18, y + 18, Math.max(10, w - 36), Math.max(10, h - 36));
    ctx.setLineDash([]);

    const label = el.placeholderLabel || 'クリックしてスクショを追加';
    const isFullLandscape = w >= 1600 && h >= 900;
    const centerX = isFullLandscape ? x + w * 0.27 : x + w / 2;
    const centerY = isFullLandscape ? y + h * 0.48 : y + h / 2;
    const maxTextW = isFullLandscape ? w * 0.44 : w - 60;
    const fontSize = Math.max(20, Math.min(32, Math.round(w * 0.032)));
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 ${fontSize}px "Zen Kaku Gothic New", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📷 スクリーンショット未設定', centerX, centerY - fontSize * 0.7, maxTextW);
    ctx.fillStyle = '#93c5fd';
    ctx.font = `500 ${Math.round(fontSize * 0.78)}px "Zen Kaku Gothic New", sans-serif`;
    ctx.fillText(label, centerX, centerY + fontSize * 0.65, maxTextW);
  }
}

function buildRowsFromGuildInfo(info: GuildInfo): InfoRow[] {
  const rows: InfoRow[] = [];
  if (info.guildName) rows.push({ label: 'ギルド名', value: info.guildName });
  if (info.guildId || info.guildLevel) {
    const val = [info.guildId ? `ID: ${info.guildId}` : '', info.guildLevel].filter(Boolean).join('  /  ');
    rows.push({ label: 'ID・Lv', value: val });
  }
  if (info.memberCount) rows.push({ label: '人数', value: info.memberCount });
  if (info.activeHours) rows.push({ label: '活動時間', value: info.activeHours });
  if (info.playstyle) rows.push({ label: '雰囲気', value: info.playstyle });
  if (info.vcPolicy) rows.push({ label: 'VC環境', value: info.vcPolicy });
  if (info.quota) rows.push({ label: 'ノルマ', value: info.quota });
  return rows;
}

function buildRowsFromSsEventInfo(info: SsEventInfo): InfoRow[] {
  const rows: InfoRow[] = [];
  if (info.eventDate) rows.push({ label: '開催日時', value: info.eventDate });
  if (info.location) rows.push({ label: '集合場所', value: info.location });
  if (info.channel) rows.push({ label: 'チャンネル', value: info.channel });
  if (info.dressCode) rows.push({ label: 'ドレスコード', value: info.dressCode });
  if (info.schedule) {
    const compact = info.schedule
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .join('  /  ');
    rows.push({ label: 'タイムテーブル', value: compact });
  }
  if (info.hashtag) rows.push({ label: '指定タグ', value: info.hashtag });
  if (info.host) rows.push({ label: '主催・連絡先', value: info.host });
  return rows;
}

function drawChamferedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number
) {
  const c = Math.min(cut, w / 4, h / 4);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fill();
}

function wrapSimpleText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const result: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const ch of Array.from(para)) {
      if (line && ctx.measureText(line + ch).width > maxWidth) {
        result.push(line);
        line = ch;
      } else {
        line += ch;
      }
    }
    if (line) result.push(line);
  }
  return result;
}

function drawInfoCardElement(
  ctx: CanvasRenderingContext2D,
  el: InfoCardElement,
  guildInfo: GuildInfo,
  ssEventInfo: SsEventInfo
) {
  const { width, height } = el;
  const theme = ((el.theme as string) === 'soft-pastel' ? 'cute-notebook' : el.theme) || 'rpg-dark';
  const mode = el.cardMode ?? 'guild';
  const pad = theme === 'fantasy-gold' || theme === 'wafu-scroll' ? 36 : 30;
  const isTranslucent = el.bgOpacity <= 0.68;

  ctx.save();

  // 1. テーマごとのカード本体・背景装飾
  if (DESIGN_THEMES.some((t) => t.id === theme)) {
    drawThemeCard(ctx, el);
  } else if (theme === 'transparent-overlay') {
    // 全面スクショの上に直接重ねるための繊細な透過ボックス
    if (el.bgOpacity > 0) {
      drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
      ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
      ctx.fill();

      // うっすら上部ハイライト
      ctx.save();
      drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
      ctx.clip();
      const sheen = ctx.createLinearGradient(0, 0, 0, height * 0.32);
      sheen.addColorStop(0, 'rgba(255,255,255,0.16)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, width, height * 0.32);
      ctx.restore();

      drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
      ctx.lineWidth = 2;
      ctx.strokeStyle = hexToRgba(el.borderColor, 0.45);
      ctx.stroke();
    }
  } else if (theme === 'pop-comic') {
    // ネオブルータリズム・ポップチラシ風：くっきりオフセット影＋極太黒枠
    drawRoundedRectPath(ctx, 10, 10, width - 10, height - 10, el.borderRadius);
    ctx.fillStyle = el.borderColor || '#0f172a';
    ctx.fill();

    drawRoundedRectPath(ctx, 0, 0, width - 10, height - 10, el.borderRadius);
    ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
    ctx.fill();

    // 上部のポップな斜めストライプ見出し帯
    ctx.save();
    drawRoundedRectPath(ctx, 0, 0, width - 10, height - 10, el.borderRadius);
    ctx.clip();
    const headerH = Math.round(el.fontSize * 2.2) + 22;
    ctx.fillStyle = el.accentColor;
    ctx.fillRect(0, 0, width - 10, headerH);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let sx = -headerH; sx < width; sx += 36) {
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 16, 0);
      ctx.lineTo(sx - 12, headerH);
      ctx.lineTo(sx - 28, headerH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawRoundedRectPath(ctx, 0, 0, width - 10, height - 10, el.borderRadius);
    ctx.lineWidth = 5;
    ctx.strokeStyle = el.borderColor || '#0f172a';
    ctx.stroke();
  } else if (theme === 'cute-notebook') {
    // かわいいマステ＆方眼ノート風
    ctx.shadowColor = 'rgba(100, 116, 139, 0.25)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 8;

    drawRoundedRectPath(ctx, 0, 10, width, height - 10, el.borderRadius);
    ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // 淡い方眼ライン
    ctx.save();
    drawRoundedRectPath(ctx, 0, 10, width, height - 10, el.borderRadius);
    ctx.clip();
    ctx.strokeStyle = hexToRgba(el.accentColor, 0.1);
    ctx.lineWidth = 1;
    const grid = 28;
    for (let gx = grid; gx < width; gx += grid) {
      ctx.beginPath();
      ctx.moveTo(gx, 10);
      ctx.lineTo(gx, height);
      ctx.stroke();
    }
    for (let gy = 10 + grid; gy < height; gy += grid) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
      ctx.stroke();
    }
    ctx.restore();

    // ステッチ風点線枠
    drawRoundedRectPath(ctx, 0, 10, width, height - 10, el.borderRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = el.borderColor;
    ctx.stroke();

    ctx.save();
    drawRoundedRectPath(ctx, 10, 20, width - 20, height - 30, Math.max(6, el.borderRadius - 8));
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = hexToRgba(el.accentColor, 0.4);
    ctx.stroke();
    ctx.restore();

    // 上部マスキングテープ2本
    const drawTape = (tx: number, ty: number, angleDeg: number, color: string) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.fillStyle = hexToRgba(color, 0.55);
      ctx.fillRect(-62, -13, 124, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = -50; i <= 50; i += 20) {
        ctx.beginPath();
        ctx.arc(i, 0, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    drawTape(width * 0.22, 12, -5, el.accentColor);
    drawTape(width * 0.78, 12, 4, '#38bdf8');
  } else if (theme === 'wafu-scroll') {
    // 和モダン・和紙＆二重金縁額縁
    ctx.shadowColor = 'rgba(28, 25, 23, 0.32)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // 外枠＋内枠の二重金茶線
    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    ctx.lineWidth = 4;
    ctx.strokeStyle = el.borderColor;
    ctx.stroke();

    ctx.strokeStyle = hexToRgba(el.borderColor, 0.65);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, width - 24, height - 24);

    // 四隅の和風菱飾り
    ctx.fillStyle = el.accentColor;
    const corners = [
      [12, 12],
      [width - 12, 12],
      [12, height - 12],
      [width - 12, height - 12],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 7);
      ctx.lineTo(cx + 7, cy);
      ctx.lineTo(cx, cy + 7);
      ctx.lineTo(cx - 7, cy);
      ctx.closePath();
      ctx.fill();
    }
  } else if (theme === 'fantasy-gold') {
    // 星詠みアンティーク金枠
    ctx.shadowColor = 'rgba(2, 6, 23, 0.45)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 10;
    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = el.borderColor;
    ctx.stroke();

    drawRoundedRectPath(ctx, 11, 11, width - 22, height - 22, Math.max(4, el.borderRadius - 4));
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = hexToRgba(el.accentColor, 0.6);
    ctx.stroke();

    // 四隅の四芒星オーナメント
    ctx.fillStyle = el.accentColor;
    drawFourPointStar(ctx, 20, 20, 9);
    drawFourPointStar(ctx, width - 20, 20, 9);
    drawFourPointStar(ctx, 20, height - 20, 9);
    drawFourPointStar(ctx, width - 20, height - 20, 9);
  } else if (theme === 'magazine-editorial') {
    // おしゃれ雑誌・エディトリアル風
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // 左端の極太エディトリアルバー
    ctx.fillStyle = el.accentColor;
    ctx.fillRect(0, 0, 12, height);

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = hexToRgba(el.borderColor, 0.8);
    ctx.strokeRect(0, 0, width, height);
  } else if (theme === 'neon-cyber') {
    // 斜め面取りサイバーHUDフレーム
    ctx.shadowColor = hexToRgba(el.accentColor, 0.38);
    ctx.shadowBlur = 24;
    drawChamferedRectPath(ctx, 0, 0, width, height, 28);
    ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    drawChamferedRectPath(ctx, 0, 0, width, height, 28);
    ctx.lineWidth = 3;
    ctx.strokeStyle = el.borderColor;
    ctx.stroke();

    // サイバー装飾アクセントバー
    ctx.fillStyle = el.accentColor;
    ctx.fillRect(36, 0, Math.min(180, width * 0.25), 7);
    ctx.fillRect(width - Math.min(140, width * 0.2) - 36, height - 7, Math.min(140, width * 0.2), 7);
  } else if (theme === 'glass-light') {
    // 透明感クリア・すりガラス風
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 10;
    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // ガラスの上部ハイライト
    ctx.save();
    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    ctx.clip();
    const gloss = ctx.createLinearGradient(0, 0, 0, height * 0.35);
    gloss.addColorStop(0, 'rgba(255,255,255,0.45)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, width, height * 0.35);
    ctx.restore();

    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = hexToRgba(el.borderColor, 0.85);
    ctx.stroke();
  } else {
    // 王道RPGステータス風（rpg-dark）
    ctx.shadowColor = 'rgba(2, 6, 23, 0.35)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 8;

    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    ctx.lineWidth = 3;
    ctx.strokeStyle = hexToRgba(el.borderColor, 0.85);
    ctx.stroke();

    ctx.save();
    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    ctx.clip();
    ctx.fillStyle = el.accentColor;
    ctx.fillRect(0, 0, width, 8);
    ctx.restore();
  }

  let cursorY = theme === 'cute-notebook' ? pad + 20 : pad + 10;
  const contentLeft = theme === 'magazine-editorial' ? pad + 14 : pad;
  const contentRight = theme === 'pop-comic' ? width - pad - 10 : width - pad;
  const contentWidth = Math.max(160, contentRight - contentLeft);

  // 透過ボックス上で文字が写真に埋もれないよう、背景が薄い時は自動でソフトな影を付与
  const applyReadableTextShadow = () => {
    if (!isTranslucent) return;
    ctx.shadowColor = 'rgba(2, 6, 23, 0.78)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
  };
  const clearTextShadow = () => {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  };

  // 2. 見出しタイトル描画（テーマ別アレンジ）
  if (el.title) {
    applyReadableTextShadow();
    if (theme === 'pop-comic') {
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(el.fontSize * 1.18)}px "${el.fontFamily}", "M PLUS Rounded 1c", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`★ ${el.title}`, contentLeft, 16, contentWidth);
      cursorY = Math.round(el.fontSize * 2.2) + 38;
    } else if (theme === 'magazine-editorial') {
      ctx.fillStyle = el.accentColor;
      ctx.font = `800 ${Math.round(el.fontSize * 0.65)}px "Montserrat", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(mode === 'ss-event' ? 'EVENT INFORMATION' : 'FEATURE / PROFILE', contentLeft, cursorY - 6);
      cursorY += Math.round(el.fontSize * 0.9);
      ctx.fillStyle = el.textColor;
      ctx.font = `900 ${Math.round(el.fontSize * 1.25)}px "${el.fontFamily}", sans-serif`;
      ctx.fillText(el.title, contentLeft, cursorY, contentWidth);
      cursorY += Math.round(el.fontSize * 1.6);
      ctx.fillStyle = el.textColor;
      ctx.fillRect(contentLeft, cursorY, contentWidth, 3);
      cursorY += 18;
    } else if (theme === 'wafu-scroll') {
      // 朱印風マーク＋明朝タイトル
      const stampSize = Math.round(el.fontSize * 1.2);
      drawRoundedRectPath(ctx, contentLeft, cursorY - 2, stampSize, stampSize, 4);
      ctx.fillStyle = el.accentColor;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(stampSize * 0.62)}px "Shippori Mincho", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mode === 'ss-event' ? '撮' : '募', contentLeft + stampSize / 2, cursorY - 2 + stampSize / 2);

      ctx.fillStyle = el.textColor;
      ctx.font = `800 ${Math.round(el.fontSize * 1.18)}px "${el.fontFamily}", "Shippori Mincho", serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(el.title, contentLeft + stampSize + 14, cursorY, contentWidth - stampSize - 14);
      cursorY += Math.round(el.fontSize * 1.65);

      ctx.strokeStyle = hexToRgba(el.borderColor, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(contentLeft, cursorY);
      ctx.lineTo(contentRight, cursorY);
      ctx.stroke();
      cursorY += 18;
    } else if (theme === 'fantasy-gold') {
      ctx.fillStyle = el.accentColor;
      ctx.font = `800 ${Math.round(el.fontSize * 1.18)}px "${el.fontFamily}", "Kaisei Decol", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(el.title, contentLeft + contentWidth / 2, cursorY, contentWidth);
      cursorY += Math.round(el.fontSize * 1.6);

      // 中央に星を配したゴールド区切り線
      const midX = contentLeft + contentWidth / 2;
      ctx.strokeStyle = hexToRgba(el.accentColor, 0.55);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(contentLeft, cursorY);
      ctx.lineTo(midX - 18, cursorY);
      ctx.moveTo(midX + 18, cursorY);
      ctx.lineTo(contentRight, cursorY);
      ctx.stroke();
      ctx.fillStyle = el.accentColor;
      drawFourPointStar(ctx, midX, cursorY, 8);
      cursorY += 20;
    } else if (theme === 'cute-notebook') {
      ctx.fillStyle = el.accentColor;
      ctx.font = `800 ${Math.round(el.fontSize * 1.15)}px "${el.fontFamily}", "Kiwi Maru", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`✿ ${el.title}`, contentLeft, cursorY, contentWidth);
      cursorY += Math.round(el.fontSize * 1.55);

      ctx.save();
      ctx.strokeStyle = hexToRgba(el.accentColor, 0.45);
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(contentLeft, cursorY);
      ctx.lineTo(contentRight, cursorY);
      ctx.stroke();
      ctx.restore();
      cursorY += 18;
    } else {
      ctx.fillStyle = el.accentColor;
      ctx.font = `800 ${Math.round(el.fontSize * 1.15)}px "${el.fontFamily}", "Zen Kaku Gothic New", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const prefix = theme === 'neon-cyber' ? '// ' : '✦ ';
      ctx.fillText(`${prefix}${el.title}`, contentLeft, cursorY, contentWidth);
      cursorY += Math.round(el.fontSize * 1.6);

      ctx.strokeStyle = hexToRgba(el.accentColor, 0.35);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(contentLeft, cursorY);
      ctx.lineTo(contentRight, cursorY);
      ctx.stroke();
      cursorY += 18;
    }
    clearTextShadow();
  }

  // 活動メニューと撮影のしおりはフォームの選択順をそのまま使う
  if (el.tagsOnly) {
    const entries = mode === 'ss-event' ? ssEventInfo.notes : guildInfo.activities;
    if (entries.length > 0) {
      const columns = mode === 'guild' && entries.length > 1 ? 2 : 1;
      const cellWidth = Math.max(1, (width - 2 * pad) / columns);
      const cellHeight = Math.max(1, (height - pad - cursorY) / Math.ceil(entries.length / columns));
      const size = Math.min(el.fontSize, cellHeight * 0.64, cellWidth / 4);
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = `700 ${size}px "${el.fontFamily}", sans-serif`;
      entries.forEach((entry, i) => {
        const x = contentLeft + (i % columns) * cellWidth;
        const y = cursorY + (Math.floor(i / columns) + 0.5) * cellHeight;
        ctx.fillStyle = el.accentColor;
        if (mode === 'guild') {
          drawRoundedRectPath(ctx, x + 5, y - size * 0.46, size * 0.92, size * 0.92, size / 5);
          ctx.fill();
          ctx.fillStyle = el.bgColor;
          ctx.textAlign = 'center';
          ctx.fillText(String(i + 1), x + 5 + size * 0.46, y, size * 0.65);
          ctx.textAlign = 'left';
        } else {
          ctx.beginPath();
          ctx.arc(x + size * 0.52, y, size * 0.17, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = el.textColor;
        ctx.fillText(entry, x + size * 1.45, y, Math.max(1, cellWidth - size * 1.8));
      });
    }
    ctx.restore();
    return;
  }

  // 3. 項目行の描画
  const rows = el.syncWithGuildInfo
    ? mode === 'ss-event'
      ? buildRowsFromSsEventInfo(ssEventInfo)
      : buildRowsFromGuildInfo(guildInfo)
    : el.customRows;

  const labelW = Math.min(186, contentWidth * 0.27);
  const rowFont = el.fontSize;
  const rowLineH = Math.round(rowFont * 1.38);
  const valX = contentLeft + labelW + 18;
  const valMaxW = Math.max(120, contentRight - valX);

  for (const row of rows) {
    if (cursorY > height - 44) break;
    const pillH = Math.round(rowFont * 1.42);

    if (theme === 'pop-comic') {
      drawRoundedRectPath(ctx, contentLeft, cursorY - 2, labelW, pillH, 8);
      ctx.fillStyle = el.accentColor;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(rowFont * 0.8)}px "${el.fontFamily}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.label, contentLeft + labelW / 2, cursorY - 2 + pillH / 2, labelW - 12);
    } else if (theme === 'magazine-editorial') {
      ctx.fillStyle = el.accentColor;
      ctx.font = `800 ${Math.round(rowFont * 0.8)}px "${el.fontFamily}", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(row.label, contentLeft, cursorY + 4, labelW);
    } else if (theme === 'cute-notebook') {
      drawRoundedRectPath(ctx, contentLeft, cursorY - 2, labelW, pillH, pillH / 2);
      ctx.fillStyle = hexToRgba(el.accentColor, 0.14);
      ctx.fill();
      ctx.fillStyle = el.accentColor;
      ctx.font = `700 ${Math.round(rowFont * 0.8)}px "${el.fontFamily}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`♡ ${row.label}`, contentLeft + labelW / 2, cursorY - 2 + pillH / 2, labelW - 10);
    } else if (theme === 'wafu-scroll') {
      ctx.fillStyle = el.accentColor;
      ctx.fillRect(contentLeft, cursorY + 3, 5, pillH - 8);
      ctx.fillStyle = el.accentColor;
      ctx.font = `700 ${Math.round(rowFont * 0.84)}px "${el.fontFamily}", serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.label, contentLeft + 14, cursorY - 2 + pillH / 2, labelW - 16);
    } else {
      drawRoundedRectPath(ctx, contentLeft, cursorY - 2, labelW, pillH, theme === 'neon-cyber' ? 4 : 8);
      ctx.fillStyle = hexToRgba(el.accentColor, 0.18);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(el.accentColor, 0.45);
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = el.accentColor;
      ctx.font = `700 ${Math.round(rowFont * 0.82)}px "${el.fontFamily}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.label, contentLeft + labelW / 2, cursorY - 2 + pillH / 2, labelW - 12);
    }

    // 値テキスト
    applyReadableTextShadow();
    ctx.fillStyle = el.textColor;
    ctx.font = `700 ${rowFont}px "${el.fontFamily}", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const wrapped = wrapSimpleText(ctx, row.value, valMaxW);
    wrapped.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, valX, cursorY + 2 + idx * rowLineH, valMaxW);
    });
    clearTextShadow();

    const rowAdvance = Math.max(pillH, wrapped.slice(0, 2).length * rowLineH) + 12;

    // 雑誌風・和風は繊細な下線区切り
    if (theme === 'magazine-editorial' || theme === 'wafu-scroll') {
      ctx.strokeStyle = hexToRgba(el.textColor, 0.12);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(contentLeft, cursorY + rowAdvance - 6);
      ctx.lineTo(contentRight, cursorY + rowAdvance - 6);
      ctx.stroke();
    }

    cursorY += rowAdvance;
  }

  // 4. タグ群（ギルド活動 または SS集会マナー・注意事項）
  const tagsList = mode === 'ss-event' ? ssEventInfo.notes : guildInfo.activities;
  const tagsTitle = mode === 'ss-event' ? '参加にあたって・ご案内' : '主なギルド活動';
  if (el.showActivities && tagsList.length > 0 && cursorY < height - 58) {
    cursorY += 4;
    ctx.fillStyle = hexToRgba(el.textColor, 0.72);
    ctx.font = `700 ${Math.round(rowFont * 0.76)}px "${el.fontFamily}", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(tagsTitle, contentLeft, cursorY);
    cursorY += Math.round(rowFont * 1.05);

    let tagX = contentLeft;
    const tagFont = Math.round(rowFont * 0.74);
    const tagH = Math.round(tagFont * 1.72);
    ctx.font = `700 ${tagFont}px "${el.fontFamily}", sans-serif`;

    for (const tag of tagsList) {
      const tw = ctx.measureText(tag).width + 26;
      if (tagX + tw > contentRight) {
        tagX = contentLeft;
        cursorY += tagH + 8;
      }
      if (cursorY + tagH > height - 26) break;

      const tagRadius = theme === 'wafu-scroll' || theme === 'neon-cyber' ? 4 : tagH / 2;
      drawRoundedRectPath(ctx, tagX, cursorY, tw, tagH, tagRadius);
      ctx.fillStyle =
        theme === 'pop-comic' ? '#fef08a' : hexToRgba(el.accentColor, 0.18);
      ctx.fill();
      ctx.strokeStyle =
        theme === 'pop-comic' ? '#0f172a' : hexToRgba(el.accentColor, 0.65);
      ctx.lineWidth = theme === 'pop-comic' ? 2 : 1.5;
      ctx.stroke();

      ctx.fillStyle = theme === 'pop-comic' ? '#0f172a' : el.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, tagX + tw / 2, cursorY + tagH / 2);
      tagX += tw + 10;
    }
    cursorY += tagH + 14;
  }

  // 5. ひとことメッセージ
  const msgText = mode === 'ss-event' ? ssEventInfo.message : guildInfo.message;
  if (el.showMessage && msgText && cursorY < height - 52) {
    const boxH = Math.max(52, height - cursorY - pad + 4);
    drawRoundedRectPath(ctx, contentLeft, cursorY, contentWidth, boxH, theme === 'wafu-scroll' ? 4 : 12);
    ctx.fillStyle = hexToRgba(el.accentColor, 0.11);
    ctx.fill();
    if (theme === 'pop-comic') {
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
    }

    ctx.fillStyle = el.textColor;
    applyReadableTextShadow();
    const msgFont = Math.round(rowFont * 0.84);
    ctx.font = `500 ${msgFont}px "${el.fontFamily}", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const msgLines = wrapSimpleText(ctx, msgText, contentWidth - 28);
    const msgLineH = Math.round(msgFont * 1.45);
    msgLines.forEach((line, idx) => {
      if (cursorY + 12 + idx * msgLineH < height - pad) {
        ctx.fillText(line, contentLeft + 14, cursorY + 12 + idx * msgLineH);
      }
    });
    clearTextShadow();
  }

  ctx.restore();
}

export function drawBadgeElement(ctx: CanvasRenderingContext2D, el: BadgeElement) {
  const { width, height } = el;
  ctx.save();
  if (el.shadowEnabled !== false) {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
  }

  const shape = el.shape || 'pill';
  let textCenterY = height / 2 + 1;
  let textMaxW = Math.max(40, width - 32);

  if (shape === 'pill') {
    drawRoundedRectPath(ctx, 0, 0, width, height, height / 2);
  } else if (shape === 'tag') {
    const notch = Math.min(24, height * 0.38);
    ctx.beginPath();
    ctx.moveTo(notch, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, height);
    ctx.lineTo(notch, height);
    ctx.lineTo(0, height / 2);
    ctx.closePath();
    textMaxW = Math.max(40, width - notch - 24);
  } else if (shape === 'ribbon') {
    const cut = Math.min(20, width * 0.08);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width - cut, height / 2);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.lineTo(cut, height / 2);
    ctx.closePath();
    textMaxW = Math.max(40, width - cut * 2 - 20);
  } else if (shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width, height / 2);
    ctx.lineTo(width / 2, height);
    ctx.lineTo(0, height / 2);
    ctx.closePath();
    textMaxW = Math.max(40, width * 0.62);
  } else if (shape === 'circle') {
    ctx.beginPath();
    ctx.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    textMaxW = Math.max(40, width * 0.76);
  } else if (shape === 'star') {
    // 12頂点のギザギザ華やかシール星
    const spikes = 12;
    const cx = width / 2;
    const cy = height / 2;
    const outerRx = width / 2;
    const outerRy = height / 2;
    const innerRx = outerRx * 0.78;
    const innerRy = outerRy * 0.78;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const rx = i % 2 === 0 ? outerRx : innerRx;
      const ry = i % 2 === 0 ? outerRy : innerRy;
      const px = cx + Math.cos(angle) * rx;
      const py = cy + Math.sin(angle) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    textMaxW = Math.max(40, width * 0.64);
  } else if (shape === 'shield') {
    // ギルド紋章・エンブレム盾型
    const topY = height * 0.08;
    const shoulderY = height * 0.56;
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width * 0.96, topY);
    ctx.lineTo(width * 0.92, shoulderY);
    ctx.quadraticCurveTo(width * 0.86, height * 0.84, width / 2, height);
    ctx.quadraticCurveTo(width * 0.14, height * 0.84, width * 0.08, shoulderY);
    ctx.lineTo(width * 0.04, topY);
    ctx.closePath();
    textCenterY = height * 0.46;
    textMaxW = Math.max(40, width * 0.72);
  } else if (shape === 'heart') {
    // ふっくらハート型
    const cx = width / 2;
    ctx.beginPath();
    ctx.moveTo(cx, height * 0.24);
    ctx.bezierCurveTo(width * 0.36, -height * 0.04, 0, height * 0.06, 0, height * 0.36);
    ctx.bezierCurveTo(0, height * 0.66, width * 0.28, height * 0.82, cx, height);
    ctx.bezierCurveTo(width * 0.72, height * 0.82, width, height * 0.66, width, height * 0.36);
    ctx.bezierCurveTo(width, height * 0.06, width * 0.64, -height * 0.04, cx, height * 0.24);
    ctx.closePath();
    textCenterY = height * 0.48;
    textMaxW = Math.max(40, width * 0.66);
  } else if (shape === 'speech') {
    // 吹き出し（左下しっぽ付き）
    const tailH = Math.min(24, height * 0.24);
    const bodyH = height - tailH;
    const r = Math.min(20, bodyH / 2, width / 4);
    const tailX = Math.max(r + 12, width * 0.26);
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(width - r, 0);
    ctx.quadraticCurveTo(width, 0, width, r);
    ctx.lineTo(width, bodyH - r);
    ctx.quadraticCurveTo(width, bodyH, width - r, bodyH);
    ctx.lineTo(tailX + 18, bodyH);
    ctx.lineTo(tailX - 6, height);
    ctx.lineTo(tailX - 2, bodyH);
    ctx.lineTo(r, bodyH);
    ctx.quadraticCurveTo(0, bodyH, 0, bodyH - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    textCenterY = bodyH / 2 + 1;
    textMaxW = Math.max(40, width - 32);
  } else if (el.shape === 'starburst') {
    const cx = width / 2;
    const cy = height / 2;
    const spikes = 20;
    const outerR = Math.min(width, height) * 0.49;
    const innerR = outerR * 0.78;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    textMaxW = Math.max(40, outerR * 1.38);
  } else {
    drawRoundedRectPath(ctx, 0, 0, width, height, height / 2);
  }

  if (el.bgColor2) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, el.bgColor);
    grad.addColorStop(1, el.bgColor2);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = el.bgColor;
  }
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  if (el.borderWidth > 0) {
    ctx.lineWidth = el.borderWidth;
    ctx.strokeStyle = el.borderColor;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  ctx.fillStyle = el.textColor;
  ctx.font = `700 ${el.fontSize}px "${el.fontFamily}", "M PLUS Rounded 1c", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = (el.text || '').split('\n');
  if (lines.length <= 1) {
    ctx.fillText(el.text || '', width / 2, textCenterY, textMaxW);
  } else if (
    shape === 'starburst' &&
    lines.length === 3 &&
    /^[0-9０-９+%+〜~]+$/.test(lines[1].trim())
  ) {
    // 雑誌の「ギザギザ推しシール」3行（上小ラベル／中央特大数字／下小単位）
    const topSize = Math.max(11, Math.round(el.fontSize * 0.52));
    const midSize = Math.max(24, Math.round(el.fontSize * 1.85));
    const botSize = Math.max(12, Math.round(el.fontSize * 0.56));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${topSize}px "${el.fontFamily}", "Zen Maru Gothic", sans-serif`;
    ctx.fillText(lines[0], width / 2, textCenterY - midSize * 0.66, textMaxW);
    ctx.font = `900 ${midSize}px "Montserrat", "${el.fontFamily}", sans-serif`;
    ctx.fillText(lines[1], width / 2, textCenterY + 2, textMaxW);
    ctx.font = `900 ${botSize}px "${el.fontFamily}", "Zen Maru Gothic", sans-serif`;
    ctx.fillText(lines[2], width / 2, textCenterY + midSize * 0.66, textMaxW);
  } else {
    // 複数行の進行表・年賀メッセージは枠の高さに合わせて縮小
    const fit = el.textTemplate === '{{schedule}}' || el.textTemplate === '{{nyMessage}}';
    const size = fit ? Math.min(el.fontSize, height / (lines.length * 1.18)) : el.fontSize;
    if (fit) ctx.font = `700 ${size}px "${el.fontFamily}", "M PLUS Rounded 1c", sans-serif`;
    const lineH = Math.round(size * 1.18);
    const totalH = (lines.length - 1) * lineH;
    const startY = textCenterY - totalH / 2;
    // 進行表は最長行を基準に時刻の左端を揃える
    let lineX = width / 2;
    if (el.textTemplate === '{{schedule}}') {
      const longest = lines.reduce((max, line) => Math.max(max, ctx.measureText(line).width), 0);
      ctx.textAlign = 'left';
      lineX -= Math.min(textMaxW, longest) / 2;
    }
    lines.forEach((line, idx) => {
      ctx.fillText(line, lineX, startY + idx * lineH, textMaxW);
    });
  }

  ctx.restore();
}

/** バッジ1個を背景透過のPNGスタンプとして出力する（共有・他ツール利用向け） */
export function renderBadgeToTransparentPngDataUrl(el: BadgeElement): string {
  const pad = 20;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(64, Math.round(el.width + pad * 2));
  canvas.height = Math.max(64, Math.round(el.height + pad * 2));
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(pad, pad);
  drawBadgeElement(ctx, el);
  ctx.restore();
  return canvas.toDataURL('image/png');
}

function drawShapeElement(ctx: CanvasRenderingContext2D, el: ShapeElement) {
  const { width, height } = el;
  ctx.save();

  if (DESIGN_THEMES.some((t) => t.ornament === el.shapeKind)) {
    drawThemeOrnament(ctx, el);
  } else if (drawStreetPart(ctx, el)) {
    // 描画完了（ストリート雑誌装飾パーツ）
  } else if (el.shapeKind === 'cover-shade') {
    ctx.scale(width / 1080, height / 1350);
    drawCoverShade(ctx, true);
  } else if (drawCoverStamp(ctx, el.shapeKind, width, height, hexToRgba(el.fillColor, el.fillOpacity))) {
    // Independent cover decoration.
  } else if (
    el.shapeKind === 'guild-coin-frame' ||
    el.shapeKind === 'guild-cover-frame' ||
    el.shapeKind === 'guild-seat-frame'
  ) {
    const style =
      el.shapeKind === 'guild-coin-frame'
        ? 'coin'
        : el.shapeKind === 'guild-cover-frame'
          ? 'cover'
          : 'seat';
    ctx.scale(width / invitations[style].width, height / invitations[style].height);
    drawInvitationFrame(ctx, style);
  } else if (drawGuildPart(ctx, el)) {
    // 描画完了（ギルド募集＆映画加工パーツ）
  } else if (el.shapeKind === 'rect') {
    drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius);
    if (el.fillOpacity > 0) {
      ctx.fillStyle = hexToRgba(el.fillColor, el.fillOpacity);
      ctx.fill();
    }
    if (el.strokeWidth > 0) {
      ctx.lineWidth = el.strokeWidth;
      ctx.strokeStyle = el.strokeColor;
      ctx.stroke();
    }
  } else if (el.shapeKind === 'line') {
    ctx.strokeStyle = el.strokeColor;
    ctx.lineWidth = Math.max(2, el.strokeWidth);
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
  } else if (el.shapeKind === 'star-divider') {
    const midY = height / 2;
    const midX = width / 2;
    const starR = Math.min(14, height * 0.45);
    const gradL = ctx.createLinearGradient(0, midY, midX - 24, midY);
    gradL.addColorStop(0, hexToRgba(el.strokeColor, 0));
    gradL.addColorStop(1, el.strokeColor);
    ctx.strokeStyle = gradL;
    ctx.lineWidth = Math.max(2, el.strokeWidth);
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(midX - 26, midY);
    ctx.stroke();

    const gradR = ctx.createLinearGradient(midX + 24, midY, width, midY);
    gradR.addColorStop(0, el.strokeColor);
    gradR.addColorStop(1, hexToRgba(el.strokeColor, 0));
    ctx.strokeStyle = gradR;
    ctx.beginPath();
    ctx.moveTo(midX + 26, midY);
    ctx.lineTo(width, midY);
    ctx.stroke();

    // 中央の星（四芒星）
    ctx.fillStyle = el.fillColor;
    ctx.beginPath();
    ctx.moveTo(midX, midY - starR);
    ctx.quadraticCurveTo(midX, midY, midX + starR, midY);
    ctx.quadraticCurveTo(midX, midY, midX, midY + starR);
    ctx.quadraticCurveTo(midX, midY, midX - starR, midY);
    ctx.quadraticCurveTo(midX, midY, midX, midY - starR);
    ctx.closePath();
    ctx.fill();
  } else if (el.shapeKind === 'asterisk-divider') {
    // 見本ポスター風の上品な細線＋中央6本線アスタリスク/雪結晶オーナメント（──── ✳ ────）
    const midY = height / 2;
    const midX = width / 2;
    const r = Math.max(8, Math.min(16, height * 0.42));
    const gap = r + 14;

    ctx.strokeStyle = el.strokeColor || '#ffffff';
    ctx.lineWidth = Math.max(1.5, el.strokeWidth || 1.8);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(Math.max(0, midX - gap), midY);
    ctx.moveTo(Math.min(width, midX + gap), midY);
    ctx.lineTo(width, midY);
    ctx.stroke();

    // 中央の繊細な6本線アスタリスク（雪の結晶風）
    ctx.strokeStyle = el.fillColor || '#ffffff';
    ctx.lineWidth = Math.max(1.6, (el.strokeWidth || 1.8) * 0.95);
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI) / 3 + Math.PI / 6;
      ctx.beginPath();
      ctx.moveTo(midX - Math.cos(angle) * r, midY - Math.sin(angle) * r);
      ctx.lineTo(midX + Math.cos(angle) * r, midY + Math.sin(angle) * r);
      ctx.stroke();
    }
  } else if (el.shapeKind === 'gradient-fade') {
    // 境界線ゼロの5ストップなめらか霧フェード（キャラの足元や端を自然に溶かす）
    const dir = el.fadeDirection || 'bottom';
    const maxAlpha = Math.max(0, Math.min(1, el.fillOpacity));
    const grad =
      dir === 'bottom'
        ? ctx.createLinearGradient(0, 0, 0, height)
        : dir === 'top'
          ? ctx.createLinearGradient(0, height, 0, 0)
          : dir === 'right'
            ? ctx.createLinearGradient(0, 0, width, 0)
            : ctx.createLinearGradient(width, 0, 0, 0);
    grad.addColorStop(0, hexToRgba(el.fillColor, 0));
    grad.addColorStop(0.22, hexToRgba(el.fillColor, maxAlpha * 0.14));
    grad.addColorStop(0.48, hexToRgba(el.fillColor, maxAlpha * 0.45));
    grad.addColorStop(0.76, hexToRgba(el.fillColor, maxAlpha * 0.8));
    grad.addColorStop(1, hexToRgba(el.fillColor, maxAlpha));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (el.shapeKind === 'corner-frame') {
    const len = Math.min(54, width * 0.08, height * 0.12);
    ctx.strokeStyle = el.strokeColor;
    ctx.lineWidth = Math.max(2, el.strokeWidth);
    // 薄い全体線
    ctx.save();
    ctx.globalAlpha *= 0.35;
    ctx.strokeRect(0, 0, width, height);
    ctx.restore();

    // 四隅の強調L字
    ctx.lineWidth = Math.max(4, el.strokeWidth + 1.5);
    ctx.beginPath();
    ctx.moveTo(0, len);
    ctx.lineTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.moveTo(width - len, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, len);
    ctx.moveTo(0, height - len);
    ctx.lineTo(0, height);
    ctx.lineTo(len, height);
    ctx.moveTo(width - len, height);
    ctx.lineTo(width, height);
    ctx.lineTo(width, height - len);
    ctx.stroke();
  } else if (el.shapeKind === 'privacy-blur') {
    // 本物の下絵ピクセル・リアルタイムモザイク（下のスクショや文字の色をそのまま粗くモザイク化！）
    let appliedRealMosaic = false;
    try {
      const srcCanvas = ctx.canvas;
      const sx = Math.max(0, Math.floor(el.x));
      const sy = Math.max(0, Math.floor(el.y));
      const sw = Math.min(srcCanvas.width - sx, Math.ceil(width));
      const sh = Math.min(srcCanvas.height - sy, Math.ceil(height));
      if (sw > 4 && sh > 4) {
        const block = Math.max(12, Math.min(26, Math.round(Math.min(width, height) * 0.28)));
        const tinyW = Math.max(2, Math.ceil(sw / block));
        const tinyH = Math.max(2, Math.ceil(sh / block));
        const off = document.createElement('canvas');
        off.width = tinyW;
        off.height = tinyH;
        const octx = off.getContext('2d');
        if (octx) {
          octx.imageSmoothingEnabled = true;
          octx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, tinyW, tinyH);
          drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius || 6);
          ctx.save();
          ctx.clip();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(off, 0, 0, tinyW, tinyH, 0, 0, width, height);
          ctx.restore();
          appliedRealMosaic = true;
        }
      }
    } catch {
      appliedRealMosaic = false;
    }

    if (!appliedRealMosaic) {
      drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius || 6);
      ctx.fillStyle = hexToRgba(el.fillColor || '#cbd5e1', el.fillOpacity || 0.9);
      ctx.fill();
    }

    if (el.strokeWidth > 0) {
      drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius || 6);
      ctx.lineWidth = el.strokeWidth;
      ctx.strokeStyle = hexToRgba(el.strokeColor || '#ffffff', 0.55);
      ctx.stroke();
    }
  } else if (el.shapeKind === 'magazine-barcode') {
    // 雑誌表紙の定番「飾りバーコード＆号数・定価風ブロック」（独自描画・色変更OK）
    const padX = Math.max(8, width * 0.08);
    const padY = Math.max(6, height * 0.1);
    if (el.fillOpacity > 0) {
      drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius || 4);
      ctx.fillStyle = hexToRgba(el.fillColor || '#ffffff', el.fillOpacity);
      ctx.fill();
      if (el.strokeWidth > 0) {
        ctx.lineWidth = Math.min(2, el.strokeWidth);
        ctx.strokeStyle = hexToRgba(el.strokeColor || '#0f172a', 0.25);
        ctx.stroke();
      }
    }
    const ink = el.strokeColor || '#0f172a';
    const topLabelH = Math.max(10, height * 0.17);
    const bottomLabelH = Math.max(10, height * 0.17);
    const barTop = padY + topLabelH + 2;
    const barH = Math.max(14, height - padY * 2 - topLabelH - bottomLabelH - 4);
    const innerW = Math.max(20, width - padX * 2);

    ctx.fillStyle = ink;
    ctx.font = `700 ${Math.max(8, Math.round(topLabelH * 0.78))}px "Montserrat", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ISSUE 01', padX, padY + topLabelH / 2, innerW * 0.55);
    ctx.textAlign = 'right';
    ctx.fillText('SPECIAL', width - padX, padY + topLabelH / 2, innerW * 0.45);

    // 決定的なバーパターン（実在ISBNに一致しないダミー）
    const pattern = [
      2, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 1, 3, 1, 2, 1,
      2, 1, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 2, 2, 1, 3, 1, 2, 1, 2,
    ];
    const totalUnits = pattern.reduce((a, b) => a + b, 0);
    const unitW = innerW / totalUnits;
    let cx = padX;
    for (let i = 0; i < pattern.length; i++) {
      const bw = pattern[i] * unitW;
      if (i % 2 === 0) {
        const isGuard = i <= 2 || i >= pattern.length - 3 || (i >= 18 && i <= 22);
        const h = isGuard ? barH + Math.min(6, bottomLabelH * 0.45) : barH;
        ctx.fillRect(cx, barTop, Math.max(1, bw - 0.15), h);
      }
      cx += bw;
    }

    ctx.font = `600 ${Math.max(8, Math.round(bottomLabelH * 0.8))}px "Montserrat", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0 000000  000000', width / 2, height - padY - bottomLabelH / 2 + 1, innerW);
  } else if (el.shapeKind === 'magazine-fold') {
    // 2ページ見開き雑誌の中央綴じ目（ノド）シャドウ
    const maxA = Math.max(0.1, Math.min(1, el.fillOpacity || 0.75));
    const grad = ctx.createLinearGradient(0, 0, width, 0);
    grad.addColorStop(0, hexToRgba(el.fillColor || '#0f172a', 0));
    grad.addColorStop(0.28, hexToRgba(el.fillColor || '#0f172a', 0.08 * maxA));
    grad.addColorStop(0.46, hexToRgba(el.fillColor || '#0f172a', 0.28 * maxA));
    grad.addColorStop(0.5, hexToRgba(el.fillColor || '#0f172a', 0.42 * maxA));
    grad.addColorStop(0.54, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(0.72, hexToRgba(el.fillColor || '#0f172a', 0.08 * maxA));
    grad.addColorStop(1, hexToRgba(el.fillColor || '#0f172a', 0));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else {
    drawSeasonalShape(ctx, el);
  }

  ctx.restore();
}

function drawSoftBokehOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rgb: string,
  alpha: number
) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(2)})`);
  grad.addColorStop(0.45, `rgba(${rgb}, ${(alpha * 0.55).toFixed(2)})`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawEffectOverlay(
  ctx: CanvasRenderingContext2D,
  effect: EffectOverlayType | undefined,
  width: number,
  height: number
) {
  if (!effect || effect === 'none') return;
  ctx.save();

  // 決定論的シードで毎回同じ美しい配置を描画（プレビューとPNG出力が100%一致）
  const pseudoRand = (n: number) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };

  if (effect === 'snow') {
    // 遠近感のあるリアル雪：手前の大玉ボケ＋中景ふんわり雪＋遠景細雪＋やわらか光漏れ
    drawSoftBokehOrb(ctx, width * 0.15, height * 0.12, Math.min(width, height) * 0.36, '224, 242, 254', 0.16);
    drawSoftBokehOrb(ctx, width * 0.88, height * 0.82, Math.min(width, height) * 0.32, '196, 181, 253', 0.14);

    // 手前の大きくボケた雪玉
    for (let i = 0; i < 18; i++) {
      const px = pseudoRand(i * 5 + 101) * width;
      const py = pseudoRand(i * 5 + 102) * height;
      const r = 10 + pseudoRand(i * 5 + 103) * 26;
      const alpha = 0.14 + pseudoRand(i * 5 + 104) * 0.24;
      drawSoftBokehOrb(ctx, px, py, r, '255, 255, 255', alpha);
    }

    // 中景・遠景の雪粒
    for (let i = 0; i < 95; i++) {
      const px = pseudoRand(i * 3 + 1) * width;
      const py = pseudoRand(i * 3 + 2) * height;
      const r = 1.4 + pseudoRand(i * 3 + 3) * 4.4;
      const alpha = 0.25 + pseudoRand(i * 5 + 7) * 0.65;
      drawSoftBokehOrb(ctx, px, py, r * 1.45, '255, 255, 255', alpha);
    }
  } else if (effect === 'sparkles') {
    // 玉ボケ＆星空オーブ
    for (let i = 0; i < 20; i++) {
      const px = pseudoRand(i * 6 + 31) * width;
      const py = pseudoRand(i * 6 + 32) * height;
      const r = 14 + pseudoRand(i * 6 + 33) * 34;
      const rgb = i % 3 === 0 ? '254, 240, 138' : i % 3 === 1 ? '125, 211, 252' : '216, 180, 254';
      drawSoftBokehOrb(ctx, px, py, r, rgb, 0.14 + pseudoRand(i * 6 + 34) * 0.18);
    }
    for (let i = 0; i < 42; i++) {
      const px = pseudoRand(i * 7 + 1) * width;
      const py = pseudoRand(i * 7 + 2) * height;
      const r = 3 + pseudoRand(i * 7 + 3) * 10;
      const alpha = 0.35 + pseudoRand(i * 7 + 4) * 0.6;
      const isGold = i % 3 === 0;
      ctx.fillStyle = isGold
        ? `rgba(254, 240, 138, ${alpha.toFixed(2)})`
        : `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
      drawFourPointStar(ctx, px, py, r);
    }
  } else if (effect === 'gold-dust') {
    // 新春・お祝い・和モダン向け：金粉＆シャンパンゴールド玉ボケ
    drawSoftBokehOrb(ctx, width * 0.85, height * 0.14, Math.min(width, height) * 0.4, '253, 224, 71', 0.14);
    drawSoftBokehOrb(ctx, width * 0.12, height * 0.88, Math.min(width, height) * 0.36, '245, 158, 11', 0.12);

    for (let i = 0; i < 22; i++) {
      const px = pseudoRand(i * 5 + 201) * width;
      const py = pseudoRand(i * 5 + 202) * height;
      const r = 10 + pseudoRand(i * 5 + 203) * 28;
      drawSoftBokehOrb(ctx, px, py, r, '254, 240, 138', 0.14 + pseudoRand(i * 5 + 204) * 0.22);
    }
    for (let i = 0; i < 85; i++) {
      const px = pseudoRand(i * 4 + 17) * width;
      const py = pseudoRand(i * 4 + 18) * height;
      const size = 1.6 + pseudoRand(i * 4 + 19) * 4.2;
      const alpha = 0.35 + pseudoRand(i * 4 + 20) * 0.6;
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(254, 240, 138, ${alpha.toFixed(2)})`
          : `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(pseudoRand(i * 4 + 21) * Math.PI);
      ctx.fillRect(-size / 2, -size / 2, size, size * 0.7);
      ctx.restore();
    }
  } else if (effect === 'bokeh-glow') {
    // 通年・エモい幻想オーロラ光漏れ＋ふんわり玉ボケ
    drawSoftBokehOrb(ctx, width * 0.14, height * 0.18, Math.min(width, height) * 0.45, '196, 181, 253', 0.2);
    drawSoftBokehOrb(ctx, width * 0.86, height * 0.28, Math.min(width, height) * 0.42, '125, 211, 252', 0.18);
    drawSoftBokehOrb(ctx, width * 0.5, height * 0.88, Math.min(width, height) * 0.48, '244, 114, 182', 0.14);

    for (let i = 0; i < 30; i++) {
      const px = pseudoRand(i * 5 + 301) * width;
      const py = pseudoRand(i * 5 + 302) * height;
      const r = 12 + pseudoRand(i * 5 + 303) * 38;
      const rgb = i % 2 === 0 ? '255, 255, 255' : '224, 242, 254';
      drawSoftBokehOrb(ctx, px, py, r, rgb, 0.12 + pseudoRand(i * 5 + 304) * 0.22);
    }
  } else if (effect === 'petals') {
    // 舞う桜＆春のやわらか光漏れ
    drawSoftBokehOrb(ctx, width * 0.82, height * 0.15, Math.min(width, height) * 0.42, '251, 207, 232', 0.22);
    for (let i = 0; i < 48; i++) {
      const px = pseudoRand(i * 9 + 1) * width;
      const py = pseudoRand(i * 9 + 2) * height;
      const rx = 5 + pseudoRand(i * 9 + 3) * 10;
      const ry = rx * 0.55;
      const rot = pseudoRand(i * 9 + 4) * Math.PI * 2;
      const alpha = 0.34 + pseudoRand(i * 9 + 5) * 0.48;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = `rgba(251, 207, 232, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (effect === 'sunbeams') {
    // 木漏れ日・光の筋（ゴッドレイ）
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    drawSoftBokehOrb(ctx, width * 0.08, height * 0.05, Math.max(width, height) * 0.48, '254, 243, 199', 0.26);
    for (let i = 0; i < 6; i++) {
      const angle = (18 + i * 11) * (Math.PI / 180);
      const beamW = Math.min(width, height) * (0.07 + pseudoRand(i * 3 + 501) * 0.09);
      const beamLen = Math.hypot(width, height) * 1.15;
      ctx.save();
      ctx.translate(width * 0.05, -height * 0.05);
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(0, 0, 0, beamLen);
      grad.addColorStop(0, 'rgba(254, 249, 195, 0.22)');
      grad.addColorStop(0.55, 'rgba(254, 240, 138, 0.09)');
      grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-beamW * 0.3, 0);
      ctx.lineTo(beamW * 0.3, 0);
      ctx.lineTo(beamW * 1.2, beamLen);
      ctx.lineTo(-beamW * 1.2, beamLen);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (effect === 'prism-leak') {
    // アニメ映画風プリズム光漏れ＆レンズフレア
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const leftLeak = ctx.createLinearGradient(0, 0, width * 0.42, height * 0.55);
    leftLeak.addColorStop(0, 'rgba(244, 114, 182, 0.28)');
    leftLeak.addColorStop(0.35, 'rgba(251, 191, 36, 0.2)');
    leftLeak.addColorStop(0.7, 'rgba(56, 189, 248, 0.14)');
    leftLeak.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = leftLeak;
    ctx.fillRect(0, 0, width, height);

    drawSoftBokehOrb(ctx, width * 0.86, height * 0.16, Math.min(width, height) * 0.38, '125, 211, 252', 0.24);
    drawSoftBokehOrb(ctx, width * 0.72, height * 0.3, Math.min(width, height) * 0.12, '244, 114, 182', 0.22);
    drawSoftBokehOrb(ctx, width * 0.58, height * 0.44, Math.min(width, height) * 0.07, '254, 240, 138', 0.26);
    ctx.restore();
  } else if (effect === 'heart-bokeh') {
    // かわいいパステル・ハート玉ボケ
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    drawSoftBokehOrb(ctx, width * 0.18, height * 0.2, Math.min(width, height) * 0.35, '251, 207, 232', 0.18);
    drawSoftBokehOrb(ctx, width * 0.85, height * 0.78, Math.min(width, height) * 0.35, '221, 214, 254', 0.18);
    for (let i = 0; i < 24; i++) {
      const hx = pseudoRand(i * 5 + 601) * width;
      const hy = pseudoRand(i * 5 + 602) * height;
      const s = 9 + pseudoRand(i * 5 + 603) * 20;
      const alpha = 0.16 + pseudoRand(i * 5 + 604) * 0.28;
      const rgb = i % 3 === 0 ? '251, 182, 206' : i % 3 === 1 ? '255, 255, 255' : '254, 240, 138';
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate((pseudoRand(i * 5 + 605) - 0.5) * 0.5);
      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s * 0.55, -s * 0.25, -s, s * 0.25, 0, s);
      ctx.bezierCurveTo(s, s * 0.25, s * 0.55, -s * 0.25, 0, s * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (effect === 'rain-drops') {
    // しっとり雨粒＆霧ボケ
    drawSoftBokehOrb(ctx, width * 0.22, height * 0.84, Math.min(width, height) * 0.42, '148, 163, 184', 0.18);
    for (let i = 0; i < 16; i++) {
      const bx = pseudoRand(i * 4 + 701) * width;
      const by = pseudoRand(i * 4 + 702) * height;
      const br = 12 + pseudoRand(i * 4 + 703) * 28;
      drawSoftBokehOrb(ctx, bx, by, br, '186, 230, 253', 0.12 + pseudoRand(i * 4 + 704) * 0.14);
    }
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.34)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const rx = pseudoRand(i * 4 + 751) * width;
      const ry = pseudoRand(i * 4 + 752) * height;
      const len = 18 + pseudoRand(i * 4 + 753) * 38;
      ctx.lineWidth = 1 + pseudoRand(i * 4 + 754) * 1.4;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.22, ry + len);
      ctx.stroke();
    }
  } else if (effect === 'light-leak') {
    // SS加工定番：レトロフィルム光漏れ（画面端からの暖色オレンジ＆マゼンタ感光）
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const leakL = ctx.createLinearGradient(0, 0, width * 0.44, height * 0.28);
    leakL.addColorStop(0, 'rgba(255, 122, 48, 0.52)');
    leakL.addColorStop(0.35, 'rgba(251, 146, 60, 0.24)');
    leakL.addColorStop(0.7, 'rgba(244, 63, 94, 0.1)');
    leakL.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = leakL;
    ctx.fillRect(0, 0, width, height);

    drawSoftBokehOrb(ctx, width * 0.08, height * 0.72, Math.min(width, height) * 0.46, '251, 146, 60', 0.34);
    drawSoftBokehOrb(ctx, width * 0.94, height * 0.18, Math.min(width, height) * 0.38, '244, 114, 182', 0.24);
    ctx.restore();
  } else if (effect === 'lens-flare') {
    // SS加工定番：逆光レンズフレア＆アナモルフィック光芒・多角形ゴースト
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const sx = width * 0.84;
    const sy = height * 0.16;
    // 主光源の強い光芒
    drawSoftBokehOrb(ctx, sx, sy, Math.min(width, height) * 0.42, '255, 248, 220', 0.48);
    drawSoftBokehOrb(ctx, sx, sy, Math.min(width, height) * 0.14, '255, 255, 255', 0.72);
    // アナモルフィック水平ブルーフレア筋
    const streak = ctx.createLinearGradient(0, sy, width, sy);
    streak.addColorStop(0, 'rgba(56, 189, 248, 0)');
    streak.addColorStop(0.45, 'rgba(125, 211, 252, 0.16)');
    streak.addColorStop(0.84, 'rgba(224, 242, 254, 0.55)');
    streak.addColorStop(1, 'rgba(125, 211, 252, 0.08)');
    ctx.fillStyle = streak;
    ctx.fillRect(0, sy - 6, width, 12);

    // 対角線上に並ぶ光学ゴーストリング
    const ghosts: [number, number, string, number][] = [
      [0.64, 0.055, '125, 211, 252', 0.26],
      [0.48, 0.032, '251, 191, 36', 0.24],
      [0.34, 0.075, '196, 181, 253', 0.18],
      [0.2, 0.044, '244, 114, 182', 0.22],
    ];
    const baseR = Math.min(width, height);
    for (const [t, ratio, rgb, a] of ghosts) {
      const gx = width * (1 - t) * 0.1 + sx * t;
      const gy = height * (1 - t) * 0.88 + sy * t;
      drawSoftBokehOrb(ctx, gx, gy, baseR * ratio, rgb, a);
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawWatermarkOverlay(
  ctx: CanvasRenderingContext2D,
  watermark: WatermarkConfig | undefined,
  width: number,
  height: number
) {
  if (!watermark || watermark.style === 'none' || !watermark.text.trim()) return;
  const text = watermark.text.trim();
  const alpha = Math.max(0.05, Math.min(0.85, watermark.opacity));

  ctx.save();
  if (watermark.style === 'diagonal-grid') {
    const fontSize = Math.max(22, Math.round(Math.min(width, height) * 0.026));
    ctx.font = `700 ${fontSize}px "Zen Kaku Gothic New", "Noto Sans JP", sans-serif`;
    ctx.fillStyle = hexToRgba(watermark.color || '#ffffff', alpha);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const textW = Math.max(220, ctx.measureText(text).width + 110);
    const stepY = Math.max(150, fontSize * 5.8);

    ctx.translate(width / 2, height / 2);
    ctx.rotate((-24 * Math.PI) / 180);
    const diag = Math.hypot(width, height);
    let row = 0;
    for (let y = -diag / 2; y <= diag / 2; y += stepY) {
      const offsetX = row % 2 === 0 ? 0 : textW / 2;
      for (let x = -diag / 2 - textW; x <= diag / 2 + textW; x += textW) {
        ctx.fillText(text, x + offsetX, y);
      }
      row++;
    }
  } else if (watermark.style === 'bottom-bar') {
    const barH = Math.max(44, Math.round(height * 0.038));
    ctx.fillStyle = hexToRgba('#0f172a', Math.min(0.65, alpha + 0.12));
    ctx.fillRect(0, height - barH, width, barH);

    const fontSize = Math.max(18, Math.round(barH * 0.48));
    ctx.font = `700 ${fontSize}px "Zen Kaku Gothic New", "Noto Sans JP", sans-serif`;
    ctx.fillStyle = hexToRgba(watermark.color || '#ffffff', Math.min(0.95, alpha + 0.35));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height - barH / 2, width - 48);
  }
  ctx.restore();
}

export function renderProjectToCanvas(
  ctx: CanvasRenderingContext2D,
  project: Project,
  images: LoadedImageMap,
  options?: { isExport?: boolean }
) {
  const isExport = options?.isExport ?? false;
  ctx.clearRect(0, 0, project.width, project.height);
  drawBackground(ctx, project.background, project.width, project.height, images);

  for (const el of project.elements) {
    if (!el.visible) continue;
    ctx.save();
    ctx.globalAlpha = el.opacity;
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    if (el.rotation !== 0) {
      ctx.rotate((el.rotation * Math.PI) / 180);
    }
    ctx.translate(-el.width / 2, -el.height / 2);

    if (el.type === 'image') {
      drawImageElement(ctx, el, images, isExport);
    } else if (el.type === 'text') {
      drawTextElement(ctx, el, { bypassCache: isExport });
    } else if (el.type === 'infocard') {
      drawInfoCardElement(ctx, el, project.guildInfo, project.ssEventInfo ?? DEFAULT_SS_EVENT_INFO);
    } else if (el.type === 'badge') {
      drawBadgeElement(ctx, el);
    } else if (el.type === 'shape') {
      drawShapeElement(ctx, el);
    }

    ctx.restore();
  }

  // 雰囲気エフェクト（雪・星屑・花びら）を全面へ美しく重ね掛け
  drawEffectOverlay(ctx, project.background.effectOverlay, project.width, project.height);

  // AI学習対策などの透過ウォーターマークを最前面へ重ね掛け
  drawWatermarkOverlay(ctx, project.background.watermark, project.width, project.height);
}

export function renderThumbnailDataUrl(project: Project, images: LoadedImageMap): string {
  const targetW = 420;
  const scale = targetW / project.width;
  const targetH = Math.round(project.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.scale(scale, scale);
  renderProjectToCanvas(ctx, project, images, { isExport: false });
  return canvas.toDataURL('image/jpeg', 0.78);
}

export function hitTestElement(
  elements: CanvasElement[],
  px: number,
  py: number
): CanvasElement | null {
  let fallbackHollowHit: CanvasElement | null = null;

  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (!el.visible) continue;
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const rad = (-el.rotation * Math.PI) / 180;
    const dx = px - cx;
    const dy = py - cy;
    const localX = dx * Math.cos(rad) - dy * Math.sin(rad) + el.width / 2;
    const localY = dx * Math.sin(rad) + dy * Math.cos(rad) + el.height / 2;

    if (localX < 0 || localX > el.width || localY < 0 || localY > el.height) continue;

    // 中空の装飾枠やなめらか霧フェードは背景クリック優先度を下げ、内側の文字・スクショ選択を邪魔しない
    if (
      el.type === 'shape' &&
      (el.shapeKind === 'corner-frame' ||
        el.shapeKind === 'viewfinder-frame' ||
        el.shapeKind === 'halftone-dots' ||
        el.shapeKind === 'guild-coin-frame' ||
        el.shapeKind === 'cover-shade' ||
        el.shapeKind === 'guild-cover-frame' ||
        el.shapeKind === 'guild-seat-frame' ||
        el.shapeKind === 'guild-magic-circle' ||
        el.shapeKind === 'guild-gold-frame' ||
        el.shapeKind === 'guild-neon-frame' ||
        el.shapeKind === 'cinema-bars-overlay' ||
        el.shapeKind === 'gradient-fade' ||
        el.shapeKind === 'magazine-fold' ||
        (el.shapeKind === 'rect' && el.fillOpacity <= 0.02))
    ) {
      const edgeBand = 24;
      const nearBorder =
        localX <= edgeBand ||
        localX >= el.width - edgeBand ||
        localY <= edgeBand ||
        localY >= el.height - edgeBand;
      if (nearBorder && !fallbackHollowHit) {
        fallbackHollowHit = el;
      }
      continue;
    }

    return el;
  }
  return fallbackHollowHit;
}
