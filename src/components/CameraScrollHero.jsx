import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, Camera, Play } from 'lucide-react';
import { studioConfig } from '../config/studioConfig';
import { CinemaReelEngine } from '../engine/cinemaReelCanvas';
import { computeInvHomographyMat3, computeMatrix3d } from '../utils/homography';

gsap.registerPlugin(ScrollTrigger);

const TOTAL_FRAMES = 102;
const ATLAS_COLS = 6;
const ATLAS_ROWS = 6;
const FRAMES_PER_ATLAS = ATLAS_COLS * ATLAS_ROWS; // 36 tiles/atlas
const ATLAS_FRAMES = FRAMES_PER_ATLAS * 2; // 72 evenly-spaced keyframes across 0..101 (2 atlases = 0 texture swaps)
const POSE_STOPS = [0.0, 0.36, 0.88];
const FRAME0_CORNERS = [
  [0.24492, 0.1538],
  [0.82219, 0.15218],
  [0.81984, 0.8854],
  [0.24663, 0.88174],
];
const frameUrl = (index) =>
  `/fx30-frames/f_${String(index + 1).padStart(4, '0')}.webp`;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const expLerp = (a, b, t) => a * Math.pow(b / a, t);
const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vScreenUv;
void main() {
  vScreenUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 vScreenUv;
uniform sampler2D uFrameTex;
uniform sampler2D uReelTex;
uniform sampler2D uAtlas0;
uniform sampler2D uAtlas1;
uniform vec2 uImgOffset;
uniform vec2 uImgSize;
uniform mat3 uHInv;
uniform float uFrameMix;
uniform float uHasLcd;
uniform float uPortrait;
uniform float uAtlasSlot;
uniform vec2 uTileTexelInv;

vec4 sampleCameraFrame(vec2 uv) {
  if (uAtlasSlot < -0.5) {
    return texture2D(uFrameTex, uv);
  }
  vec2 inset = uTileTexelInv * 1.75;
  vec2 localUv = clamp(uv, inset, vec2(1.0) - inset);
  float slot = floor(uAtlasSlot + 0.5);
  if (slot < 35.5) {
    float row = floor((slot + 0.1) / 6.0);
    float col = slot - row * 6.0;
    vec2 aUv = vec2((col + localUv.x) / 6.0, (row + localUv.y) / 6.0);
    return texture2D(uAtlas0, aUv);
  }
  float idx = slot - 36.0;
  float row = floor((idx + 0.1) / 6.0);
  float col = idx - row * 6.0;
  vec2 aUv = vec2((col + localUv.x) / 6.0, (row + localUv.y) / 6.0);
  return texture2D(uAtlas1, aUv);
}

void main() {
  vec3 bg = vec3(1.0 / 255.0);

  vec2 virtUv = (vScreenUv - uImgOffset) / uImgSize;
  if (virtUv.x < 0.0 || virtUv.x > 1.0 || virtUv.y < 0.0 || virtUv.y > 1.0) {
    gl_FragColor = vec4(bg, 1.0);
    return;
  }

  // Dynamic 90-deg CCW vertical orientation for portrait phones (dial/body on top, flip screen on bottom)
  vec2 imgUv = uPortrait > 0.5 ? vec2(1.0 - virtUv.y, virtUv.x) : virtUv;

  // Compute upright LCD reel UV via inverse homography (matches both live & pre-frame fallback)
  vec3 p = uHInv * vec3(imgUv, 1.0);
  vec2 rawReelUv = p.xy / p.z;
  vec2 reelUv = uPortrait > 0.5 ? vec2(rawReelUv.y, 1.0 - rawReelUv.x) : rawReelUv;

  vec3 lcdCol = bg;
  if (uHasLcd > 0.5 && reelUv.x >= -0.02 && reelUv.x <= 1.02 && reelUv.y >= -0.02 && reelUv.y <= 1.02) {
    lcdCol = texture2D(uReelTex, clamp(reelUv, 0.0, 1.0)).rgb * 0.96;
  }

  if (uFrameMix <= 0.002) {
    gl_FragColor = vec4(lcdCol, 1.0);
    return;
  }

  vec4 cam = sampleCameraFrame(imgUv);
  vec3 frameCol;
  if (uHasLcd > 0.5 && cam.a < 0.996) {
    // Eliminate any residual green-screen chroma spill along the anti-aliased LCD bezel edge
    cam.g = min(cam.g, max(cam.r, cam.b));
    frameCol = mix(lcdCol, cam.rgb, cam.a);
  } else {
    frameCol = cam.rgb;
  }

  gl_FragColor = vec4(mix(lcdCol, frameCol, uFrameMix), 1.0);
}
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}

export default function CameraScrollHero({ onNavigate }) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const heroStaticRef = useRef(null);
  const heroStaticBtnRef = useRef(null);
  const heroStaticImgRef = useRef(null);
  const heroStaticRuleRef = useRef(null);
  const heroStaticTagRef = useRef(null);
  const heroStaticSerifRef = useRef(null);
  const heroTrackedRef = useRef(null);
  const heroTrackedPortraitRef = useRef(null);
  const ctaOverlayRef = useRef(null);
  const scrollHintRef = useRef(null);
  const telemetryRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !canvas) return;

    const gl =
      canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }) ||
      canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!gl) return;

    // 1. Compile 1-pass projective homography + RGBA composite shader
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uFrameTexLoc = gl.getUniformLocation(prog, 'uFrameTex');
    const uReelTexLoc = gl.getUniformLocation(prog, 'uReelTex');
    const uAtlas0Loc = gl.getUniformLocation(prog, 'uAtlas0');
    const uAtlas1Loc = gl.getUniformLocation(prog, 'uAtlas1');
    const uImgOffsetLoc = gl.getUniformLocation(prog, 'uImgOffset');
    const uImgSizeLoc = gl.getUniformLocation(prog, 'uImgSize');
    const uHInvLoc = gl.getUniformLocation(prog, 'uHInv');
    const uFrameMixLoc = gl.getUniformLocation(prog, 'uFrameMix');
    const uHasLcdLoc = gl.getUniformLocation(prog, 'uHasLcd');
    const uPortraitLoc = gl.getUniformLocation(prog, 'uPortrait');
    const uAtlasSlotLoc = gl.getUniformLocation(prog, 'uAtlasSlot');
    const uTileTexelInvLoc = gl.getUniformLocation(prog, 'uTileTexelInv');

    const createTex = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    };

    const frameTex = createTex();
    const reelTex = createTex();
    const atlasTex0 = createTex();
    const atlasTex1 = createTex();

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);

    // 2. Live CinemaReelEngine (dynamically swaps between 1400x1000 landscape & 1000x1400 portrait)
    const reel = new CinemaReelEngine(1400, 1000);

    let cancelled = false;
    let frame0Uploaded = false;
    let reelTexAllocated = false;
    let atlas0Allocated = false;
    let atlas1Allocated = false;
    let atlas0Dirty = false;
    let atlas1Dirty = false;
    let completedAtlasSlots = 0;
    let firstFrameReadyAt = 0;
    let lastReelUploadMs = 0;
    let lastScrollActivityMs = 0;
    const slotOrigIdx = Array.from({ length: ATLAS_FRAMES }, (_, k) =>
      Math.round((k / (ATLAS_FRAMES - 1)) * (TOTAL_FRAMES - 1))
    );
    const slotReady = new Array(ATLAS_FRAMES).fill(false);
    let hInvCache = new Array(TOTAL_FRAMES).fill(null);
    let cornersCache = new Array(TOTAL_FRAMES).fill(null);
    // Synchronously seeded from FRAME0_CORNERS so mount layout has zero corners.json jump
    cornersCache[0] = FRAME0_CORNERS;
    hInvCache[0] = computeInvHomographyMat3(FRAME0_CORNERS);
    const lcd0 = {
      cx: (Math.max(FRAME0_CORNERS[0][0], FRAME0_CORNERS[3][0]) + Math.min(FRAME0_CORNERS[1][0], FRAME0_CORNERS[2][0])) * 0.5,
      cy: (Math.max(FRAME0_CORNERS[0][1], FRAME0_CORNERS[1][1]) + Math.min(FRAME0_CORNERS[3][1], FRAME0_CORNERS[2][1])) * 0.5,
      w: Math.min(FRAME0_CORNERS[1][0], FRAME0_CORNERS[2][0]) - Math.max(FRAME0_CORNERS[0][0], FRAME0_CORNERS[3][0]),
      h: Math.min(FRAME0_CORNERS[3][1], FRAME0_CORNERS[2][1]) - Math.max(FRAME0_CORNERS[0][1], FRAME0_CORNERS[1][1]),
    };
    let staticLayoutKey = '';

    fetch('/fx30-frames/corners.json')
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        const corners = data.corners || [];
        for (let i = 0; i < corners.length; i++) {
          if (corners[i]) {
            cornersCache[i] = corners[i];
            hInvCache[i] = computeInvHomographyMat3(corners[i]);
          }
        }
      })
      .catch(() => {});

    const state = {
      targetProgress: 0,
      smoothProgress: 0,
      runwayPx: 800,
      sectionHeight: 1600,
      sectionTop: 0,
      cw: 1280,
      ch: 800,
      dpr: 1,
      inView: true,
    };

    const resizeCanvas = () => {
      const vw = stage.clientWidth || window.innerWidth;
      const vh = stage.clientHeight || window.innerHeight;
      const rawDpr = window.devicePixelRatio || 1;
      const dpr = vw >= 1600 ? Math.min(rawDpr, 1.5) : Math.min(rawDpr, 2);
      const cw = Math.round(vw * dpr);
      const ch = Math.round(vh * dpr);
      canvas.width = cw;
      canvas.height = ch;
      state.cw = cw;
      state.ch = ch;
      state.dpr = dpr;
      state.sectionTop = section.offsetTop || 0;
      state.sectionHeight = section.clientHeight || vh * 2;
      state.runwayPx = Math.max(1, state.sectionHeight - (stage.clientHeight || vh));
      staticLayoutKey = '';
      gl.viewport(0, 0, cw, ch);
    };
    resizeCanvas();

    const isConstrainedMobile =
      window.innerWidth < 850 ||
      (typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches);

    const maxTexSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
    const tileW = !isConstrainedMobile && maxTexSize >= 8192 ? 960 : 640;
    const tileH = !isConstrainedMobile && maxTexSize >= 8192 ? 540 : 360;

    // 2 permanent packed GPU Sprite Atlases (~66MB total VRAM on phone, 0 mid-scroll texture eviction)
    const makeAtlasCanvas = () => {
      const c = document.createElement('canvas');
      c.width = tileW * ATLAS_COLS;
      c.height = tileH * ATLAS_ROWS;
      const ctx = c.getContext('2d', { alpha: true });
      ctx.clearRect(0, 0, c.width, c.height);
      return { c, ctx };
    };
    const atlas0 = makeAtlasCanvas();
    const atlas1 = makeAtlasCanvas();

    // Seed empty atlas textures once so WebGL never samples unbound texture units
    const initBlankAtlas = (tex, unit, c) => {
      gl.activeTexture(unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    };
    initBlankAtlas(atlasTex0, gl.TEXTURE2, atlas0.c);
    atlas0Allocated = true;
    initBlankAtlas(atlasTex1, gl.TEXTURE3, atlas1.c);
    atlas1Allocated = true;

    const flushAtlasesToGpu = () => {
      if (cancelled) return;
      if (atlas0Dirty && atlas0.c.width > 1) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, atlasTex0);
        if (!atlas0Allocated) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas0.c);
          atlas0Allocated = true;
        } else {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, atlas0.c);
        }
        atlas0Dirty = false;
      }
      if (atlas1Dirty && atlas1.c.width > 1) {
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, atlasTex1);
        if (!atlas1Allocated) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas1.c);
          atlas1Allocated = true;
        } else {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, atlas1.c);
        }
        atlas1Dirty = false;
      }
      if (completedAtlasSlots >= ATLAS_FRAMES) {
        // Free temporary 2D canvas RAM completely once all 72 frames live on the 2 GPU atlases
        atlas0.c.width = 1;
        atlas0.c.height = 1;
        atlas1.c.width = 1;
        atlas1.c.height = 1;
      }
    };

    const paintSlotToAtlas = (slotIdx, texSource) => {
      if (cancelled || slotReady[slotIdx]) return;
      const inFirst = slotIdx < FRAMES_PER_ATLAS;
      const target = inFirst ? atlas0 : atlas1;
      if (target.c.width <= 1) return;
      const localIdx = inFirst ? slotIdx : slotIdx - FRAMES_PER_ATLAS;
      const col = localIdx % ATLAS_COLS;
      const row = Math.floor(localIdx / ATLAS_COLS);
      target.ctx.clearRect(col * tileW, row * tileH, tileW, tileH);
      target.ctx.drawImage(texSource, col * tileW, row * tileH, tileW, tileH);
      slotReady[slotIdx] = true;
      completedAtlasSlots++;
      if (inFirst) atlas0Dirty = true;
      else atlas1Dirty = true;
    };

    const loadAtlasSlot = (slotIdx) => {
      const origIdx = slotOrigIdx[slotIdx];
      const img = new Image();
      img.decoding = slotIdx === 0 ? 'sync' : 'async';
      img.src = frameUrl(origIdx);

      const acceptSource = (src, closeAfter) => {
        if (cancelled) {
          if (closeAfter && typeof src.close === 'function') src.close();
          return;
        }
        if (slotIdx === 0 && !frame0Uploaded) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, frameTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
          frame0Uploaded = true;
          firstFrameReadyAt = performance.now();
        }
        paintSlotToAtlas(slotIdx, src);
        if (closeAfter && typeof src.close === 'function') {
          src.close();
        }
        ensureLoop();
      };

      img.onload = () => {
        if (typeof window.createImageBitmap === 'function') {
          const opts =
            slotIdx === 0
              ? isConstrainedMobile
                ? { resizeWidth: 1280, resizeHeight: 720, resizeQuality: 'high' }
                : undefined
              : { resizeWidth: tileW, resizeHeight: tileH, resizeQuality: 'high' };
          window
            .createImageBitmap(img, opts)
            .then((bmp) => acceptSource(bmp, true))
            .catch(() => acceptSource(img, false));
        } else if (typeof img.decode === 'function') {
          img.decode().then(() => acceptSource(img, false)).catch(() => acceptSource(img, false));
        } else {
          acceptSource(img, false);
        }
      };
    };

    // Priority stream: frame 0 -> 18 sparse keyframes -> remaining frames into 2 packed atlases
    loadAtlasSlot(0);
    const coarseSlots = [];
    const fineSlots = [];
    const seenSlots = new Set([0]);
    for (let step = 8; step >= 1; step = Math.floor(step / 2)) {
      for (let k = step; k < ATLAS_FRAMES; k += step) {
        if (!seenSlots.has(k)) {
          seenSlots.add(k);
          if (step >= 4) coarseSlots.push(k);
          else fineSlots.push(k);
        }
      }
      if (step === 1) break;
    }
    coarseSlots.forEach(loadAtlasSlot);
    let fineTimerId = 0;
    const loadFineBatch = (start = 0) => {
      if (cancelled || start >= fineSlots.length) return;
      const end = Math.min(start + 12, fineSlots.length);
      for (let i = start; i < end; i++) loadAtlasSlot(fineSlots[i]);
      if (end < fineSlots.length) {
        fineTimerId = window.setTimeout(() => loadFineBatch(end), 24);
      }
    };
    fineTimerId = window.setTimeout(() => loadFineBatch(0), 40);

    // Predefined Choreographed Scroll Poses + Responsive Smooth Eased Glide (zero awkward mid-frame stops)
    let poseTimerId = 0;
    let glideRafId = 0;
    let isAutoGliding = false;
    let touchActive = false;
    let gestureStartP = 0;
    let lastTouchEndMs = 0;
    let suppressSettleUntil = 0;

    const cancelPoseGlide = () => {
      clearTimeout(poseTimerId);
      if (glideRafId) {
        cancelAnimationFrame(glideRafId);
        glideRafId = 0;
      }
      isAutoGliding = false;
    };

    const glideToScrollY = (targetY, durationMs = 560) => {
      cancelPoseGlide();
      const clampedY = Math.max(0, targetY);
      const startY = window.scrollY;
      const dist = clampedY - startY;
      if (Math.abs(dist) < 4) return;

      // Desktop uses Lenis inertial engine directly; mobile touch uses crisp frame-synced cubic ease-out
      if (!isConstrainedMobile && window.__lenis) {
        isAutoGliding = true;
        window.__lenis.scrollTo(clampedY, {
          duration: durationMs / 1000,
          onComplete: () => {
            isAutoGliding = false;
          },
        });
        return;
      }

      isAutoGliding = true;
      const t0 = performance.now();
      const stepGlide = (now) => {
        if (cancelled || touchActive) {
          isAutoGliding = false;
          glideRafId = 0;
          return;
        }
        const elapsed = Math.min(1, (now - t0) / durationMs);
        const eased = 1 - Math.pow(1 - elapsed, 3);
        window.scrollTo(0, startY + dist * eased);
        ensureLoop();
        if (elapsed < 1) {
          glideRafId = requestAnimationFrame(stepGlide);
        } else {
          isAutoGliding = false;
          glideRafId = 0;
        }
      };
      glideRafId = requestAnimationFrame(stepGlide);
    };

    const schedulePoseSettle = (delayMs = 170) => {
      clearTimeout(poseTimerId);
      if (touchActive || isAutoGliding || performance.now() < suppressSettleUntil) return;
      poseTimerId = window.setTimeout(() => {
        if (cancelled || touchActive || isAutoGliding || performance.now() < suppressSettleUntil) return;
        const curP = (window.scrollY - state.sectionTop) / state.runwayPx;
        if (curP <= 0.015 || curP >= 0.94) return;

        const deltaFromStart = curP - gestureStartP;
        let targetPose = null;
        if (deltaFromStart > 0.03) {
          targetPose = POSE_STOPS.find((s) => s > gestureStartP + 0.04);
          if (targetPose === undefined) {
            glideToScrollY(state.sectionTop + state.runwayPx + 2, 520);
            gestureStartP = 1;
            return;
          }
        } else if (deltaFromStart < -0.03) {
          for (let i = POSE_STOPS.length - 1; i >= 0; i--) {
            if (POSE_STOPS[i] < gestureStartP - 0.04) {
              targetPose = POSE_STOPS[i];
              break;
            }
          }
          if (targetPose === null) targetPose = 0;
        } else {
          // Small nudge snaps back cleanly to closest pose
          targetPose = POSE_STOPS.reduce((best, s) =>
            Math.abs(s - curP) < Math.abs(best - curP) ? s : best
          , POSE_STOPS[0]);
        }

        if (targetPose !== null && Math.abs(targetPose - curP) >= 0.014) {
          glideToScrollY(state.sectionTop + targetPose * state.runwayPx, isConstrainedMobile ? 420 : 760);
          gestureStartP = targetPose;
        }
      }, delayMs);
    };

    const onTouchStart = (e) => {
      if (e.target?.closest?.('button, a')) {
        suppressSettleUntil = performance.now() + 1400;
        cancelPoseGlide();
        return;
      }
      touchActive = true;
      cancelPoseGlide();
      gestureStartP = clamp01((window.scrollY - state.sectionTop) / state.runwayPx);
    };

    const onTouchEnd = (e) => {
      if (e.target?.closest?.('button, a') || performance.now() < suppressSettleUntil) {
        touchActive = false;
        return;
      }
      touchActive = false;
      lastTouchEndMs = performance.now();
      schedulePoseSettle(95);
    };

    const onWheelHero = () => {
      if (performance.now() < suppressSettleUntil) return;
      if (isAutoGliding) cancelPoseGlide();
      const nowMs = performance.now();
      if (nowMs - lastScrollActivityMs > 260) {
        gestureStartP = clamp01((window.scrollY - state.sectionTop) / state.runwayPx);
      }
      schedulePoseSettle(230);
    };

    const onContextLost = (e) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      atlas0Allocated = false;
      atlas1Allocated = false;
      reelTexAllocated = false;
      frame0Uploaded = false;
      loadAtlasSlot(0);
      atlas0Dirty = true;
      atlas1Dirty = true;
      flushAtlasesToGpu();
      ensureLoop();
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    const identityMat3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    let lastTime = performance.now();
    let rafId = 0;

    function ensureLoop() {
      if (
        !cancelled &&
        !rafId &&
        (state.inView || atlas0Dirty || atlas1Dirty || Math.abs(state.targetProgress - state.smoothProgress) > 0.0002)
      ) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    // Read scrollY synchronously in rAF for zero-lag 120Hz ProMotion sync; ScrollTrigger keeps resize/Lenis refreshed
    const gsapCtx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          state.targetProgress = self.progress;
          ensureLoop();
        },
      });
    }, section);

    const onScrollWake = () => {
      ensureLoop();
      if (!isAutoGliding && !touchActive && performance.now() - lastTouchEndMs < 1400) {
        schedulePoseSettle(105);
      }
    };
    const handleResize = () => {
      resizeCanvas();
      ScrollTrigger.refresh();
      ensureLoop();
    };
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            resizeCanvas();
            ensureLoop();
          })
        : null;
    if (ro) ro.observe(stage);
    window.addEventListener('scroll', onScrollWake, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('wheel', onWheelHero, { passive: true });
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('orientationchange', handleResize);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              state.inView = !!entry?.isIntersecting;
              if (state.inView) {
                lastTime = performance.now();
                ensureLoop();
              }
            },
            { rootMargin: '140px 0px' }
          )
        : null;
    if (io) io.observe(section);

    function tick(now) {
      rafId = 0;
      if (cancelled) return;

      // Sync target progress directly with scrollY inside rAF for silky 120Hz mobile touch responsiveness
      const liveScrollP = clamp01((window.scrollY - state.sectionTop) / state.runwayPx);
      if (Math.abs(liveScrollP - state.targetProgress) > 0.0004) {
        state.targetProgress = liveScrollP;
        lastScrollActivityMs = now;
      }

      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      const cw = state.cw;
      const ch = state.ch;
      const aspect = cw / Math.max(1, ch);
      const isPortraitCam = aspect < 0.85;

      // Instant responsive touch tracking on phone (-22/s); calm silky pull-back on PC (-13.5/s)
      const damp = 1 - Math.exp((isPortraitCam ? -22.0 : -13.5) * dt);
      state.smoothProgress += (state.targetProgress - state.smoothProgress) * damp;
      const isScrollingNow =
        Math.abs(state.targetProgress - state.smoothProgress) >= 0.001 ||
        now - lastScrollActivityMs < 95;
      const settled = Math.abs(state.targetProgress - state.smoothProgress) < 0.0002;
      if (settled) {
        state.smoothProgress = state.targetProgress;
      }

      // Upload pending atlas batches cleanly outside active scroll ticks (0ms frame stall while swiping)
      if ((atlas0Dirty || atlas1Dirty) && (!isScrollingNow || !atlas0Allocated || !atlas1Allocated || completedAtlasSlots >= ATLAS_FRAMES)) {
        flushAtlasesToGpu();
      }

      if (state.inView || !settled || atlas0Dirty || atlas1Dirty) {
        rafId = requestAnimationFrame(tick);
      }

      const p = state.smoothProgress;

      // Seamless scroll sequence pull-back across the 72 packed atlas keyframes (zero skipped binds)
      const seqP = clamp01((p - 0.04) / 0.96);
      const targetSlot = Math.min(
        ATLAS_FRAMES - 1,
        Math.max(0, Math.round(seqP * (ATLAS_FRAMES - 1)))
      );

      let activeSlot = -1;
      if (slotReady[targetSlot]) {
        activeSlot = targetSlot;
      } else {
        for (let off = 1; off < ATLAS_FRAMES; off++) {
          if (targetSlot - off >= 0 && slotReady[targetSlot - off]) {
            activeSlot = targetSlot - off;
            break;
          }
          if (targetSlot + off < ATLAS_FRAMES && slotReady[targetSlot + off]) {
            activeSlot = targetSlot + off;
            break;
          }
        }
      }

      const useFullRes0 = activeSlot === 0 && frame0Uploaded;
      const hasFrame = useFullRes0 || activeSlot !== -1;
      const activeIdx = activeSlot !== -1 ? slotOrigIdx[activeSlot] : 0;

      const frameMix = hasFrame
        ? firstFrameReadyAt
          ? smoothstep(0, 1, (now - firstFrameReadyAt) / 260)
          : 1
        : 0;

      const hInv = (hasFrame ? hInvCache[activeIdx] : hInvCache[0]) || identityMat3;
      const hasLcd = !hasFrame || hInvCache[activeIdx] !== null;

      if (hasLcd && p < 0.82) {
        if (reel.setOrientation(isPortraitCam, isConstrainedMobile)) {
          reelTexAllocated = false;
          lastReelUploadMs = 0;
        }
        // Wait until 0.22..0.25 to hand off from pixel-exact 3D tracked DOM lockups (both desktop & portrait)
        const hudAlpha = clamp01((p - 0.16) / 0.18) * (1 - clamp01((p - 0.72) / 0.16));
        const canvasTitleAlpha = smoothstep(0.22, 0.25, p);
        const needFastTitleSync = canvasTitleAlpha > 0.01 && canvasTitleAlpha < 0.99;
        const reelInterval = isScrollingNow && isPortraitCam ? 42 : 28;
        if (!reelTexAllocated || needFastTitleSync || now - lastReelUploadMs >= reelInterval) {
          reel.setHudOpacity(hudAlpha);
          reel.setTitleOpacity(canvasTitleAlpha);
          reel.update(now);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, reelTex);
          if (!reelTexAllocated) {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, reel.canvas);
            reelTexAllocated = true;
          } else {
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, reel.canvas);
          }
          lastReelUploadMs = now;
        }
      }

      // Dynamically flip FX30 source dimensions (90-deg CCW vertical rig: dial/body on TOP, screen on BOTTOM)
      const iwVirt = isPortraitCam ? 1080 : 1920;
      const ihVirt = isPortraitCam ? 1920 : 1080;
      const anchorVirtX0 = isPortraitCam ? lcd0.cy : lcd0.cx;
      const anchorVirtY0 = isPortraitCam ? 1 - lcd0.cx : lcd0.cy;
      const lcdVirtW = isPortraitCam ? lcd0.h : lcd0.w;
      const lcdVirtH = isPortraitCam ? lcd0.w : lcd0.h;

      // Exact start zoom locked to f_0001's inner LCD rect (same whether pre-load fallback or decoded)
      const zoomStartScale = Math.max(
        cw / (lcdVirtW * iwVirt * 0.95),
        ch / (lcdVirtH * ihVirt * 0.94)
      );

      // Controlled end zoom: PC slightly larger so zoom-out feels calmer & smoother; portrait fills screen vertically
      const closeEase = easeInOutCubic(clamp01((p - 0.66) / 0.34));
      const endScale = isPortraitCam
        ? Math.min(cw / iwVirt, ch / ihVirt) * lerp(0.90, 0.82, closeEase)
        : Math.min(cw / iwVirt, ch / ihVirt) * lerp(0.67, 0.61, closeEase);
      const flipCenterShiftX = isPortraitCam ? 0 : closeEase * -0.04;
      const flipCenterShiftY = isPortraitCam ? closeEase * 0.035 : 0;
      const coverScale = Math.max(cw / iwVirt, ch / ihVirt);

      // Single C-infinity monotonic log-scale curve passing smoothly through coverScale at p=0.48
      const u = clamp01(p / 0.96);
      const logRatio = Math.log(coverScale / zoomStartScale) / Math.log(endScale / zoomStartScale);
      const k = Math.max(0.28, Math.min(0.62, Number.isFinite(logRatio) ? logRatio : 0.4));
      const fScale = u * u * (3 - 2 * u) + (k - 0.5) * 16 * u * u * (1 - u) * (1 - u);
      const curScale = expLerp(zoomStartScale, endScale, fScale);

      const anchorX = lerp(anchorVirtX0, 0.5, smoothstep(0, 0.5, p));
      const anchorY = lerp(anchorVirtY0, 0.5, smoothstep(0, 0.5, p));
      const dw = iwVirt * curScale;
      const dh = ihVirt * curScale;
      const offX = 0.5 - (anchorX * dw) / cw + flipCenterShiftX;
      const offY = 0.5 - (anchorY * dh) / ch + flipCenterShiftY;

      gl.uniform1i(uFrameTexLoc, 0);
      gl.uniform1i(uReelTexLoc, 1);
      gl.uniform1i(uAtlas0Loc, 2);
      gl.uniform1i(uAtlas1Loc, 3);
      gl.uniform2f(uImgOffsetLoc, offX, offY);
      gl.uniform2f(uImgSizeLoc, dw / cw, dh / ch);
      gl.uniformMatrix3fv(uHInvLoc, false, hInv);
      gl.uniform1f(uFrameMixLoc, frameMix);
      gl.uniform1f(uHasLcdLoc, hasLcd ? 1.0 : 0.0);
      gl.uniform1f(uPortraitLoc, isPortraitCam ? 1.0 : 0.0);
      gl.uniform1f(uAtlasSlotLoc, useFullRes0 ? -1.0 : activeSlot);
      gl.uniform2f(uTileTexelInvLoc, 1 / tileW, 1 / tileH);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Sync crisp native DOM lockup at rest + responsive portrait transition vs desktop/tablet 3D planar sticker
      const dpr = state.dpr || 1;
      const vwCss = cw / dpr;
      const vhCss = ch / dpr;
      const isShortLandscape = vhCss < 500;
      const lcdScreenW = (dw * lcdVirtW) / dpr;
      const lcdScreenH = (dh * lcdVirtH) / dpr;
      const lcdCenterX = (offX * cw + anchorVirtX0 * dw) / dpr;
      const lcdCenterY = (offY * ch + anchorVirtY0 * dh) / dpr;
      const isResting = p <= 0.003;

      if (heroStaticRef.current && heroStaticBtnRef.current) {
        if (isResting) {
          const layoutKey = `${Math.round(vwCss)}x${Math.round(vhCss)}:${isPortraitCam ? 1 : 0}`;
          if (staticLayoutKey !== layoutKey) {
            staticLayoutKey = layoutKey;
            const s = isPortraitCam
              ? lcdScreenW / 1500
              : isShortLandscape
                ? Math.min(lcdScreenH / 750, Math.max(0.52, vhCss / 560))
                : lcdScreenH / 750;
            const logoH = isPortraitCam ? Math.round(217.5 * s) : Math.round(108.75 * s);
            const rawTopPx = isPortraitCam
              ? lcdCenterY - lcdScreenH * 0.05 - 108.75 * s
              : lcdCenterY - 91.875 * s;
            const topPx = Math.round(
              isShortLandscape ? Math.min(rawTopPx, vhCss * 0.21) : rawTopPx
            );
            const leftOffset = Math.round(lcdCenterX - vwCss * 0.5);
            heroStaticBtnRef.current.style.marginTop = `${topPx}px`;
            heroStaticBtnRef.current.style.marginLeft = `${leftOffset * 2}px`;
            heroStaticBtnRef.current.style.transform = 'none';
            if (heroStaticImgRef.current) {
              heroStaticImgRef.current.style.height = `${logoH}px`;
            }
            if (heroStaticRuleRef.current) {
              heroStaticRuleRef.current.style.marginTop = `${Math.round((isPortraitCam ? 63.25 : 31.875) * s)}px`;
              heroStaticRuleRef.current.style.width = `${Math.round((isPortraitCam ? 200 : 100) * s)}px`;
            }
            if (heroStaticTagRef.current) {
              heroStaticTagRef.current.style.marginTop = `${Math.round((isPortraitCam ? 41 : 20) * s)}px`;
              heroStaticTagRef.current.style.fontSize = `${((isPortraitCam ? 22 : 11) * s).toFixed(2)}px`;
              heroStaticTagRef.current.style.columnGap = `${((isPortraitCam ? 24 : 12) * s).toFixed(2)}px`;
              heroStaticTagRef.current.style.rowGap = isPortraitCam ? `${(16 * s).toFixed(2)}px` : '6px';
            }
            if (heroStaticSerifRef.current) {
              heroStaticSerifRef.current.style.fontSize = `${((isPortraitCam ? 32 : 16) * s).toFixed(2)}px`;
            }
          }
          heroStaticRef.current.style.visibility = 'visible';
          heroStaticRef.current.style.opacity = '1';
        } else {
          heroStaticRef.current.style.visibility = 'hidden';
          heroStaticRef.current.style.opacity = '0';
        }
      }

      if (heroTrackedRef.current) {
        const trackAlpha =
          isResting || isPortraitCam ? 0 : 1 - smoothstep(0.22, 0.25, p);
        heroTrackedRef.current.style.opacity = String(trackAlpha);
        heroTrackedRef.current.style.visibility = trackAlpha > 0.02 ? 'visible' : 'hidden';

        if (trackAlpha > 0.01) {
          const activeCorners = hasFrame ? cornersCache[activeIdx] : null;
          if (activeCorners) {
            const dst = activeCorners.map(([nx, ny]) => ({
              x: (offX * cw + nx * dw) / dpr,
              y: (offY * ch + ny * dh) / dpr,
            }));
            heroTrackedRef.current.style.left = '0px';
            heroTrackedRef.current.style.top = '0px';
            heroTrackedRef.current.style.transformOrigin = '0 0';
            heroTrackedRef.current.style.transform = computeMatrix3d(2100, 1500, dst);
          } else {
            const lockupScale = lcdScreenH / 1500;
            heroTrackedRef.current.style.left = `${lcdCenterX}px`;
            heroTrackedRef.current.style.top = `${lcdCenterY}px`;
            heroTrackedRef.current.style.transformOrigin = '50% 50%';
            heroTrackedRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${lockupScale})`;
          }
        }
      }

      if (heroTrackedPortraitRef.current) {
        const pTrackAlpha =
          !isPortraitCam || isResting ? 0 : 1 - smoothstep(0.22, 0.25, p);
        heroTrackedPortraitRef.current.style.opacity = String(pTrackAlpha);
        heroTrackedPortraitRef.current.style.visibility =
          pTrackAlpha > 0.02 ? 'visible' : 'hidden';

        if (pTrackAlpha > 0.01) {
          const activeCorners =
            (hasFrame ? cornersCache[activeIdx] : cornersCache[0]) || FRAME0_CORNERS;
          // Map 90-deg CCW portrait corners in [TL, TR, BR, BL] winding order
          const rotCorners = [
            activeCorners[1],
            activeCorners[2],
            activeCorners[3],
            activeCorners[0],
          ];
          const dst = rotCorners.map(([ox, oy]) => ({
            x: (offX * cw + oy * dw) / dpr,
            y: (offY * ch + (1 - ox) * dh) / dpr,
          }));
          heroTrackedPortraitRef.current.style.left = '0px';
          heroTrackedPortraitRef.current.style.top = '0px';
          heroTrackedPortraitRef.current.style.transformOrigin = '0 0';
          heroTrackedPortraitRef.current.style.transform = computeMatrix3d(
            1400,
            1960,
            dst
          );
        }
      }

      if (ctaOverlayRef.current) {
        const ctaAlpha = clamp01(1 - p / 0.09);
        ctaOverlayRef.current.style.opacity = String(ctaAlpha);
        ctaOverlayRef.current.style.transform = `translate3d(0, ${-p * 110}px, 0)`;
        ctaOverlayRef.current.style.pointerEvents = ctaAlpha > 0.15 ? 'auto' : 'none';
      }

      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = String(clamp01(1 - p / 0.07));
      }

      if (telemetryRef.current) {
        const telAlpha = clamp01((p - 0.22) / 0.16);
        telemetryRef.current.style.opacity = String(telAlpha);
        telemetryRef.current.style.transform = `translate3d(0, ${(1 - telAlpha) * 14}px, 0)`;
      }
    };

    // Draw frame 0 synchronously before first paint to eliminate initial DOM/WebGL layout snap
    tick(performance.now());

    return () => {
      cancelled = true;
      cancelPoseGlide();
      clearTimeout(fineTimerId);
      cancelAnimationFrame(rafId);
      if (io) io.disconnect();
      gsapCtx.revert();
      if (ro) ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('scroll', onScrollWake);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('wheel', onWheelHero);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('orientationchange', handleResize);
      atlas0.c.width = 1;
      atlas0.c.height = 1;
      atlas1.c.width = 1;
      atlas1.c.height = 1;
      gl.deleteTexture(atlasTex0);
      gl.deleteTexture(atlasTex1);
      gl.deleteTexture(frameTex);
      gl.deleteTexture(reelTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  const scrollToSection = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return;
    if (window.__lenis) window.__lenis.scrollTo(el, { duration: 1.05 });
    else el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="opening"
      ref={sectionRef}
      className="relative h-[175svh] sm:h-[205vh] bg-[#010101]"
    >
      {/* Sticky Pure-Black Zero-Lag WebGL Projective Stage */}
      <div
        ref={stageRef}
        className="sticky top-0 h-viewport w-full overflow-hidden bg-[#010101]"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 block w-full h-full"
        />

        {/* Resting 1:1 Native DOM Hero Lockup (zero CSS transform / zero GPU blur at p=0) */}
        <div
          ref={heroStaticRef}
          className="pointer-events-none absolute inset-0 z-20 flex justify-center items-start"
        >
          <button
            ref={heroStaticBtnRef}
            type="button"
            onClick={() => scrollToSection('#portfolio')}
            aria-label="XXIB Visuals — Explore Portfolio"
            style={{ marginTop: '34vh' }}
            className="pointer-events-auto group flex flex-col items-center cursor-pointer focus:outline-none px-4"
          >
            <img
              ref={heroStaticImgRef}
              src={studioConfig.logoWhiteSrc}
              alt={studioConfig.productionName}
              draggable={false}
              style={{ height: '132px' }}
              className="w-auto object-contain select-none transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />

            <span
              ref={heroStaticRuleRef}
              style={{ marginTop: '38px', width: '120px' }}
              className="block h-px bg-gradient-to-r from-transparent via-[#C89B54]/85 to-transparent transition-all duration-500 group-hover:w-[168px] group-hover:via-[#C89B54]"
            />

            <div
              ref={heroStaticTagRef}
              style={{ marginTop: '24px', fontSize: '13px', columnGap: '14px' }}
              className="flex flex-wrap sm:flex-nowrap sm:whitespace-nowrap items-center justify-center gap-y-1.5 font-medium uppercase tracking-[0.26em] text-[#F4F1EA]/95 transition-colors duration-300 group-hover:text-white"
            >
              <span>Commercial Photography</span>
              <span className="hidden sm:inline text-[#C89B54] text-[0.85em]" aria-hidden="true">✦</span>
              <span className="basis-full sm:hidden h-0" aria-hidden="true" />
              <span
                ref={heroStaticSerifRef}
                style={{
                  fontSize: '19px',
                  fontFamily: "'Instrument Serif', Georgia, serif",
                }}
                className="normal-case italic tracking-[0.05em] text-[#F4F1EA]"
              >
                Cinema Direction
              </span>
              <span className="text-[#C89B54] text-[0.85em]" aria-hidden="true">✦</span>
              <span>Visual Storytelling</span>
            </div>
          </button>
        </div>

        {/* 2x Supersampled 3D-Tracked DOM Lockup (2100x1500 box, active only during scroll p: 0.003..0.13) */}
        <div
          ref={heroTrackedRef}
          style={{
            left: '0px',
            top: '0px',
            width: '2100px',
            height: '1500px',
            opacity: 0,
            visibility: 'hidden',
            transformOrigin: '0 0',
          }}
          className="pointer-events-none absolute z-20 will-change-transform"
        >
          <div
            style={{ top: '566.25px', width: '1360px', height: '384px' }}
            className="absolute left-1/2 -translate-x-1/2"
          >
            <img
              src={studioConfig.logoWhiteSrc}
              alt=""
              draggable={false}
              style={{ top: '0px', height: '217.5px' }}
              className="absolute left-1/2 -translate-x-1/2 w-auto object-contain select-none"
            />

            <span
              style={{ top: '281.25px' }}
              className="absolute left-1/2 -translate-x-1/2 h-[2px] w-[200px] bg-gradient-to-r from-transparent via-[#C89B54]/85 to-transparent"
            />

            <div
              style={{ top: '341.25px', fontSize: '22px', columnGap: '24px' }}
              className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap flex items-center justify-center font-medium uppercase tracking-[0.26em] text-[#F4F1EA]/95"
            >
              <span className="-mr-[0.26em]">Commercial Photography</span>
              <span className="text-[#C89B54] text-[18px]" aria-hidden="true">✦</span>
              <span
                className="normal-case italic text-[32px] tracking-[0.05em] -mr-[0.05em] text-[#F4F1EA]"
                style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
              >
                Cinema Direction
              </span>
              <span className="text-[#C89B54] text-[18px]" aria-hidden="true">✦</span>
              <span className="-mr-[0.26em]">Visual Storytelling</span>
            </div>
          </div>
        </div>

        {/* 2x Supersampled 3D-Tracked DOM Lockup — Portrait Mobile (1400x1960 box locked to rotated LCD corners) */}
        <div
          ref={heroTrackedPortraitRef}
          style={{
            left: '0px',
            top: '0px',
            width: '1400px',
            height: '1960px',
            opacity: 0,
            visibility: 'hidden',
            transformOrigin: '0 0',
          }}
          className="pointer-events-none absolute z-20 will-change-transform"
        >
          <img
            src={studioConfig.logoWhiteSrc}
            alt=""
            draggable={false}
            style={{ top: '780.5px', height: '203px' }}
            className="absolute left-1/2 -translate-x-1/2 w-auto object-contain select-none"
          />

          <span
            style={{ top: '1042.5px', width: '186.67px' }}
            className="absolute left-1/2 -translate-x-1/2 h-[2px] bg-gradient-to-r from-transparent via-[#C89B54]/85 to-transparent"
          />

          <div
            style={{ top: '1091px', fontSize: '20.53px' }}
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-medium uppercase tracking-[0.26em] text-[#F4F1EA]/90 -mr-[0.26em]"
          >
            Commercial Photography
          </div>

          <div
            style={{ top: '1132.1px', fontSize: '20.53px', columnGap: '22.4px' }}
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap flex items-center justify-center font-medium uppercase tracking-[0.26em] text-[#F4F1EA]/90"
          >
            <span
              className="normal-case italic text-[29.87px] tracking-[0.05em] -mr-[0.05em] text-[#F4F1EA]"
              style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
            >
              Cinema Direction
            </span>
            <span className="text-[#C89B54] text-[16.8px]" aria-hidden="true">✦</span>
            <span className="-mr-[0.26em]">Visual Storytelling</span>
          </div>
        </div>

        {/* Hero CTA Buttons (clean breathing room below spaced tagline) */}
        <div
          ref={ctaOverlayRef}
          className="pointer-events-auto absolute inset-x-0 top-[70%] sm:top-[73%] [@media(max-height:500px)]:top-[67%] z-20 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 px-4 sm:px-6 will-change-transform"
        >
          <button
            type="button"
            onClick={() => scrollToSection('#portfolio')}
            className="inline-flex items-center gap-2 sm:gap-2.5 px-5 sm:px-6 py-2.5 sm:py-3 [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:px-4 rounded-full bg-[#F4F1EA] text-[#121318] text-xs sm:text-sm font-semibold hover:bg-white hover:scale-[1.03] active:scale-[0.98] transition-all shadow-[0_14px_35px_rgba(0,0,0,0.65)] cursor-pointer"
          >
            <Play size={14} className="fill-current" />
            <span>{studioConfig.primaryCta}</span>
          </button>

          <button
            type="button"
            onClick={() => (onNavigate ? onNavigate('/enquire') : scrollToSection('#contact'))}
            className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:px-4 rounded-full bg-[#E04F2D] text-white text-xs sm:text-sm font-semibold hover:bg-[#ef5f3c] hover:scale-[1.03] active:scale-[0.98] transition-all shadow-[0_14px_35px_rgba(224,79,45,0.42)] cursor-pointer"
          >
            <span>{studioConfig.secondaryCta}</span>
          </button>
        </div>

        {/* Scroll Prompt */}
        <div
          ref={scrollHintRef}
          style={{ bottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 sm:gap-2 text-[#F4F1EA]/85 px-4 text-center [@media(max-height:500px)]:hidden"
        >
          <span className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.24em] sm:tracking-[0.28em] whitespace-nowrap">
            Scroll to pull back & flip FX30
          </span>
          <ArrowDown size={15} className="animate-bounce" />
        </div>

        {/* Bottom Sony FX30 Telemetry */}
        <div
          ref={telemetryRef}
          style={{ opacity: 0, bottom: 'max(1.125rem, env(safe-area-inset-bottom))' }}
          className="pointer-events-none absolute inset-x-0 z-20 px-4 sm:px-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3"
        >
          <div className="flex flex-col gap-0.5 sm:gap-1">
            <span className="text-xs sm:text-sm font-semibold tracking-wide text-[#F4F1EA]">
              {studioConfig.clientName}
            </span>
            <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.2em] sm:tracking-[0.22em] text-[#C89B54]">
              <Camera size={13} className="text-[#E04F2D]" />
              <span>{studioConfig.cameraTelemetry.body}</span>
            </div>
            <p className="text-[11px] sm:text-xs text-[#F4F1EA]/75 font-mono">
              {studioConfig.cameraTelemetry.lens} · {studioConfig.cameraTelemetry.codec}
            </p>
          </div>

          <div className="pointer-events-auto flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => scrollToSection('#portfolio')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E04F2D] text-white text-xs font-semibold hover:bg-[#ef5f3c] transition-colors cursor-pointer"
            >
              <span>Curated Work</span>
              <ArrowDown size={13} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
