import { studioConfig } from '../config/studioConfig';

function drawCover(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width || w;
  const ih = img.naturalHeight || img.height || h;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, x + (w - dw) * 0.5, y + (h - dh) * 0.5, dw, dh);
  ctx.restore();
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve(img)).catch(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Builds two GPU texture atlases matched 1:1 to the curved 1.43:1 panel proportions:
 * 1) heroAtlas (1840x3000, 2x3 grid of 920x1000 hero frames matching 64% left panel aspect)
 * 2) reelAtlas (2400x2020, 6 columns x 5 distinct 400x404 tiles matching 36% right reel aspect)
 * Decodes images off-thread and coalesces uploads to eliminate GPU upload stalls.
 */
export async function buildPanoramaAtlases(onAtlasUpdate) {
  const themes = studioConfig.categoryThemes;

  // Hero Atlas: 2 cols x 3 rows -> cell size 920x1000 (0.92:1 matches 64% of 1.43:1 card)
  const CELL_W = 920;
  const CELL_H = 1000;
  const heroCanvas = document.createElement('canvas');
  heroCanvas.width = CELL_W * 2;
  heroCanvas.height = CELL_H * 3;
  const hCtx = heroCanvas.getContext('2d', { alpha: false });
  hCtx.fillStyle = '#0d0e12';
  hCtx.fillRect(0, 0, heroCanvas.width, heroCanvas.height);

  // Reel Atlas: 6 cols (400px wide) x 5 distinct tiles (404px tall each) -> 2400x2020
  const REEL_TILE_W = 400;
  const REEL_TILE_H = 404;
  const reelCanvas = document.createElement('canvas');
  reelCanvas.width = REEL_TILE_W * 6;
  reelCanvas.height = REEL_TILE_H * 5;
  const rCtx = reelCanvas.getContext('2d', { alpha: false });
  rCtx.fillStyle = '#0d0e12';
  rCtx.fillRect(0, 0, reelCanvas.width, reelCanvas.height);

  // Draw crisp base placeholders immediately so WebGL renders frame 0 without delay
  themes.forEach((theme, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const hx = col * CELL_W;
    const hy = row * CELL_H;
    hCtx.fillStyle = '#14161c';
    hCtx.fillRect(hx, hy, CELL_W, CELL_H);
    hCtx.fillStyle = '#F4F1EA';
    hCtx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
    hCtx.textAlign = 'left';
    hCtx.textBaseline = 'bottom';
    hCtx.fillText(theme.label, hx + 38, hy + CELL_H - 36);
  });

  if (onAtlasUpdate) {
    onAtlasUpdate(heroCanvas, reelCanvas, { heroDirty: true, reelDirty: true });
  }

  // Coalesce async GPU uploads on the next frame so concurrent completions don't trigger redundant uploads
  let pendingHero = false;
  let pendingReel = false;
  let flushScheduled = false;
  const scheduleFlush = (heroChanged, reelChanged) => {
    if (heroChanged) pendingHero = true;
    if (reelChanged) pendingReel = true;
    if (flushScheduled) return;
    flushScheduled = true;
    requestAnimationFrame(() => {
      flushScheduled = false;
      const flags = { heroDirty: pendingHero, reelDirty: pendingReel };
      pendingHero = false;
      pendingReel = false;
      if ((flags.heroDirty || flags.reelDirty) && onAtlasUpdate) {
        onAtlasUpdate(heroCanvas, reelCanvas, flags);
      }
    });
  };

  // Phase 1: Prioritize loading the 6 main Hero plates first so every card cover is immediately crisp
  await Promise.all(
    themes.map(async (theme, idx) => {
      const heroImg = await loadImage(theme.collage[0]);
      if (!heroImg) return;
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const hx = col * CELL_W;
      const hy = row * CELL_H;
      drawCover(hCtx, heroImg, hx, hy, CELL_W, CELL_H);
      const scrim = hCtx.createLinearGradient(0, hy + CELL_H - 250, 0, hy + CELL_H);
      scrim.addColorStop(0, 'rgba(0,0,0,0)');
      scrim.addColorStop(1, 'rgba(0,0,0,0.78)');
      hCtx.fillStyle = scrim;
      hCtx.fillRect(hx, hy + CELL_H - 250, CELL_W, 250);

      hCtx.save();
      hCtx.fillStyle = '#FFFFFF';
      hCtx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
      hCtx.textAlign = 'left';
      hCtx.textBaseline = 'bottom';
      hCtx.shadowColor = 'rgba(0,0,0,0.75)';
      hCtx.shadowBlur = 12;
      if ('letterSpacing' in hCtx) hCtx.letterSpacing = '4px';
      hCtx.fillText(theme.label, hx + 38, hy + CELL_H - 38);
      if ('letterSpacing' in hCtx) hCtx.letterSpacing = '0px';
      hCtx.restore();
    })
  );
  scheduleFlush(true, false);

  // Phase 2: Stream reel slides cleanly in batches and upload reelCanvas only once ready (or in clean micro-batches)
  await Promise.all(
    themes.map(async (theme, idx) => {
      const categoryPhotos = studioConfig.portfolioItems
        .filter((item) => item.category === theme.id)
        .map((item) => item.imageSrc);
      const fallbackSrcs = Array.from(
        new Set(categoryPhotos.filter((src) => src !== theme.collage[0]))
      );
      const fiveSrcs =
        theme.reelSlides && theme.reelSlides.length >= 5
          ? theme.reelSlides.slice(0, 5)
          : Array.from({ length: 5 }, (_, k) => fallbackSrcs[k % fallbackSrcs.length]);

      const reelImgs = await Promise.all(fiveSrcs.map(loadImage));
      const rx = idx * REEL_TILE_W;
      reelImgs.forEach((img, rIdx) => {
        if (img) {
          drawCover(rCtx, img, rx, rIdx * REEL_TILE_H, REEL_TILE_W, REEL_TILE_H);
        }
      });
      scheduleFlush(false, true);
    })
  );
}
