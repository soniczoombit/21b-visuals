import { studioConfig } from '../config/studioConfig';

/**
 * High-resolution 1600x900 Cinema Reel Canvas Engine
 * Renders Brynn Rodrigues's real portfolio photography with Ken Burns cinema motion
 * AND dynamically locks the XXIB VISUALS logo + typography directly onto
 * the 3D Sony FX30 LCD texture so the text + background scale & stick together on scroll.
 */
export class CinemaReelEngine {
  constructor(width = 1400, height = 1000) {
    this.width = width;
    this.height = height;
    this.isPortrait = false;
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d', { alpha: false, desynchronized: true });
    this.cachedScrim = null;

    this.logoImg = new Image();
    this.logoLoaded = false;
    this.logoImg.crossOrigin = 'anonymous';
    this.logoImg.onload = () => {
      this.logoLoaded = true;
    };
    this.logoImg.src = studioConfig.logoWhiteSrc || '/assets/xxib-logo-white.png';

    const loopSource = studioConfig.porscheLoopSlides || studioConfig.heroSlides;
    this.slides = loopSource.map((s) => ({
      ...s,
      img: null,
      loaded: false,
      loadedAt: 0,
    }));

    this.slides.forEach((slide, sIdx) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = sIdx === 0 ? 'sync' : 'async';
      const markLoaded = () => {
        slide.img = img;
        slide.loaded = true;
        slide.loadedAt = performance.now();
      };
      img.onload = () => {
        if (sIdx > 0 && typeof img.decode === 'function') {
          img.decode().then(markLoaded).catch(markLoaded);
        } else {
          markLoaded();
        }
      };
      img.src = slide.src;
    });

    this.videoEl = null;
    this.usingCustomVideo = false;
    this.customVideoName = '';

    this.startTime = performance.now();
    this.hudOpacity = 0;
    this.titleOpacity = 0;
    this.forcedSlideIndex = null;
    this.currentSlideIndex = 0;
    this.onSlideChange = null;
  }

  setOrientation(portrait, compact = false) {
    const nextPortrait = !!portrait;
    const nextW = nextPortrait ? (compact ? 700 : 1000) : compact ? 1120 : 1400;
    const nextH = nextPortrait ? (compact ? 980 : 1400) : compact ? 800 : 1000;
    if (nextPortrait === this.isPortrait && this.width === nextW && this.height === nextH) {
      return false;
    }
    this.isPortrait = nextPortrait;
    this.width = nextW;
    this.height = nextH;
    this.canvas.width = nextW;
    this.canvas.height = nextH;
    this.cachedScrim = null;
    return true;
  }

  setHudOpacity(val) {
    this.hudOpacity = Math.max(0, Math.min(1, val));
  }

  setTitleOpacity(val) {
    this.titleOpacity = Math.max(0, Math.min(1, val));
  }

  setForcedSlide(index) {
    this.forcedSlideIndex = index;
    if (index !== null) {
      this.currentSlideIndex = index;
    }
  }

  loadCustomVideo(fileOrUrl, name = 'Custom Reel') {
    if (this.videoEl) {
      this.videoEl.pause();
      if (this.videoEl.src.startsWith('blob:')) {
        URL.revokeObjectURL(this.videoEl.src);
      }
    }
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;

    const src =
      typeof fileOrUrl === 'string' ? fileOrUrl : URL.createObjectURL(fileOrUrl);
    video.src = src;
    video.play().catch(() => {});

    this.videoEl = video;
    this.usingCustomVideo = true;
    this.customVideoName = name;
  }

  clearCustomVideo() {
    if (this.videoEl) {
      this.videoEl.pause();
      if (this.videoEl.src.startsWith('blob:')) {
        URL.revokeObjectURL(this.videoEl.src);
      }
      this.videoEl = null;
    }
    this.usingCustomVideo = false;
    this.customVideoName = '';
  }

  drawImageCover(ctx, img, w, h, zoom = 1.04, panX = 0, panY = 0) {
    const iw = img.naturalWidth || img.width || w;
    const ih = img.naturalHeight || img.height || h;
    const baseScale = Math.max(w / iw, h / ih) * zoom;
    const dw = iw * baseScale;
    const dh = ih * baseScale;
    ctx.drawImage(img, (w - dw) / 2 + panX, (h - dh) / 2 + panY, dw, dh);
  }

  update(now = performance.now()) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const t = (now - this.startTime) * 0.001;

    // 1. Custom uploaded video mode
    if (
      this.usingCustomVideo &&
      this.videoEl &&
      this.videoEl.readyState >= 2
    ) {
      this.drawImageCover(ctx, this.videoEl, w, h, 1.0);
      this.drawContrastGrade(ctx, w, h);
      if (this.titleOpacity > 0.01) {
        this.drawStickyHeroTitle(ctx, w, h, this.titleOpacity);
      }
      if (this.hudOpacity > 0.02) {
        this.drawViewfinderHud(ctx, w, h, t, this.hudOpacity, this.customVideoName);
      }
      return;
    }

    // 2. Calm, zero-jump Porsche 911 GT3 RS slideshow (4.2s/slide, continuous smoothstep crossfade)
    const total = this.slides.length;
    const slideDuration = 4.2;
    const cycle = (t / slideDuration) % total;
    const idx =
      this.forcedSlideIndex !== null
        ? this.forcedSlideIndex % total
        : Math.floor(cycle);
    const localProgress =
      this.forcedSlideIndex !== null
        ? (t % slideDuration) / slideDuration
        : cycle - Math.floor(cycle);

    if (idx !== this.currentSlideIndex) {
      this.currentSlideIndex = idx;
      if (this.onSlideChange) this.onSlideChange(idx);
    }

    const activeSlide = this.slides[idx];
    const nextSlide = this.slides[(idx + 1) % total];

    // Background base scrim before first image fades in
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#14171f');
    bg.addColorStop(0.55, '#1d1917');
    bg.addColorStop(1, '#0c0d11');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Continuous motion function strictly monotonic from slide entry (age 0..1.35) so handoffs never snap
    const drawSlideMotion = (slide, slideIdx, ageNorm, alpha = 1) => {
      if (!slide || !slide.loaded || !slide.img || alpha <= 0.005) return;
      const reveal = Math.min(1, (now - (slide.loadedAt || now)) / 420);
      const effectiveAlpha = alpha * reveal * reveal * (3 - 2 * reveal);
      if (effectiveAlpha <= 0.005) return;

      const dirX = slideIdx % 2 === 0 ? 1 : -1;
      const dirY = slideIdx % 3 === 0 ? 1 : -1;
      const easedAge = Math.max(0, ageNorm);
      const zoom = 1.015 + easedAge * 0.032;
      const panX = dirX * (easedAge - 0.5) * 14;
      const panY = dirY * (easedAge - 0.5) * 8;

      ctx.save();
      ctx.globalAlpha = effectiveAlpha;
      this.drawImageCover(ctx, slide.img, w, h, zoom, panX, panY);
      ctx.restore();
    };

    const crossStart = 0.66;
    const nextIdx = (idx + 1) % total;
    if (activeSlide && activeSlide.loaded && activeSlide.img) {
      drawSlideMotion(activeSlide, idx, localProgress, 1);

      if (
        this.forcedSlideIndex === null &&
        localProgress > crossStart &&
        nextSlide?.loaded &&
        nextSlide.img
      ) {
        const rawBlend = (localProgress - crossStart) / (1 - crossStart);
        const blend = rawBlend * rawBlend * (3 - 2 * rawBlend);
        // Next slide begins cleanly at negative lead-in (-0.34..0) matching handoff at localProgress=0
        const nextAge = localProgress - 1.0;
        drawSlideMotion(nextSlide, nextIdx, nextAge, blend);
      }
    } else if (this.slides[0]?.loaded && this.slides[0]?.img) {
      drawSlideMotion(this.slides[0], 0, 0.2, 1);
    }

    this.drawContrastGrade(ctx, w, h);

    // 3. Dynamic Brand Title LOCKED directly onto the camera LCD canvas during pull-back
    if (this.titleOpacity > 0.01) {
      this.drawStickyHeroTitle(ctx, w, h, this.titleOpacity);
    }

    // 4. Camera Viewfinder HUD fades in as camera zooms out
    if (this.hudOpacity > 0.02) {
      this.drawViewfinderHud(
        ctx,
        w,
        h,
        t,
        this.hudOpacity,
        activeSlide?.label || 'SHOWREEL'
      );
    }
  }

  drawContrastGrade(ctx, w, h) {
    // Rich editorial scrim cached once per engine instance (avoids reallocating gradients 60fps)
    if (!this.cachedScrim) {
      const centerScrim = ctx.createRadialGradient(
        w * 0.5,
        h * 0.48,
        w * 0.08,
        w * 0.5,
        h * 0.5,
        w * 0.72
      );
      centerScrim.addColorStop(0, 'rgba(12, 13, 18, 0.48)');
      centerScrim.addColorStop(0.55, 'rgba(12, 13, 18, 0.34)');
      centerScrim.addColorStop(1, 'rgba(10, 11, 15, 0.68)');
      this.cachedScrim = centerScrim;
    }
    ctx.fillStyle = this.cachedScrim;
    ctx.fillRect(0, 0, w, h);
  }

  drawTrackedText(ctx, text, x, y, letterSpacingPx) {
    const chars = Array.from(text);
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const totalW =
      widths.reduce((acc, w) => acc + w, 0) +
      letterSpacingPx * Math.max(0, chars.length - 1);
    let cursor = x - totalW / 2;
    ctx.textAlign = 'left';
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cursor, y);
      cursor += widths[i] + letterSpacingPx;
    }
  }

  measureTrackedWidth(ctx, text, letterSpacingPx) {
    const chars = Array.from(text);
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    return (
      widths.reduce((acc, w) => acc + w, 0) +
      letterSpacingPx * Math.max(0, chars.length - 1)
    );
  }

  drawTrackedSegment(ctx, text, startX, y, letterSpacingPx) {
    const chars = Array.from(text);
    ctx.textAlign = 'left';
    let cursor = startX;
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cursor, y);
      cursor += ctx.measureText(chars[i]).width + letterSpacingPx;
    }
    return cursor;
  }

  drawStickyHeroTitle(ctx, w, h, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;

    const centerX = w * 0.5;
    // Portrait draws cleaner 2-line lockup inside 700x980 matching DOM; landscape keeps exact 2100x1500 proportions
    const scale = this.isPortrait ? w / 1500 : Math.min(w / 2100, h / 1500);
    const logoCenterY = h * 0.45;

    // 1. Main Brand Logo centered at 45% height (zero CPU shadowBlur for 120Hz mobile smoothness)
    ctx.save();
    if (this.logoLoaded && this.logoImg.naturalWidth > 0) {
      const targetH = 217.5 * scale;
      const ratio = this.logoImg.naturalWidth / this.logoImg.naturalHeight;
      const targetW = targetH * ratio;
      ctx.drawImage(
        this.logoImg,
        centerX - targetW / 2,
        logoCenterY - targetH / 2,
        targetW,
        targetH
      );
    } else {
      ctx.font = `800 ${Math.round(96 * scale)}px "Syne", "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillStyle = '#f8f6f0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(studioConfig.displayTitle, centerX, logoCenterY);
    }
    ctx.restore();

    // 2. Delicate warm-gold editorial hairline rule
    const ruleHalf = 100 * scale;
    const ruleY = logoCenterY + 172 * scale;
    const grad = ctx.createLinearGradient(centerX - ruleHalf, ruleY, centerX + ruleHalf, ruleY);
    grad.addColorStop(0, 'rgba(200, 155, 84, 0)');
    grad.addColorStop(0.5, 'rgba(200, 155, 84, 0.78)');
    grad.addColorStop(1, 'rgba(200, 155, 84, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(centerX - ruleHalf, ruleY, ruleHalf * 2, Math.max(1, 2 * scale));

    // 3. Matching editorial discipline strip (crisp GPU text, zero expensive Gaussian shadowBlur)
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const sansPx = 22 * scale;
    const serifPx = 32 * scale;
    const starPx = 18 * scale;
    const sansFont = `500 ${sansPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const serifFont = `italic 400 ${serifPx}px "Instrument Serif", Georgia, serif`;
    const starFont = `500 ${starPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const sansTrackPx = 0.26 * sansPx;
    const serifTrackPx = 0.05 * serifPx;
    const gap = 24 * scale;

    const s1 = 'COMMERCIAL PHOTOGRAPHY';
    const s2 = 'Cinema Direction';
    const s3 = 'VISUAL STORYTELLING';
    const star = '✦';

    const hasNativeSpacing = 'letterSpacing' in ctx;
    const measureSeg = (text, font, trackPx) => {
      ctx.font = font;
      if (hasNativeSpacing) {
        ctx.letterSpacing = `${trackPx}px`;
        return ctx.measureText(text).width;
      }
      return this.measureTrackedWidth(ctx, text, trackPx);
    };
    const drawSeg = (text, font, trackPx, x, y) => {
      ctx.font = font;
      if (hasNativeSpacing) {
        ctx.letterSpacing = `${trackPx}px`;
        ctx.fillText(text, x, y);
      } else {
        this.drawTrackedSegment(ctx, text, x, y, trackPx);
      }
    };

    const w1 = measureSeg(s1, sansFont, sansTrackPx);
    const w3 = measureSeg(s3, sansFont, sansTrackPx);
    const w2 = measureSeg(s2, serifFont, serifTrackPx);
    ctx.font = starFont;
    if (hasNativeSpacing) ctx.letterSpacing = '0px';
    const wStar = ctx.measureText(star).width;

    if (this.isPortrait) {
      const y1 = logoCenterY + 224 * scale;
      const y2 = logoCenterY + 268 * scale;
      ctx.fillStyle = 'rgba(244, 241, 234, 0.90)';
      drawSeg(s1, sansFont, sansTrackPx, centerX - w1 / 2, y1);

      const line2W = w2 + wStar + w3 + gap * 2;
      let curX2 = centerX - line2W / 2;
      ctx.fillStyle = '#F4F1EA';
      drawSeg(s2, serifFont, serifTrackPx, curX2, y2);
      curX2 += w2 + gap;

      ctx.font = starFont;
      if (hasNativeSpacing) ctx.letterSpacing = '0px';
      ctx.fillStyle = '#C89B54';
      ctx.fillText(star, curX2, y2);
      curX2 += wStar + gap;

      ctx.fillStyle = 'rgba(244, 241, 234, 0.90)';
      drawSeg(s3, sansFont, sansTrackPx, curX2, y2);
    } else {
      const totalW = w1 + w2 + w3 + wStar * 2 + gap * 4;
      let curX = centerX - totalW / 2;
      const y = logoCenterY + 232 * scale;

      ctx.fillStyle = 'rgba(244, 241, 234, 0.90)';
      drawSeg(s1, sansFont, sansTrackPx, curX, y);
      curX += w1 + gap;

      ctx.font = starFont;
      if (hasNativeSpacing) ctx.letterSpacing = '0px';
      ctx.fillStyle = '#C89B54';
      ctx.fillText(star, curX, y);
      curX += wStar + gap;

      ctx.fillStyle = '#F4F1EA';
      drawSeg(s2, serifFont, serifTrackPx, curX, y);
      curX += w2 + gap;

      ctx.font = starFont;
      if (hasNativeSpacing) ctx.letterSpacing = '0px';
      ctx.fillStyle = '#C89B54';
      ctx.fillText(star, curX, y);
      curX += wStar + gap;

      ctx.fillStyle = 'rgba(244, 241, 234, 0.90)';
      drawSeg(s3, sansFont, sansTrackPx, curX, y);
    }

    if (hasNativeSpacing) ctx.letterSpacing = '0px';
    ctx.restore();
    ctx.restore();
  }

  drawViewfinderHud(ctx, w, h, t, alpha, clipName) {
    ctx.save();
    ctx.globalAlpha = alpha;

    const hudScale = Math.min(w, h) / 1000;
    const pad = Math.round(38 * hudScale);
    const bracket = Math.round(32 * hudScale);
    ctx.strokeStyle = 'rgba(246, 244, 238, 0.78)';
    ctx.lineWidth = Math.max(1.5, 2.2 * hudScale);

    const corners = [
      [pad, pad, 1, 1],
      [w - pad, pad, -1, 1],
      [pad, h - pad, 1, -1],
      [w - pad, h - pad, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * bracket, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * bracket);
      ctx.stroke();
    }

    // REC dot & live timecode
    const dotOffX = Math.round(28 * hudScale);
    const dotOffY = Math.round(32 * hudScale);
    const blink = Math.sin(t * 4) > -0.2;
    ctx.fillStyle = blink ? '#e85d38' : 'rgba(232,93,56,0.3)';
    ctx.beginPath();
    ctx.arc(pad + dotOffX, pad + dotOffY, Math.max(4, 7 * hudScale), 0, Math.PI * 2);
    ctx.fill();

    const secs = Math.floor(t) % 60;
    const mins = Math.floor(t / 60) % 60;
    const frames = Math.floor((t * 24) % 24);
    const tc = `REC  00:${String(mins).padStart(2, '0')}:${String(secs).padStart(
      2,
      '0'
    )}:${String(frames).padStart(2, '0')}`;

    const hudPx = Math.max(11, Math.round(20 * hudScale));
    ctx.font = `700 ${hudPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = '#f6f4ee';
    ctx.textAlign = 'left';
    ctx.fillText(tc, pad + Math.round(48 * hudScale), pad + Math.round(39 * hudScale));

    ctx.textAlign = 'right';
    ctx.fillStyle = '#c89b54';
    ctx.fillText(clipName.toUpperCase(), w - pad - Math.round(20 * hudScale), pad + Math.round(39 * hudScale));

    ctx.fillStyle = 'rgba(246, 244, 238, 0.85)';
    ctx.fillText('4K 60P   1/125   f/1.4   ISO 400', w - pad - Math.round(20 * hudScale), h - pad - Math.round(24 * hudScale));

    ctx.textAlign = 'left';
    ctx.fillText('XXIB VISUALS · S-LOG3', pad + Math.round(20 * hudScale), h - pad - Math.round(24 * hudScale));

    ctx.restore();
  }
}
