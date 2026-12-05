import * as THREE from 'three';

function createMicroGrainBump(minVal = 105, spread = 45, repeat = 10) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = minVal + Math.floor(Math.random() * spread);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

function createKnurlTexture(ridges = 150) {
  const w = 1024;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  for (let x = 0; x < w; x++) {
    const val = Math.floor(128 + 122 * Math.sin((x / w) * Math.PI * 2 * ridges));
    ctx.fillStyle = `rgb(${val},${val},${val})`;
    ctx.fillRect(x, 0, 1, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createLensBarrelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#181a20';
  ctx.fillRect(0, 0, 2048, 512);

  // Subtle machined radial brushing
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 512; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(2048, y);
    ctx.stroke();
  }

  // White focal designation + distance scale
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 46px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('FE 35mm 1.4 GM', 180, 168);

  ctx.fillStyle = 'rgba(241,245,249,0.78)';
  ctx.font = '600 32px ui-monospace, monospace';
  ctx.fillText('0.25m   0.4   0.7   1.2   3   10   ∞', 860, 168);

  // Aperture scale
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 34px ui-monospace, monospace';
  ctx.fillText('A    16   11   8   5.6   4   2.8   2   1.4', 180, 320);

  // Crisp aperture tick marks
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 64; i++) {
    const x = 180 + i * 26;
    const tall = i % 4 === 0 ? 38 : 18;
    ctx.beginPath();
    ctx.moveTo(x, 365);
    ctx.lineTo(x, 365 + tall);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function createGBadgeTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d94826';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 164px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('G', 128, 134);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createLabelTexture(text, bg = 'transparent', fg = '#e8ecf2', w = 256, h = 96, fontPx = 42, border = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (bg !== 'transparent') {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(4, 4, w - 8, h - 8, Math.min(w, h) * 0.35);
    ctx.fill();
  }
  if (border) {
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(6, 6, w - 12, h - 12, Math.min(w, h) * 0.35);
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.font = `700 ${fontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createRoundButtonTexture(text, variant = 'dark') {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#181a20';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = variant === 'rec' ? '#e04f2d' : 'rgba(255,255,255,0.22)';
  ctx.lineWidth = variant === 'rec' ? 14 : 7;
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.stroke();

  if (variant === 'rec') {
    ctx.fillStyle = '#e04f2d';
    ctx.beginPath();
    ctx.arc(128, 128, 54, 0, Math.PI * 2);
    ctx.fill();
  } else if (text === 'PLAY') {
    ctx.strokeStyle = '#eef2f6';
    ctx.lineWidth = 10;
    ctx.strokeRect(72, 82, 112, 92);
    ctx.fillStyle = '#eef2f6';
    ctx.beginPath();
    ctx.moveTo(112, 104);
    ctx.lineTo(156, 128);
    ctx.lineTo(112, 152);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#f8fafc';
    const px = text.length <= 2 ? 96 : text.length <= 3 ? 76 : 56;
    ctx.font = `800 ${px}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 132);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createControlWheelPlateTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#14161b';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DISP', 256, 54);
  ctx.fillText('ISO', 446, 256);
  ctx.fillText('WB', 256, 456);
  ctx.fillText('DRV', 68, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * Builds a studio-sculpted flat-top Sony FX30 Cinema Line camera matching all 5 reference views:
 * - Two-tone titanium-gunmetal magnesium alloy chassis + pebble leatherette grip
 * - Corrected authentic Sony FX30 button spellings (MODE, MENU, REC, AF-ON, AEL, FOCUS MAG, Fn, DISP, ISO, WB, DRIVE, PLAY, C4)
 * - 64-segment FE 35mm f/1.4 GM prime lens with orange G badge & multi-coated optics
 * - Zero-penetration left-hinged vari-angle flip screen with SONY front bezel branding
 *   and compact understated circular BR sticker in the bottom-right corner of the rear panel.
 */
export function buildCameraModel(screenTexture, stickerSrc = '/assets/br-sticker-logo.png') {
  const group = new THREE.Group();
  const disposables = [];

  const magGrain = createMicroGrainBump(110, 40, 12);
  const leatherBump = createMicroGrainBump(75, 110, 14);
  const knurlBump = createKnurlTexture(152);
  const lensBarrelTex = createLensBarrelTexture();
  const gBadgeTex = createGBadgeTexture();
  const controlWheelTex = createControlWheelPlateTexture();
  const fx30TopTex = createLabelTexture('FX30', 'transparent', '#f1f5f9', 256, 96, 60);
  const sonyTex = createLabelTexture('SONY', 'transparent', '#cbd5e1', 256, 72, 40);
  const cinemaLineTex = createLabelTexture('CINEMA LINE', 'transparent', '#cbd5e1', 384, 72, 34);
  const focusMagTex = createLabelTexture('FOCUS MAG', 'transparent', '#cbd5e1', 256, 64, 28);
  const c4LabelTex = createLabelTexture('C4', 'transparent', '#e2e8f0', 128, 64, 34);
  const afOnTex = createLabelTexture('AF-ON', 'transparent', '#e2e8f0', 160, 64, 30);
  const aelTex = createLabelTexture('AEL', 'transparent', '#e2e8f0', 128, 64, 32);

  disposables.push(
    magGrain,
    leatherBump,
    knurlBump,
    lensBarrelTex,
    gBadgeTex,
    controlWheelTex,
    fx30TopTex,
    sonyTex,
    cinemaLineTex,
    focusMagTex,
    c4LabelTex,
    afOnTex,
    aelTex
  );

  // Calibrated two-tone FX30 studio materials
  const gunmetalMagMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f48,
    roughness: 0.36,
    metalness: 0.72,
    bumpMap: magGrain,
    bumpScale: 0.008,
    envMapIntensity: 1.35,
  });

  const darkChassisMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c22,
    roughness: 0.42,
    metalness: 0.55,
    bumpMap: magGrain,
    bumpScale: 0.006,
    envMapIntensity: 1.15,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x131519,
    roughness: 0.72,
    metalness: 0.1,
    bumpMap: leatherBump,
    bumpScale: 0.022,
    envMapIntensity: 0.95,
  });

  const knurledMat = new THREE.MeshStandardMaterial({
    color: 0x1d2027,
    roughness: 0.34,
    metalness: 0.76,
    bumpMap: knurlBump,
    bumpScale: 0.028,
    envMapIntensity: 1.3,
  });

  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xd8dde6,
    roughness: 0.2,
    metalness: 0.95,
    envMapIntensity: 1.5,
  });

  const goldContactMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.24,
    metalness: 0.92,
  });

  const cineAccentMat = new THREE.MeshStandardMaterial({
    color: 0xe04f2d,
    roughness: 0.28,
    metalness: 0.42,
  });

  const satinBlackMat = new THREE.MeshStandardMaterial({
    color: 0x0d0e12,
    roughness: 0.28,
    metalness: 0.4,
    envMapIntensity: 1.1,
  });

  // 1. Main Sony FX30 Chassis (flat-top Cinema Line silhouette matching 5-view proportions)
  const bodyW = 2.86;
  const bodyH = 1.64;
  const bodyD = 0.84;

  // Inner dark rear/core housing
  const coreShape = roundedRectShape(bodyW, bodyH, 0.13);
  const coreGeo = new THREE.ExtrudeGeometry(coreShape, {
    depth: bodyD,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 1,
    bevelSize: 0.042,
    bevelThickness: 0.042,
  });
  coreGeo.center();
  group.add(new THREE.Mesh(coreGeo, darkChassisMat));

  // Signature FX30 gunmetal magnesium upper cap + left/front armor frame
  const topCapShape = roundedRectShape(bodyW * 0.985, 0.28, 0.09);
  const topCapGeo = new THREE.ExtrudeGeometry(topCapShape, {
    depth: bodyD * 0.96,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.025,
    bevelThickness: 0.025,
  });
  topCapGeo.center();
  const topCap = new THREE.Mesh(topCapGeo, gunmetalMagMat);
  topCap.position.set(0, 0.72, -0.01);
  group.add(topCap);

  // Gunmetal front magnesium faceplate
  const frontFaceShape = roundedRectShape(bodyW * 0.97, bodyH * 0.95, 0.12);
  const frontFaceGeo = new THREE.ExtrudeGeometry(frontFaceShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.024,
    bevelThickness: 0.024,
  });
  frontFaceGeo.center();
  const frontFace = new THREE.Mesh(frontFaceGeo, gunmetalMagMat);
  frontFace.position.set(0, 0, -0.31);
  group.add(frontFace);

  // Recessed left-side I/O port panel (HDMI, USB-C, MIC, HP doors)
  const portBay = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 1.04, 0.56),
    satinBlackMat
  );
  portBay.position.set(-1.445, -0.06, -0.02);
  group.add(portBay);

  // Port door seam reliefs
  [0.24, -0.22].forEach((py) => {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.42, 0.48),
      darkChassisMat
    );
    door.position.set(-1.46, py - 0.06, -0.02);
    group.add(door);
  });

  // Stainless triangular strap lugs
  [-1.49, 1.49].forEach((xPos) => {
    const eyelet = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.014, 12, 28),
      brushedSteelMat
    );
    eyelet.position.set(xPos, 0.52, -0.02);
    eyelet.rotation.y = Math.PI / 2;
    group.add(eyelet);
  });

  // 2. Sculpted Ergonomic Right-Hand Grip (+X side, contoured profile from Top & Right views)
  const gripProfile = new THREE.Shape();
  gripProfile.moveTo(0.86, 0.38);
  gripProfile.lineTo(1.36, 0.38);
  gripProfile.quadraticCurveTo(1.56, 0.22, 1.54, -0.28);
  gripProfile.quadraticCurveTo(1.52, -0.78, 1.24, -0.84);
  gripProfile.quadraticCurveTo(0.94, -0.82, 0.86, -0.44);
  gripProfile.closePath();

  const gripGeo = new THREE.ExtrudeGeometry(gripProfile, {
    depth: 1.44,
    bevelEnabled: true,
    bevelSegments: 5,
    bevelSize: 0.055,
    bevelThickness: 0.055,
  });
  gripGeo.center();
  // Rotate so profile is in XZ plane and extruded along Y
  gripGeo.rotateX(Math.PI / 2);
  const gripMesh = new THREE.Mesh(gripGeo, leatherMat);
  gripMesh.position.set(1.19, -0.08, -0.34);
  group.add(gripMesh);

  // Contoured gunmetal shutter shoulder sloping over the grip
  const shoulderMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.18, 0.62),
    gunmetalMagMat
  );
  shoulderMesh.position.set(1.18, 0.73, -0.34);
  shoulderMesh.rotation.x = 0.24;
  group.add(shoulderMesh);

  // Front command dial tucked neatly under shutter shoulder
  const frontCmdDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.075, 40),
    knurledMat
  );
  frontCmdDial.rotation.x = Math.PI / 2 + 0.16;
  frontCmdDial.position.set(1.22, 0.52, -0.86);
  group.add(frontCmdDial);

  // Shutter button + W/T zoom rocker collar
  const shutterCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.145, 0.05, 36),
    brushedSteelMat
  );
  shutterCollar.position.set(1.2, 0.83, -0.48);
  shutterCollar.rotation.x = 0.24;
  group.add(shutterCollar);

  const shutterBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.092, 0.06, 36),
    satinBlackMat
  );
  shutterBtn.position.set(1.2, 0.86, -0.49);
  shutterBtn.rotation.x = 0.24;
  group.add(shutterBtn);

  // 3. Flat-Top FX30 Hardware (Hot Shoe, 1/4"-20 Mounts, REC Button, C1/C2, Markings)
  const hotShoeGroup = new THREE.Group();
  hotShoeGroup.position.set(-0.22, 0.885, -0.02);

  const hotShoeBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.025, 0.44),
    satinBlackMat
  );
  hotShoeGroup.add(hotShoeBase);

  [-0.18, 0.18].forEach((rx) => {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.036, 0.42),
      brushedSteelMat
    );
    rail.position.set(rx, 0.018, 0);
    hotShoeGroup.add(rail);
  });

  for (let p = -1; p <= 1; p++) {
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.014, 12),
      goldContactMat
    );
    pin.position.set(p * 0.07, 0.018, 0.08);
    hotShoeGroup.add(pin);
  }
  group.add(hotShoeGroup);

  // Three stainless 1/4"-20 cinema cage mounting threads
  [
    [-0.98, 0.885, 0.06],
    [-0.98, 0.885, -0.22],
    [0.44, 0.885, -0.1],
  ].forEach(([tx, ty, tz]) => {
    const boss = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.018, 28),
      brushedSteelMat
    );
    boss.position.set(tx, ty, tz);
    group.add(boss);
    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.022, 24),
      satinBlackMat
    );
    hole.position.set(tx, ty + 0.002, tz);
    group.add(hole);
  });

  // Top-right red-ring REC button + 1 / 2 custom buttons + rear shoulder dial
  const topRecRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.115, 0.04, 36),
    cineAccentMat
  );
  topRecRing.position.set(0.88, 0.885, -0.14);
  group.add(topRecRing);

  const topRecBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.05, 36),
    satinBlackMat
  );
  topRecBtn.position.set(0.88, 0.892, -0.14);
  group.add(topRecBtn);

  // Top C1 / C2 small tactile buttons
  [
    [0.84, 0.885, 0.12, '1'],
    [1.14, 0.885, 0.04, '2'],
  ].forEach(([bx, by, bz, label]) => {
    const tex = createRoundButtonTexture(label);
    disposables.push(tex);
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.062, 0.04, 28),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.4 })
    );
    b.position.set(bx, by, bz);
    group.add(b);
  });

  // Top-right ISO / Rear thumb dial
  const rearShoulderDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.175, 0.095, 48),
    knurledMat
  );
  rearShoulderDial.position.set(0.92, 0.87, 0.28);
  group.add(rearShoulderDial);

  // Crisp top silkscreen markings (FX30 & SONY)
  const fx30Plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.15),
    new THREE.MeshBasicMaterial({ map: fx30TopTex, transparent: true })
  );
  fx30Plate.rotation.x = -Math.PI / 2;
  fx30Plate.position.set(-0.98, 0.895, 0.22);
  group.add(fx30Plate);

  const cinemaLinePlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.11),
    new THREE.MeshBasicMaterial({ map: cinemaLineTex, transparent: true })
  );
  cinemaLinePlate.rotation.x = -Math.PI / 2;
  cinemaLinePlate.position.set(-0.22, 0.895, 0.28);
  group.add(cinemaLinePlate);

  // 4. High-Precision 64-Segment Sony FE 35mm f/1.4 GM Lens (-Z)
  const lensGroup = new THREE.Group();
  lensGroup.position.set(-0.22, -0.05, -0.44);

  // Brushed steel E-mount flange
  const mountRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.72, 0.12, 64),
    brushedSteelMat
  );
  mountRing.rotation.x = Math.PI / 2;
  mountRing.position.z = -0.06;
  lensGroup.add(mountRing);

  // Gunmetal rear barrel collar
  const baseBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.73, 0.71, 0.44, 64),
    darkChassisMat
  );
  baseBarrel.rotation.x = Math.PI / 2;
  baseBarrel.position.z = -0.34;
  lensGroup.add(baseBarrel);

  // Tactile AF/MF & Iris Lock switch block on left flank (-X)
  const switchPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.34, 0.28),
    satinBlackMat
  );
  switchPlate.position.set(-0.73, 0.04, -0.38);
  lensGroup.add(switchPlate);

  const switchToggle = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.09, 0.065),
    brushedSteelMat
  );
  switchToggle.position.set(-0.768, 0.08, -0.38);
  lensGroup.add(switchToggle);

  // Iconic orange Sony G Master badge on exposed upper-left lens barrel (clearly visible in 3/4 view)
  const gAngle = Math.PI * 0.72;
  const gRadius = 0.778;
  const gBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.026, 0.18),
    new THREE.MeshStandardMaterial({ map: gBadgeTex, roughness: 0.25, metalness: 0.15 })
  );
  gBadge.position.set(Math.cos(gAngle) * gRadius, Math.sin(gAngle) * gRadius, -1.18);
  gBadge.rotation.z = gAngle - Math.PI / 2;
  lensGroup.add(gBadge);

  const focusHoldBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.078, 0.045, 28),
    satinBlackMat
  );
  focusHoldBtn.rotation.z = Math.PI / 2;
  focusHoldBtn.position.set(-0.738, 0.02, -0.62);
  lensGroup.add(focusHoldBtn);

  // Signature subtle red/coral GM trim line
  const gmTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.736, 0.736, 0.024, 64),
    cineAccentMat
  );
  gmTrim.rotation.x = Math.PI / 2;
  gmTrim.position.z = -0.58;
  lensGroup.add(gmTrim);

  // Lens markings barrel (FE 35mm 1.4 GM + distance + aperture scales)
  const markingsBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.752, 0.74, 0.44, 64),
    new THREE.MeshStandardMaterial({
      map: lensBarrelTex,
      roughness: 0.34,
      metalness: 0.58,
      envMapIntensity: 1.25,
    })
  );
  markingsBarrel.rotation.x = Math.PI / 2;
  markingsBarrel.rotation.y = Math.PI * 0.76;
  markingsBarrel.position.z = -0.82;
  lensGroup.add(markingsBarrel);

  // Fine-knurled Aperture Ring
  const apertureRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.768, 0.76, 0.24, 64),
    knurledMat
  );
  apertureRing.rotation.x = Math.PI / 2;
  apertureRing.position.z = -1.17;
  lensGroup.add(apertureRing);

  // Wide finely-ribbed Manual Focus Ring
  const focusRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.788, 0.778, 0.56, 64),
    knurledMat
  );
  focusRing.rotation.x = Math.PI / 2;
  focusRing.position.z = -1.58;
  lensGroup.add(focusRing);

  // Brushed silver trim ring + flared matte hood rim
  const silverRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.79, 0.79, 0.025, 64),
    brushedSteelMat
  );
  silverRing.rotation.x = Math.PI / 2;
  silverRing.position.z = -1.87;
  lensGroup.add(silverRing);

  const frontHood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.792, 0.42, 64, 1, true),
    darkChassisMat
  );
  frontHood.rotation.x = Math.PI / 2;
  frontHood.position.z = -2.09;
  lensGroup.add(frontHood);

  const frontLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.822, 0.026, 18, 64),
    gunmetalMagMat
  );
  frontLip.position.z = -2.29;
  lensGroup.add(frontLip);

  // Multi-coated front optical glass element
  const lensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.73, 56, 32, 0, Math.PI * 2, 0, Math.PI * 0.32),
    new THREE.MeshPhysicalMaterial({
      color: 0x051822,
      roughness: 0.03,
      metalness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      iridescence: 1.0,
      iridescenceIOR: 1.48,
      envMapIntensity: 1.7,
    })
  );
  lensGlass.rotation.x = -Math.PI / 2;
  lensGlass.position.z = -1.78;
  lensGroup.add(lensGlass);

  group.add(lensGroup);

  // 5. Rear Recessed LCD Bay (+Z face) — stepped cleanly behind closed flip panel
  const lcdW = 1.62;
  const lcdH = 0.91;
  const bayCenter = new THREE.Vector3(-0.42, -0.14, 0.435);

  const bayRecess = new THREE.Mesh(
    new THREE.BoxGeometry(lcdW + 0.18, lcdH + 0.16, 0.018),
    satinBlackMat
  );
  bayRecess.position.copy(bayCenter);
  group.add(bayRecess);

  const bayInnerPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(lcdW + 0.08, lcdH + 0.06),
    leatherMat
  );
  bayInnerPlate.position.set(bayCenter.x, bayCenter.y, 0.445);
  group.add(bayInnerPlate);

  // 6. Articulating Vari-Angle Flip-Out LCD Screen + Bottom-Right BR Sticker
  // Pivot sits cleanly at left edge of body (`z = 0.484`); when closed (`rotation.y = 0`),
  // screenMesh sits at z = 0.466 (> 0.445 bayInnerPlate) -> ZERO penetration!
  const lcdOpenPivot = new THREE.Group();
  lcdOpenPivot.position.set(-1.39, bayCenter.y, 0.484);
  group.add(lcdOpenPivot);

  const hingeKnuckle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.42, 24),
    gunmetalMagMat
  );
  lcdOpenPivot.add(hingeKnuckle);

  const hingeArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.34, 0.03),
    darkChassisMat
  );
  hingeArm.position.set(0.08, 0, 0);
  lcdOpenPivot.add(hingeArm);

  const lcdPanelGroup = new THREE.Group();
  lcdPanelGroup.position.set(lcdW / 2 + 0.16, 0, 0);
  lcdOpenPivot.add(lcdPanelGroup);

  // Slim machined flip-screen bezel
  const bezelShape = roundedRectShape(lcdW + 0.14, lcdH + 0.13, 0.038);
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.008,
    bevelThickness: 0.006,
  });
  bezelGeo.center();
  const bezelMesh = new THREE.Mesh(bezelGeo, satinBlackMat);
  lcdPanelGroup.add(bezelMesh);

  // Active 16:9 Live LCD Display Plane (local -Z, faces +Z when open at -Math.PI)
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTexture,
    toneMapped: false,
  });
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(lcdW, lcdH),
    screenMat
  );
  screenMesh.rotation.y = Math.PI;
  screenMesh.position.set(0, 0.01, -0.0205);
  lcdPanelGroup.add(screenMesh);

  // Subtle coated glass sheen over LCD
  const lcdGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.04,
    roughness: 0.05,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    depthWrite: false,
    envMapIntensity: 1.25,
  });
  const lcdGlassMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(lcdW, lcdH),
    lcdGlassMat
  );
  lcdGlassMesh.rotation.y = Math.PI;
  lcdGlassMesh.position.set(0, 0.01, -0.0225);
  lcdPanelGroup.add(lcdGlassMesh);

  // SONY branding along bottom bezel of open flip screen
  const screenSonyBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.075),
    new THREE.MeshBasicMaterial({ map: sonyTex, transparent: true })
  );
  screenSonyBadge.rotation.y = Math.PI;
  screenSonyBadge.position.set(0, -lcdH / 2 - 0.022, -0.021);
  lcdPanelGroup.add(screenSonyBadge);

  // Matte-black rear shell of flip panel (local +Z, faces +Z when closed at 0)
  const backShellPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(lcdW + 0.04, lcdH + 0.04),
    darkChassisMat
  );
  backShellPlate.position.set(0, 0, 0.020);
  lcdPanelGroup.add(backShellPlate);

  // Compact, understated circular BR sticker in the BOTTOM-RIGHT corner of the closed screen back
  const stickerTex = new THREE.TextureLoader().load(stickerSrc);
  stickerTex.colorSpace = THREE.SRGBColorSpace;
  stickerTex.anisotropy = 8;
  disposables.push(stickerTex);

  const backStickerMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 64),
    new THREE.MeshStandardMaterial({
      map: stickerTex,
      roughness: 0.28,
      metalness: 0.08,
      envMapIntensity: 1.05,
    })
  );
  backStickerMesh.position.set(lcdW * 0.36, -lcdH * 0.28, 0.022);
  lcdPanelGroup.add(backStickerMesh);

  // 7. Corrected Authentic Sony FX30 Rear Controls
  // Top pill buttons above LCD bay: MODE (left) & MENU (center-right)
  const addPillButton = (x, y, z, w, h, label) => {
    const tex = createLabelTexture(label, '#1a1c22', '#f1f5f9', 256, 96, 46, true);
    disposables.push(tex);
    const pill = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.036),
      [
        satinBlackMat,
        satinBlackMat,
        satinBlackMat,
        satinBlackMat,
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.38 }),
        satinBlackMat,
      ]
    );
    pill.position.set(x, y, z);
    group.add(pill);
  };

  addPillButton(-0.92, 0.56, 0.455, 0.26, 0.1, 'MODE');
  addPillButton(0.08, 0.56, 0.455, 0.26, 0.1, 'MENU');
  addPillButton(0.95, -0.02, 0.455, 0.2, 0.09, 'Fn');

  // Top-right rear shoulder REC button + AF-ON + AEL
  const addRoundRearBtn = (x, y, r, label, variant = 'dark') => {
    const tex = createRoundButtonTexture(label, variant);
    disposables.push(tex);
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r * 1.04, 0.042, 32),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.42 })
    );
    btn.rotation.x = Math.PI / 2;
    btn.position.set(x, y, 0.455);
    group.add(btn);
  };

  addRoundRearBtn(0.56, 0.56, 0.068, 'REC', 'rec');
  addRoundRearBtn(0.95, 0.56, 0.066, 'AF-ON');
  addRoundRearBtn(1.24, 0.56, 0.064, 'AEL');

  // Multi-selector joystick + FOCUS MAG silkscreen above it
  const focusMagPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.07),
    new THREE.MeshBasicMaterial({ map: focusMagTex, transparent: true })
  );
  focusMagPlate.position.set(0.95, 0.38, 0.466);
  group.add(focusMagPlate);

  const joystickBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.098, 0.04, 32),
    satinBlackMat
  );
  joystickBase.rotation.x = Math.PI / 2;
  joystickBase.position.set(0.95, 0.22, 0.455);
  group.add(joystickBase);

  const joystickCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.064, 0.06, 28),
    knurledMat
  );
  joystickCap.rotation.x = Math.PI / 2;
  joystickCap.position.set(0.95, 0.22, 0.475);
  group.add(joystickCap);

  // Rotary Control Wheel (DISP / ISO / WB / DRV) with clear outer text ring
  const wheelPlate = new THREE.Mesh(
    new THREE.CircleGeometry(0.275, 48),
    new THREE.MeshStandardMaterial({ map: controlWheelTex, roughness: 0.42, metalness: 0.25 })
  );
  wheelPlate.position.set(0.95, -0.34, 0.464);
  group.add(wheelPlate);

  const rearWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, 0.036, 48),
    knurledMat
  );
  rearWheel.rotation.x = Math.PI / 2;
  rearWheel.position.set(0.95, -0.34, 0.466);
  group.add(rearWheel);

  const rearWheelCenter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.066, 0.066, 0.052, 32),
    satinBlackMat
  );
  rearWheelCenter.rotation.x = Math.PI / 2;
  rearWheelCenter.position.set(0.95, -0.34, 0.472);
  group.add(rearWheelCenter);

  // Bottom PLAY & C4 buttons
  addRoundRearBtn(0.76, -0.68, 0.062, 'PLAY');
  addRoundRearBtn(1.12, -0.68, 0.064, 'C4');

  // Green tally LED
  const tallyLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.015, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  tallyLed.position.set(0.62, -0.68, 0.468);
  group.add(tallyLed);

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return {
    group,
    lcdOpenPivot,
    lcdPanelGroup,
    screenMesh,
    backStickerMesh,
    lcdSize: { width: lcdW, height: lcdH },
    lcdGlassMat,
    dispose,
  };
}
