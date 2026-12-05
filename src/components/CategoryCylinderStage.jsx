import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { studioConfig } from '../config/studioConfig';
import { buildPanoramaAtlases } from '../engine/concavePanoramaAtlas';

const SLOT_COUNT = 6; // 6 wide 60° rectangles (1 per discipline) around 360° concave cylinder
const STEP_RAD = (Math.PI * 2) / SLOT_COUNT;
const CYL_RADIUS = 1.0;
const CYL_Z_CENTER = -0.86; // Deeper inside-cylinder perspective: stronger edge flare & visible curve

function getStageProjection(aspect, vhCss = 900) {
  const portraitBlend = Math.max(0, Math.min(1, (1.15 - aspect) / 0.68));
  const shortBlend = vhCss > 0 && vhCss < 520 ? Math.max(0, Math.min(1, (520 - vhCss) / 140)) : 0;
  const tanFovDesktop = Math.max(0.425, Math.min(0.54, 0.72 / Math.max(0.6, aspect)));
  const tanFovPortrait = Math.max(0.54, Math.min(0.82, 0.335 / Math.max(0.38, aspect)));
  const tanFov = tanFovDesktop + (tanFovPortrait - tanFovDesktop) * portraitBlend;
  // Preserve natural 1.43:1 wide box proportion on phones (zero vertical stretching) while compacting short landscape
  const halfBandH = (0.365 - 0.008 * portraitBlend) * (1 - 0.28 * shortBlend);
  const nyShift = (0.075 - 0.015 * portraitBlend) - 0.08 * shortBlend;
  return { tanFov, halfBandH, nyShift };
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 vUv;

uniform sampler2D uHeroAtlas;
uniform sampler2D uReelAtlas;
uniform vec2 uResolution;
uniform float uAngle;
uniform float uReelScroll;
uniform float uHoverSlot;
uniform float uTanFov;
uniform float uHalfBandH;
uniform float uNyShift;

const float PI = 3.14159265359;
const float TWO_PI = 6.28318530718;
const float SLOT_COUNT = 6.0;
const float STEP_RAD = TWO_PI / SLOT_COUNT;
const float CYL_R = 1.0;
const float CYL_ZC = -0.86;

void main() {
  float aspect = uResolution.x / max(1.0, uResolution.y);
  // Isotropic screen coordinates centered cleanly above the bottom title lockup
  float nx = (vUv.x * 2.0 - 1.0) * aspect;
  float ny = (1.0 - vUv.y * 2.0) - uNyShift;

  vec3 rayDir = normalize(vec3(nx * uTanFov, ny * uTanFov, -1.0));

  // Ray-cylinder intersection: x^2 + (z - CYL_ZC)^2 = CYL_R^2
  float a = rayDir.x * rayDir.x + rayDir.z * rayDir.z;
  float b = -2.0 * CYL_ZC * rayDir.z;
  float c = CYL_ZC * CYL_ZC - CYL_R * CYL_R;
  float disc = max(0.0, b * b - 4.0 * a * c);
  float t = (-b + sqrt(disc)) / (2.0 * a);

  vec3 hit = t * rayDir;

  // True continuous curved top & bottom boundary with tight subpixel AA for crisp razor-sharp edges
  float aaY = 0.55 / (uResolution.y * 0.5) * t * uTanFov;
  float bandMask = 1.0 - smoothstep(uHalfBandH - aaY, uHalfBandH + aaY, abs(hit.y));
  if (bandMask <= 0.002) {
    discard;
  }

  // Angle along inner wall (-PI..PI)
  float theta = atan(hit.x, -(hit.z - CYL_ZC));
  float wrapped = mod(theta - uAngle + PI * 4.0, TWO_PI);
  float slotF = wrapped / STEP_RAD;
  float slotIdx = floor(slotF);
  float localU = fract(slotF); // 0..1 across wide 60° panel
  float localV = clamp((uHalfBandH - hit.y) / (2.0 * uHalfBandH), 0.0, 1.0); // 0 top .. 1 bottom

  // Crisp sharp-edged vertical gutters between wide rectangles
  float gutterHalf = 0.011;
  float aaU = 1.3 / (uResolution.x * 0.5) * 0.22;
  float edgeLeft = smoothstep(gutterHalf - aaU, gutterHalf + aaU, localU);
  float edgeRight = smoothstep(gutterHalf - aaU, gutterHalf + aaU, 1.0 - localU);
  float cardAlpha = bandMask * edgeLeft * edgeRight;
  if (cardAlpha <= 0.002) {
    discard;
  }

  // Panel-local UV inside sharp wide rectangle
  float cardU = (localU - gutterHalf) / (1.0 - 2.0 * gutterHalf);
  float catIdx = mod(slotIdx, 6.0);

  vec3 col;
  if (cardU < 0.64) {
    // Left 64%: 1000x850 Hero still in 2x3 heroAtlas (1:1 aspect match)
    float uHero = clamp(cardU / 0.64, 0.004, 0.996);
    float vHero = clamp(localV, 0.004, 0.996);
    float colIdx = mod(catIdx, 2.0);
    float rowIdx = floor(catIdx / 2.0);
    vec2 atlasUv = vec2((colIdx + uHero) / 2.0, (rowIdx + vHero) / 3.0);
    col = texture2D(uHeroAtlas, atlasUv).rgb;
  } else {
    // Right 36%: Seamless slow GPU-scrolled vertical slideshow (1.9 tiles visible, 1:1 aspect match)
    float uReel = clamp((cardU - 0.64) / 0.36, 0.015, 0.985);
    float atlasU = (catIdx + uReel) / 6.0;
    float atlasV = fract(localV * 0.38 + uReelScroll);
    col = texture2D(uReelAtlas, vec2(atlasU, atlasV)).rgb;
  }

  // Subtle hover lift on hovered panel
  if (uHoverSlot >= 0.0 && abs(slotIdx - uHoverSlot) < 0.25) {
    col = mix(col, col * 1.07 + vec3(0.018), 0.7);
  }

  // Crisp subtle hairline dark border framing the sharp rectangle
  float borderMask = 0.0;
  float bDistU = min(cardU, 1.0 - cardU);
  float bDistV = min(localV, 1.0 - localV);
  if (bDistU < 0.0014 || bDistV < 0.0022) {
    borderMask = 0.28;
  }
  col = mix(col, vec3(0.08, 0.09, 0.11), borderMask);

  gl_FragColor = vec4(col * cardAlpha, cardAlpha);
}
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}

/**
 * Inverse screen-point to cylinder hit-test (matches FRAG_SRC ray-casting identically)
 */
function hitTestCylinder(clientX, clientY, rect, currentAngle) {
  const aspect = rect.width / Math.max(1, rect.height);
  const { tanFov, halfBandH, nyShift } = getStageProjection(aspect, rect.height);
  const u = (clientX - rect.left) / rect.width;
  const v = (clientY - rect.top) / rect.height;
  const nx = (u * 2.0 - 1.0) * aspect;
  const ny = 1.0 - v * 2.0 - nyShift;

  const dx = nx * tanFov;
  const dy = ny * tanFov;
  const dz = -1.0;
  const len = Math.hypot(dx, dy, dz);
  const rdx = dx / len;
  const rdy = dy / len;
  const rdz = dz / len;

  const a = rdx * rdx + rdz * rdz;
  const b = -2.0 * CYL_Z_CENTER * rdz;
  const c = CYL_Z_CENTER * CYL_Z_CENTER - CYL_RADIUS * CYL_RADIUS;
  const disc = Math.max(0, b * b - 4 * a * c);
  const t = (-b + Math.sqrt(disc)) / (2 * a);

  const hitX = t * rdx;
  const hitY = t * rdy;
  const hitZ = t * rdz;

  if (Math.abs(hitY) > halfBandH) return null;

  const theta = Math.atan2(hitX, -(hitZ - CYL_Z_CENTER));
  const twoPi = Math.PI * 2;
  const wrapped = ((theta - currentAngle) % twoPi + twoPi) % twoPi;
  const slotF = wrapped / STEP_RAD;
  const slotIdx = Math.floor(slotF);
  const localU = slotF - slotIdx;
  if (localU < 0.011 || localU > 0.989) return null;

  return {
    slotIdx,
    themeIdx: slotIdx % studioConfig.categoryThemes.length,
  };
}

export default function CategoryCylinderStage({ onNavigate }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const pillBarRef = useRef(null);

  const themes = studioConfig.categoryThemes;
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIdxRef = useRef(0);

  const animRef = useRef({
    angle: 0,
    target: 0,
    snapBaseSlot: 0,
    snapTimer: null,
    isDragging: false,
    startX: 0,
    startAngle: 0,
    movedPx: 0,
    hoverSlot: -1,
    rafId: 0,
  });

  const activeTheme = themes[activeIndex];

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const gl =
      canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance',
      }) ||
      canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance',
      });
    if (!gl) return;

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

    const uHeroAtlasLoc = gl.getUniformLocation(prog, 'uHeroAtlas');
    const uReelAtlasLoc = gl.getUniformLocation(prog, 'uReelAtlas');
    const uResolutionLoc = gl.getUniformLocation(prog, 'uResolution');
    const uAngleLoc = gl.getUniformLocation(prog, 'uAngle');
    const uReelScrollLoc = gl.getUniformLocation(prog, 'uReelScroll');
    const uHoverSlotLoc = gl.getUniformLocation(prog, 'uHoverSlot');
    const uTanFovLoc = gl.getUniformLocation(prog, 'uTanFov');
    const uHalfBandHLoc = gl.getUniformLocation(prog, 'uHalfBandH');
    const uNyShiftLoc = gl.getUniformLocation(prog, 'uNyShift');

    const makeTex = (wrapT) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    };

    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' &&
      gl instanceof WebGL2RenderingContext;
    const heroTex = makeTex(gl.CLAMP_TO_EDGE);
    const reelTex = makeTex(isWebGL2 ? gl.REPEAT : gl.CLAMP_TO_EDGE);

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let cancelled = false;
    let cw = 1280;
    let ch = 720;
    let cssH = 720;
    let heroAllocated = false;
    let reelAllocated = false;
    let inView = true;

    const st = animRef.current;
    // Start centered on slot 0 (center of slot 0 is at angle STEP_RAD * 0.5)
    const BASE_OFFSET = -STEP_RAD * 0.5;
    st.angle = 0;
    st.target = 0;

    const startTime = performance.now();
    let lastTime = startTime;
    let isPointerInside = false;

    const syncActiveTheme = (angleRad) => {
      const idxFloat = ((-angleRad / STEP_RAD) % themes.length + themes.length) % themes.length;
      const idx = Math.round(idxFloat) % themes.length;
      if (idx !== activeIdxRef.current) {
        activeIdxRef.current = idx;
        setActiveIndex(idx);
      }
    };

    const scheduleSnap = (delay = 240, directional = false) => {
      clearTimeout(st.snapTimer);
      st.snapTimer = setTimeout(() => {
        if (directional) {
          // Commit to next/prev box on any deliberate slow scroll (>=6% of a step)
          const deltaFromBase = st.target - st.snapBaseSlot * STEP_RAD;
          const threshold = STEP_RAD * 0.06;
          if (Math.abs(deltaFromBase) >= threshold && Math.abs(deltaFromBase) < STEP_RAD * 0.5) {
            const nextSlot = st.snapBaseSlot + (deltaFromBase > 0 ? 1 : -1);
            st.target = nextSlot * STEP_RAD;
            st.snapBaseSlot = nextSlot;
            return;
          }
        }
        const snappedSlot = Math.round(st.target / STEP_RAD);
        st.target = snappedSlot * STEP_RAD;
        st.snapBaseSlot = snappedSlot;
      }, delay);
    };

    const tick = (now) => {
      st.rafId = 0;
      if (cancelled) return;
      if (inView) {
        st.rafId = requestAnimationFrame(tick);
      }
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      const damp = st.isDragging ? 1 - Math.exp(-32 * dt) : 1 - Math.exp(-16 * dt);
      st.angle += (st.target - st.angle) * damp;
      if (!st.isDragging && Math.abs(st.target - st.angle) < 0.0002) {
        st.angle = st.target;
      }

      syncActiveTheme(st.angle);

      const elapsedSec = (now - startTime) * 0.001;
      // Composed, slightly livelier upward reel scroll (115s for full 5-photo cycle)
      const reelScroll = (elapsedSec / 115.0) % 1.0;

      const twoPi = Math.PI * 2;
      const wrappedAngle = (((st.angle + BASE_OFFSET) % twoPi) + twoPi) % twoPi;
      const { tanFov, halfBandH, nyShift } = getStageProjection(cw / Math.max(1, ch), cssH);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform1i(uHeroAtlasLoc, 0);
      gl.uniform1i(uReelAtlasLoc, 1);
      gl.uniform2f(uResolutionLoc, cw, ch);
      gl.uniform1f(uAngleLoc, wrappedAngle);
      gl.uniform1f(uReelScrollLoc, reelScroll);
      gl.uniform1f(uHoverSlotLoc, st.hoverSlot);
      gl.uniform1f(uTanFovLoc, tanFov);
      gl.uniform1f(uHalfBandHLoc, halfBandH);
      gl.uniform1f(uNyShiftLoc, nyShift);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const ensureStageLoop = () => {
      if (!cancelled && !st.rafId && inView) {
        lastTime = performance.now();
        st.rafId = requestAnimationFrame(tick);
      }
    };
    st.wake = ensureStageLoop;

    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const rawDpr = window.devicePixelRatio || 1;
      const dpr = w >= 1600 ? Math.min(rawDpr, 1.5) : Math.min(rawDpr, 2);
      cssH = h;
      cw = Math.max(1, Math.round(w * dpr));
      ch = Math.max(1, Math.round(h * dpr));
      canvas.width = cw;
      canvas.height = ch;
      gl.viewport(0, 0, cw, ch);
      ensureStageLoop();
    };
    resize();

    const uploadAtlases = (
      heroCanvas,
      reelCanvas,
      { heroDirty = true, reelDirty = true } = {}
    ) => {
      if (cancelled) return;
      if (heroDirty) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, heroTex);
        if (!heroAllocated) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, heroCanvas);
          heroAllocated = true;
        } else {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, heroCanvas);
        }
      }

      if (reelDirty) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, reelTex);
        if (!reelAllocated) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, reelCanvas);
          reelAllocated = true;
        } else {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, reelCanvas);
        }
      }
      ensureStageLoop();
    };

    buildPanoramaAtlases(uploadAtlases);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inView = !!entry?.isIntersecting;
              if (inView) ensureStageLoop();
            },
            { rootMargin: '240px 0px' }
          )
        : null;
    if (io) {
      io.observe(stage);
    }

    ensureStageLoop();

    const onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target !== canvas && e.target !== stage) return;
      clearTimeout(st.snapTimer);
      st.isDragging = true;
      st.startX = e.clientX;
      st.startAngle = st.target;
      st.snapBaseSlot = Math.round(st.target / STEP_RAD);
      st.movedPx = 0;
    };

    const onPointerMove = (e) => {
      if (st.isDragging) {
        const dx = e.clientX - st.startX;
        st.movedPx = Math.max(st.movedPx, Math.abs(dx));
        const vwCss = canvas.clientWidth || window.innerWidth;
        const dragSensitivity = Math.max(0.0036, 2.2 / Math.max(340, vwCss));
        // Dragging left advances right-to-left around the inner wall
        st.target = st.startAngle + dx * dragSensitivity;
        return;
      }

      if (e.target === canvas) {
        const rect = canvas.getBoundingClientRect();
        const hit = hitTestCylinder(e.clientX, e.clientY, rect, st.angle + BASE_OFFSET);
        st.hoverSlot = hit ? hit.slotIdx : -1;
        canvas.style.cursor = hit ? 'pointer' : 'grab';
      } else {
        st.hoverSlot = -1;
      }
    };

    const onPointerUp = (e) => {
      if (!st.isDragging) return;
      st.isDragging = false;
      if (st.movedPx <= 6 && e.type === 'pointerup' && e.target === canvas) {
        const rect = canvas.getBoundingClientRect();
        const hit = hitTestCylinder(e.clientX, e.clientY, rect, st.angle + BASE_OFFSET);
        if (hit && onNavigate) {
          onNavigate(`/campaign/${themes[hit.themeIdx].id}`);
          return;
        }
      }
      scheduleSnap(45, true);
    };

    const onBlurCancel = () => {
      if (st.isDragging) {
        st.isDragging = false;
        scheduleSnap(35);
      }
    };

    const onWheel = (e) => {
      const isHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (isHorizontal || e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        const delta = isHorizontal ? e.deltaX : e.deltaY;
        if (Math.abs(st.target - st.snapBaseSlot * STEP_RAD) < 0.02) {
          st.snapBaseSlot = Math.round(st.target / STEP_RAD);
        }
        st.target -= delta * 0.0038;
        ensureStageLoop();
        scheduleSnap(340, true);
        return;
      }

      const rect = stage.getBoundingClientRect();
      const atStageBottom =
        rect.top <= 24 ||
        window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 24;

      if (e.deltaY > 0 && atStageBottom) {
        e.preventDefault();
        e.stopPropagation();
        if (rect.top > 1) {
          const docBottom = document.documentElement.scrollHeight - window.innerHeight;
          if (window.__lenis) window.__lenis.scrollTo(docBottom, { immediate: true });
          else window.scrollTo({ top: docBottom, behavior: 'auto' });
        }
        if (Math.abs(st.target - st.snapBaseSlot * STEP_RAD) < 0.02) {
          st.snapBaseSlot = Math.round(st.target / STEP_RAD);
        }
        st.target -= e.deltaY * 0.0038;
        ensureStageLoop();
        scheduleSnap(340, true);
      }
    };

    const onKeyDown = (e) => {
      if (!isPointerInside) return;
      if (e.key === 'ArrowRight') {
        const nextSlot = Math.round(st.target / STEP_RAD) - 1;
        st.target = nextSlot * STEP_RAD;
        st.snapBaseSlot = nextSlot;
      } else if (e.key === 'ArrowLeft') {
        const nextSlot = Math.round(st.target / STEP_RAD) + 1;
        st.target = nextSlot * STEP_RAD;
        st.snapBaseSlot = nextSlot;
      }
    };

    const onEnter = () => {
      isPointerInside = true;
    };
    const onLeave = () => {
      isPointerInside = false;
      st.hoverSlot = -1;
      if (st.isDragging) {
        st.isDragging = false;
        scheduleSnap(35);
      }
    };

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(stage);
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    window.addEventListener('blur', onBlurCancel);
    stage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('pointerenter', onEnter);
    stage.addEventListener('pointerleave', onLeave);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      cancelAnimationFrame(st.rafId);
      st.rafId = 0;
      clearTimeout(st.snapTimer);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      window.removeEventListener('blur', onBlurCancel);
      stage.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('pointerenter', onEnter);
      stage.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('keydown', onKeyDown);
      gl.deleteTexture(heroTex);
      gl.deleteTexture(reelTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [onNavigate, themes]);

  useEffect(() => {
    const bar = pillBarRef.current;
    if (!bar) return;
    const btn = bar.children[activeIndex];
    if (!btn) return;
    const targetLeft = btn.offsetLeft - bar.clientWidth * 0.5 + btn.clientWidth * 0.5;
    bar.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, [activeIndex]);

  const stepArc = (dir) => {
    const st = animRef.current;
    clearTimeout(st.snapTimer);
    const nextSlot = Math.round(st.target / STEP_RAD) - dir;
    st.target = nextSlot * STEP_RAD;
    st.snapBaseSlot = nextSlot;
  };

  const rotateToTheme = (targetThemeIdx) => {
    const st = animRef.current;
    clearTimeout(st.snapTimer);
    const currentSlot = Math.round(-st.target / STEP_RAD);
    const currentThemeIdx = ((currentSlot % themes.length) + themes.length) % themes.length;
    let diff = targetThemeIdx - currentThemeIdx;
    if (diff > themes.length / 2) diff -= themes.length;
    if (diff < -themes.length / 2) diff += themes.length;
    const nextSlot = -(currentSlot + diff);
    st.target = nextSlot * STEP_RAD;
    st.snapBaseSlot = nextSlot;
  };

  return (
    <section
      id="portfolio"
      ref={stageRef}
      className="relative h-viewport min-h-[540px] [@media(max-height:520px)]:min-h-[340px] md:min-h-[640px] overflow-hidden transition-colors duration-700 ease-out select-none cursor-grab active:cursor-grabbing"
      style={{
        backgroundColor: activeTheme.bg,
        color: activeTheme.text,
        touchAction: 'pan-y',
      }}
    >
      {/* Glossy, Shiny White Studio Gradient + Soft Radial Highlights (Zero Expensive GPU Blur Passes) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(92% 75% at 50% 34%, #FFFFFF 0%, rgba(255,255,255,0.78) 46%, rgba(255,255,255,0.08) 88%)',
          }}
        />
        <div
          className="absolute -top-24 -left-20 w-[68vw] h-[68vh] opacity-75 pointer-events-none"
          style={{
            background: `radial-gradient(closest-side, ${activeTheme.glow} 0%, transparent 72%)`,
          }}
        />
        <div
          className="absolute -bottom-24 -right-16 w-[66vw] h-[66vh] opacity-80 pointer-events-none"
          style={{
            background: `radial-gradient(closest-side, ${activeTheme.sheen || activeTheme.glow} 0%, transparent 72%)`,
          }}
        />
      </div>

      {/* Full-Bleed Edge-to-Edge 1-Pass WebGL Concave Panorama (zero flat cropped borders) */}
      <canvas
        ref={canvasRef}
        aria-label={`Interactive panoramic showcase — ${activeTheme.fullLabel}`}
        style={{ touchAction: 'pan-y' }}
        className="absolute inset-0 z-[5] block w-full h-full"
      />

      {/* Left / Right Step Buttons (floating cleanly over full-bleed stage) */}
      <button
        type="button"
        aria-label="Previous discipline"
        onClick={(e) => {
          e.stopPropagation();
          stepArc(-1);
        }}
        className="pointer-events-auto hidden sm:flex absolute left-4 md:left-7 top-[46%] -translate-y-1/2 z-20 w-10 h-10 rounded-full border border-white/25 bg-[#121318]/82 backdrop-blur-md text-[#F4F1EA] shadow-[0_8px_24px_rgba(0,0,0,0.22)] hover:bg-[#121318] hover:border-white/55 items-center justify-center transition-all cursor-pointer"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        aria-label="Next discipline"
        onClick={(e) => {
          e.stopPropagation();
          stepArc(1);
        }}
        className="pointer-events-auto hidden sm:flex absolute right-4 md:right-7 top-[46%] -translate-y-1/2 z-20 w-10 h-10 rounded-full border border-white/25 bg-[#121318]/82 backdrop-blur-md text-[#F4F1EA] shadow-[0_8px_24px_rgba(0,0,0,0.22)] hover:bg-[#121318] hover:border-white/55 items-center justify-center transition-all cursor-pointer"
      >
        <ChevronRight size={18} />
      </button>

      {/* Non-blocking Top & Bottom UI Overlay */}
      <div
        className="pointer-events-none relative z-10 h-full flex flex-col justify-between pt-[64px] sm:pt-[74px] [@media(max-height:520px)]:pt-[62px] px-3 sm:px-8"
        style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
      >
        {/* Top Minimalist Header Row */}
        <div className="pointer-events-auto max-w-[1440px] w-full mx-auto flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-2 sm:gap-3 px-1 sm:px-2 shrink-0 [@media(max-height:520px)]:justify-center">
          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.22em] sm:tracking-[0.24em] opacity-70 shrink-0 [@media(max-height:520px)]:hidden">
            <span
              className="w-1.5 h-1.5 rounded-full transition-colors duration-500"
              style={{ backgroundColor: activeTheme.accent }}
            />
            <span>Curated Disciplines</span>
          </div>

          <div
            ref={pillBarRef}
            className="w-full sm:w-auto flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 [@media(max-height:520px)]:flex-nowrap [@media(max-height:520px)]:w-auto [@media(max-height:520px)]:mx-auto [@media(max-height:520px)]:justify-center"
          >
            {themes.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  rotateToTheme(idx);
                }}
                className={`shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.15em] transition-all cursor-pointer border ${
                  idx === activeIndex
                    ? 'border-current bg-white/90 font-semibold opacity-100 shadow-xs'
                    : 'border-current/18 bg-white/40 opacity-65 hover:opacity-100 hover:border-current/45'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Fixed-Height Centered Active Discipline Lockup with Buzymedia Masked Pop-Up Animation */}
        <div className="pointer-events-auto max-w-2xl w-full mx-auto text-center flex flex-col items-center justify-end shrink-0 min-h-[126px] sm:min-h-[148px] [@media(max-height:520px)]:min-h-0">
          <div key={activeTheme.id} className="w-full flex flex-col items-center">
            <div className="overflow-hidden">
              <span
                className="block text-[9px] sm:text-[10px] font-mono font-semibold uppercase tracking-[0.24em] sm:tracking-[0.26em] animate-mask-pop"
                style={{ color: activeTheme.accent }}
              >
                {activeTheme.subtitle}
              </span>
            </div>

            <div className="overflow-hidden mt-1 sm:mt-1.5 max-w-full">
              <h2
                className="text-[clamp(1.1rem,5vw,2.15rem)] font-extrabold uppercase tracking-tight leading-none whitespace-nowrap animate-mask-pop"
                style={{
                  fontFamily: "'Syne', sans-serif",
                  animationDelay: '45ms',
                }}
              >
                {activeTheme.fullLabel}
              </h2>
            </div>

            <div className="overflow-hidden mt-1.5 sm:mt-2 [@media(max-height:520px)]:hidden">
              <p
                className="text-[11px] sm:text-xs opacity-75 max-w-lg mx-auto leading-relaxed line-clamp-2 min-h-[2.4em] animate-mask-pop px-2"
                style={{ animationDelay: '90ms' }}
              >
                {activeTheme.blurb}
              </p>
            </div>
          </div>

          <div className="mt-2.5 sm:mt-3 [@media(max-height:520px)]:mt-1.5 flex flex-col items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Previous discipline"
                onClick={(e) => {
                  e.stopPropagation();
                  stepArc(-1);
                }}
                className="sm:hidden w-8 h-8 rounded-full border border-current/20 bg-white/60 backdrop-blur-sm flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onNavigate) onNavigate(`/campaign/${activeTheme.id}`);
                }}
                style={{ backgroundColor: activeTheme.text, color: '#FFFFFF' }}
                className="group inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2 rounded-full hover:opacity-90 text-[10px] sm:text-[11px] font-mono font-semibold uppercase tracking-[0.18em] transition-all cursor-pointer shadow-sm"
              >
                <span>View Campaign</span>
                <ArrowUpRight
                  size={13}
                  className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </button>

              <button
                type="button"
                aria-label="Next discipline"
                onClick={(e) => {
                  e.stopPropagation();
                  stepArc(1);
                }}
                className="sm:hidden w-8 h-8 rounded-full border border-current/20 bg-white/60 backdrop-blur-sm flex items-center justify-center cursor-pointer"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            <span className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.2em] sm:tracking-[0.22em] opacity-50 [@media(max-height:520px)]:hidden">
              <span className="sm:hidden">Swipe · Tap Arrows · Open Frame</span>
              <span className="hidden sm:inline">Drag · Scroll · Click Frame</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
