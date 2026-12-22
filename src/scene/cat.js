import * as THREE from 'three';
import { createSeededRandom } from '../utils/math.js';

// =========================================================================
// BÉ MÈO TUXEDO LÔNG MƯỢT STYLIZED ĐI DẠO 1/3 VÒNG TRÒN PHÍA TRƯỚC-TRÁI CÂY THÔNG
// - Thân đen than đậm (#242730, không dùng #000000) + yếm/bụng/mõm/4 tất/chóp đuôi trắng kem (#f4ead8)
// - Mắt vàng hổ phách đồng tử dọc + vòng cổ đỏ đô #722F37 + chuông vàng nhỏ
// - Cung đi 120° ngoài mép thảm tròn (walkRadius = 3.00, 72° -> 192°), dừng ngước nhìn đèn & quay chữ U
// =========================================================================
const FUR_PRIMARY = '#242730';
const FUR_ACCENT = '#f4ead8';
const INNER_EAR_ROSE = '#b78688';
const NOSE_PINK = '#d89094';
const EYE_AMBER = '#eba838';
const PUPIL_DARK = '#161214';
const COLLAR_WINE = '#722F37';
const BELL_GOLD = '#d9ab43';
const WHISKER_COLOR = '#dcd2c2';

const WALK_RADIUS = 3.00;
const START_ANGLE = THREE.MathUtils.degToRad(72);  // (+0.93, 0, +2.85) trước-phải nhẹ
const END_ANGLE = THREE.MathUtils.degToRad(192);   // (-2.93, 0, -0.62) trái hướng về lò sưởi/ổ cún

const DUR_WALK_FWD = 8.6;
const DUR_PAUSE_END = 2.0;
const DUR_TURN_END = 0.78;
const DUR_WALK_BACK = 8.6;
const DUR_PAUSE_START = 1.9;
const DUR_TURN_START = 0.78;

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Smooth ease envelope for first/last 10% of walk segment (returns normalized distance 0..1)
function walkProgressEase(u) {
  const a = 0.10;
  const v = 1 / (1 - a);
  if (u < a) return 0.5 * v * (u * u) / a;
  if (u > 1 - a) {
    const r = 1 - u;
    return 1 - 0.5 * v * (r * r) / a;
  }
  return v * (u - 0.5 * a);
}

// CanvasTexture lông ngắn mượt (512x512, seamless) cho lông đen than & trắng kem
function createShortFurTextures(baseHex, streakLight, streakDark, seed = 2143) {
  const size = 512;
  const cC = document.createElement('canvas'); cC.width = cC.height = size;
  const bC = document.createElement('canvas'); bC.width = bC.height = size;
  const rC = document.createElement('canvas'); rC.width = rC.height = size;
  const cCtx = cC.getContext('2d');
  const bCtx = bC.getContext('2d');
  const rCtx = rC.getContext('2d');

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4'; // ~0.83
  rCtx.fillRect(0, 0, size, size);

  const rng = createSeededRandom(seed);
  for (let i = 0; i < 2200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 10 + rng() * 14;
    const ang = (rng() - 0.5) * 0.25 + Math.PI * 0.5;
    const bright = rng() > 0.45;
    cCtx.strokeStyle = bright ? streakLight : streakDark;
    cCtx.lineWidth = 1.4 + rng() * 1.1;
    cCtx.lineCap = 'round';
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    cCtx.stroke();

    bCtx.strokeStyle = bright ? 'rgba(208,208,208,0.42)' : 'rgba(84,84,84,0.40)';
    bCtx.lineWidth = 1.6;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bCtx.stroke();

    rCtx.strokeStyle = bright ? 'rgba(196,196,196,0.34)' : 'rgba(226,226,226,0.34)';
    rCtx.lineWidth = 1.8;
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    rCtx.stroke();
  }

  const wrap = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  };
  return { map: wrap(cC, true), bumpMap: wrap(bC), roughnessMap: wrap(rC) };
}

export function createWalkingCat() {
  const group = new THREE.Group();
  group.name = 'catGroup';

  const darkFurTex = createShortFurTextures(FUR_PRIMARY, 'rgba(72,76,94,0.34)', 'rgba(20,22,28,0.36)', 2143);
  const lightFurTex = createShortFurTextures(FUR_ACCENT, 'rgba(255,250,240,0.40)', 'rgba(218,204,182,0.34)', 3257);
  const usePhysicalSheen = 'sheen' in new THREE.MeshPhysicalMaterial();

  const makeFurMat = (opts) => {
    if (usePhysicalSheen && opts.sheen !== undefined) {
      return new THREE.MeshPhysicalMaterial({ ...opts, clearcoat: 0.0 });
    }
    const clean = { ...opts };
    delete clean.sheen;
    delete clean.sheenRoughness;
    delete clean.sheenColor;
    return new THREE.MeshStandardMaterial(clean);
  };

  // Vật liệu Tuxedo & phụ kiện (mọi emissive & specular an toàn dưới ngưỡng Bloom 0.88)
  const darkFurMat = makeFurMat({
    color: '#ffffff',
    map: darkFurTex.map,
    bumpMap: darkFurTex.bumpMap,
    bumpScale: 0.006,
    roughnessMap: darkFurTex.roughnessMap,
    roughness: 0.80,
    metalness: 0.0,
    sheen: 0.42,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color('#4a4e5c'),
    emissive: '#2c2722',
    emissiveIntensity: 0.24
  });
  const whiteFurMat = makeFurMat({
    color: '#ffffff',
    map: lightFurTex.map,
    bumpMap: lightFurTex.bumpMap,
    bumpScale: 0.005,
    roughnessMap: lightFurTex.roughnessMap,
    roughness: 0.84,
    metalness: 0.0,
    sheen: 0.45,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color('#fff4de'),
    emissive: '#544026',
    emissiveIntensity: 0.20
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: INNER_EAR_ROSE,
    roughness: 0.88,
    metalness: 0.0,
    emissive: '#4d2e30',
    emissiveIntensity: 0.14
  });
  const eyeAmberMat = new THREE.MeshStandardMaterial({
    color: EYE_AMBER,
    roughness: 0.28,
    metalness: 0.02,
    emissive: '#6e4a12',
    emissiveIntensity: 0.20
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: PUPIL_DARK,
    roughness: 0.35,
    metalness: 0.0
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#fffaf0' });
  const noseMat = new THREE.MeshStandardMaterial({
    color: NOSE_PINK,
    roughness: 0.62,
    metalness: 0.0,
    emissive: '#4a2628',
    emissiveIntensity: 0.10
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: COLLAR_WINE,
    roughness: 0.75,
    metalness: 0.0,
    emissive: '#4d1c22',
    emissiveIntensity: 0.16
  });
  const bellMat = new THREE.MeshStandardMaterial({
    color: BELL_GOLD,
    roughness: 0.28,
    metalness: 0.85,
    emissive: '#5c4212',
    emissiveIntensity: 0.10
  });
  const whiskerMat = new THREE.MeshStandardMaterial({
    color: WHISKER_COLOR,
    roughness: 0.70,
    metalness: 0.0,
    emissive: '#4a3d2a',
    emissiveIntensity: 0.12
  });
  const mouthMat = new THREE.MeshStandardMaterial({
    color: '#2b2224',
    roughness: 0.78,
    metalness: 0.0
  });

  // =========================================================================
  // 1) THÂN MÈO (bodyPivot tại y = 0.136, mặt trước local +Z)
  // =========================================================================
  const BODY_BASE_Y = 0.136;
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, BODY_BASE_Y, 0);
  group.add(bodyPivot);

  // Thân chính liền khối bo mượt 100% (không ghép rumpCap/chestCap gây đường nối ngang)
  const torsoGeo = new THREE.SphereGeometry(1, 32, 24);
  const tPosAttr = torsoGeo.attributes.position;
  for (let i = 0; i < tPosAttr.count; i++) {
    const ox = tPosAttr.getX(i);
    const oy = tPosAttr.getY(i);
    const oz = tPosAttr.getZ(i); // -1 (mông) .. +1 (ngực)
    const waist = 1.0 - 0.08 * Math.exp(-Math.pow((oz - 0.04) / 0.42, 2));
    const chestBoost = 1.0 + 0.08 * Math.exp(-Math.pow((oz - 0.58) / 0.36, 2));
    const backArch = 0.010 * Math.cos(oz * Math.PI * 0.5) + 0.008 * oz;
    tPosAttr.setXYZ(
      i,
      ox * 0.064 * waist * chestBoost,
      oy * 0.059 * waist + backArch,
      oz * 0.132 - 0.004
    );
  }
  tPosAttr.needsUpdate = true;
  torsoGeo.computeVertexNormals();
  bodyPivot.add(new THREE.Mesh(torsoGeo, darkFurMat));

  // Yếm ngực trắng kem ấm (Tuxedo bib) & dải bụng trắng kem
  const chestBib = new THREE.Mesh(new THREE.SphereGeometry(0.044, 18, 14), whiteFurMat);
  chestBib.scale.set(0.92, 1.05, 0.68);
  chestBib.position.set(0, 0.008, 0.118);
  chestBib.rotation.x = 0.20;
  bodyPivot.add(chestBib);

  const bellyStrip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), whiteFurMat);
  bellyStrip.scale.set(0.76, 0.50, 2.02);
  bellyStrip.position.set(0, -0.032, 0.002);
  bodyPivot.add(bellyStrip);

  // =========================================================================
  // 2) VÒNG CỔ ĐỎ ĐÔ #722F37 & CHUÔNG VÀNG NHỎ RUNG LẮC (bellPivot)
  // =========================================================================
  const collarGroup = new THREE.Group();
  collarGroup.position.set(0, 0.034, 0.106);
  collarGroup.rotation.x = 0.62;
  bodyPivot.add(collarGroup);

  const collarBand = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0095, 10, 26), collarMat);
  collarBand.scale.set(1.0, 1.06, 0.85);
  collarBand.rotation.x = Math.PI / 2;
  collarGroup.add(collarBand);

  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, -0.002, 0.056);
  bellPivot.rotation.x = -0.62; // Thẳng đứng theo trọng lực
  collarGroup.add(bellPivot);

  const bellRing = new THREE.Mesh(new THREE.TorusGeometry(0.0055, 0.0014, 6, 12), bellMat);
  bellRing.position.set(0, -0.004, 0);
  bellPivot.add(bellRing);

  const bellBall = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 14, 12), bellMat);
  bellBall.position.set(0, -0.016, 0);
  bellPivot.add(bellBall);

  const bellSlit = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.0022, 0.006), mouthMat);
  bellSlit.position.set(0, -0.022, 0.0095);
  bellPivot.add(bellSlit);

  // =========================================================================
  // 3) ĐẦU MÈO (headPivot đúng khớp cổ, tai tam giác bo mềm, mắt vàng, ria)
  // =========================================================================
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.052, 0.114);
  bodyPivot.add(headPivot);

  // Khối đầu tròn bầu má
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.060, 24, 20), darkFurMat);
  skull.scale.set(1.09, 0.94, 0.98);
  skull.position.set(0, 0.026, 0.012);
  headPivot.add(skull);

  // Má bầu nhẹ tạo dáng stylized dễ thương
  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), darkFurMat);
    cheek.scale.set(1.12, 0.86, 0.90);
    cheek.position.set(s * 0.039, 0.010, 0.022);
    headPivot.add(cheek);
  }

  // Mõm / cằm trắng kem đối xứng (Tuxedo muzzle)
  const muzzleCenter = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), whiteFurMat);
  muzzleCenter.scale.set(1.16, 0.82, 0.82);
  muzzleCenter.position.set(0, 0.006, 0.055);
  headPivot.add(muzzleCenter);
  for (const s of [-1, 1]) {
    const mPad = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), whiteFurMat);
    mPad.scale.set(1.10, 0.90, 0.86);
    mPad.position.set(s * 0.017, 0.008, 0.057);
    headPivot.add(mPad);
  }

  // 2 tai tam giác bo mềm + hốc tai hồng tro dịu
  for (const s of [-1, 1]) {
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.054, 4), darkFurMat);
    earOuter.scale.set(1.05, 1.0, 0.56);
    earOuter.rotation.y = Math.PI * 0.25 + s * 0.14;
    earOuter.rotation.z = -s * 0.24;
    earOuter.rotation.x = 0.08;
    earOuter.position.set(s * 0.044, 0.078, 0.010);
    headPivot.add(earOuter);

    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.036, 4), innerEarMat);
    earInner.scale.set(1.0, 1.0, 0.42);
    earInner.rotation.y = Math.PI * 0.25 + s * 0.14;
    earInner.rotation.z = -s * 0.24;
    earInner.rotation.x = 0.08;
    earInner.position.set(s * 0.043, 0.075, 0.018);
    headPivot.add(earInner);
  }

  // Mắt vàng hổ phách + đồng tử dọc + chấm sáng nhỏ + mí chớp (ôm vừa khít mặt, lộ trọn mắt vàng & không lồi quá mức)
  const eyelidMeshes = [];
  for (const s of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(s * 0.026, 0.032, 0.0625);
    eyeGroup.rotation.y = s * 0.34;
    headPivot.add(eyeGroup);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0150, 16, 12), eyeAmberMat);
    iris.scale.set(1.0, 1.04, 0.44);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 12, 10), pupilMat);
    pupil.scale.set(0.46, 1.22, 0.32);
    pupil.position.set(0, 0, 0.0060);
    eyeGroup.add(pupil);

    const catchl = new THREE.Mesh(new THREE.SphereGeometry(0.0030, 8, 6), catchlightMat);
    catchl.position.set(s * -0.0036, 0.0048, 0.0082);
    eyeGroup.add(catchl);

    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0162, 12, 8), darkFurMat);
    lid.scale.set(1.08, 0.05, 0.56);
    lid.position.set(0, 0.011, 0.002);
    lid.visible = false;
    eyeGroup.add(lid);
    eyelidMeshes.push(lid);
  }

  // Mũi tam giác hồng nhỏ & nét miệng w mảnh
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.0072, 0.007, 3), noseMat);
  nose.rotation.x = Math.PI * 0.5;
  nose.rotation.z = Math.PI;
  nose.position.set(0, 0.014, 0.078);
  headPivot.add(nose);

  for (const s of [-1, 1]) {
    const mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.008, 0.076),
      new THREE.Vector3(s * 0.007, 0.002, 0.075),
      new THREE.Vector3(s * 0.014, 0.005, 0.071)
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(mCurve, 8, 0.0014, 5, false), mouthMat));
  }

  // 3 sợi ria mảnh mỗi bên má (độ dày vừa đủ không mất nét)
  for (const s of [-1, 1]) {
    for (let wi = 0; wi < 3; wi++) {
      const yOff = 0.012 - wi * 0.0045;
      const zTilt = (wi - 1) * 0.008;
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.025, yOff, 0.064),
        new THREE.Vector3(s * 0.062, yOff + (wi === 0 ? 0.004 : wi === 2 ? -0.005 : 0), 0.060 - Math.abs(zTilt) * 0.3),
        new THREE.Vector3(s * 0.092, yOff + (wi === 0 ? 0.005 : wi === 2 ? -0.008 : -0.001), 0.048 + zTilt)
      ]);
      headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 6, 0.0012, 4, false), whiskerMat));
    }
  }

  // =========================================================================
  // 4) 4 CHÂN KHỚP XOAY RIÊNG (bàn chân tất trắng kem chạm khít y = 0 khi đứng)
  // =========================================================================
  const HIP_Y = 0.120;
  const makeLeg = (x, z, isBack = false) => {
    const s = x >= 0 ? 1 : -1;
    const pivot = new THREE.Group();
    pivot.position.set(x, HIP_Y, z);
    group.add(pivot);

    if (isBack) {
      const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.029, 14, 12), darkFurMat);
      thigh.scale.set(0.76, 1.26, 1.02);
      thigh.position.set(s * -0.004, -0.018, -0.004);
      pivot.add(thigh);
    }

    // Thân chân trên đen than
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(isBack ? 0.022 : 0.021, 0.017, 0.072, 12), darkFurMat);
    upper.position.set(0, -0.038, 0);
    pivot.add(upper);

    // Cổ chân tất trắng kem (Tuxedo socks)
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.016, 0.034, 12), whiteFurMat);
    sock.position.set(0, -0.088, 0.003);
    pivot.add(sock);

    // Bàn chân tròn nhỏ chạm khít y = 0 (HIP_Y = 0.120, tâm paw = -0.103, rY = 0.017 -> đáy = 0.000)
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), whiteFurMat);
    paw.scale.set(0.95, 0.895, 1.24);
    paw.position.set(0, -0.103, 0.011);
    pivot.add(paw);

    return pivot;
  };

  const legFL = makeLeg( 0.038,  0.078, false);
  const legFR = makeLeg(-0.038,  0.078, false);
  const legBL = makeLeg( 0.041, -0.082, true);
  const legBR = makeLeg(-0.041, -0.082, true);

  // =========================================================================
  // 5) ĐUÔI DÀI VỂNH CONG 3 ĐOẠN (sóng chữ S sống động, chóp đuôi trắng kem)
  // =========================================================================
  const tailBase = new THREE.Group();
  tailBase.position.set(0, 0.022, -0.118);
  bodyPivot.add(tailBase);

  const tSeg1Geo = new THREE.CylinderGeometry(0.015, 0.019, 0.088, 12);
  tSeg1Geo.translate(0, 0.044, 0);
  const tSeg1 = new THREE.Mesh(tSeg1Geo, darkFurMat);
  tSeg1.rotation.x = -0.58;
  tailBase.add(tSeg1);

  const tailMid = new THREE.Group();
  tailMid.position.set(0, Math.cos(0.58) * 0.084, -Math.sin(0.58) * 0.084);
  tailBase.add(tailMid);

  const tSeg2Geo = new THREE.CylinderGeometry(0.013, 0.015, 0.084, 12);
  tSeg2Geo.translate(0, 0.042, 0);
  const tSeg2 = new THREE.Mesh(tSeg2Geo, darkFurMat);
  tSeg2.rotation.x = -0.12;
  tailMid.add(tSeg2);

  const tailTip = new THREE.Group();
  tailTip.position.set(0, Math.cos(0.12) * 0.080, -Math.sin(0.12) * 0.080);
  tailMid.add(tailTip);

  const tSeg3Geo = new THREE.CylinderGeometry(0.0115, 0.013, 0.056, 12);
  tSeg3Geo.translate(0, 0.028, 0);
  const tSeg3 = new THREE.Mesh(tSeg3Geo, darkFurMat);
  tSeg3.rotation.x = 0.24;
  tailTip.add(tSeg3);

  // Chóp đuôi trắng kem ấm (Tuxedo tail tip)
  const tailWhiteTip = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 12, 10), whiteFurMat);
  tailWhiteTip.scale.set(0.95, 1.38, 0.95);
  tailWhiteTip.position.set(0, Math.cos(0.24) * 0.058, Math.sin(0.24) * 0.058);
  tailWhiteTip.rotation.x = 0.24;
  tailTip.add(tailWhiteTip);

  // =========================================================================
  // 6) MÁY TRẠNG THÁI ĐI 1/3 VÒNG (WALK_FWD -> PAUSE_END -> TURN_AT_END -> WALK_BACK -> PAUSE_START -> TURN_AT_START)
  // =========================================================================
  let state = 'WALK_FWD';
  let stateTime = 0;
  let walkPhase = 0;
  let currentAngle = START_ANGLE;
  let currentYaw = -START_ANGLE;

  const setPoseAtAngle = (angle, yaw) => {
    group.position.set(Math.cos(angle) * WALK_RADIUS, 0, Math.sin(angle) * WALK_RADIUS);
    group.rotation.y = yaw;
  };
  setPoseAtAngle(currentAngle, currentYaw);

  const applyStandingFeet = (damp) => {
    const k = 1 - Math.min(1, damp);
    legFL.rotation.x *= k; legFL.position.y = HIP_Y;
    legFR.rotation.x *= k; legFR.position.y = HIP_Y;
    legBL.rotation.x *= k; legBL.position.y = HIP_Y;
    legBR.rotation.x *= k; legBR.position.y = HIP_Y;
  };

  const applyWalkGait = (amp, phase) => {
    const s1 = Math.sin(phase);
    const s2 = -s1;
    // Cặp chéo (FL + BR) và (FR + BL) dao động ngược pha
    const stride = 0.42 * amp;
    const lift = 0.014 * amp;
    legFL.rotation.x = -s1 * stride;
    legBR.rotation.x = -s1 * stride * 0.94;
    legFR.rotation.x = -s2 * stride;
    legBL.rotation.x = -s2 * stride * 0.94;

    legFL.position.y = HIP_Y + Math.max(0, Math.cos(phase)) * lift;
    legBR.position.y = HIP_Y + Math.max(0, Math.cos(phase)) * lift * 0.9;
    legFR.position.y = HIP_Y + Math.max(0, Math.cos(phase + Math.PI)) * lift;
    legBL.position.y = HIP_Y + Math.max(0, Math.cos(phase + Math.PI)) * lift * 0.9;

    bodyPivot.position.y = BODY_BASE_Y + Math.abs(Math.sin(phase)) * 0.008 * amp;
    bodyPivot.rotation.z = Math.sin(phase) * 0.025 * amp;
    headPivot.rotation.x = -0.04 + Math.sin(phase * 2) * 0.03 * amp;
    headPivot.rotation.y = Math.sin(phase * 0.5) * 0.05 * amp;
    bellPivot.rotation.z = Math.sin(phase + 0.5) * 0.24 * amp;
    bellPivot.rotation.x = -0.62 + Math.cos(phase * 2) * 0.06 * amp;
  };

  const update = (elapsedSec, rawDt = 0.016) => {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    stateTime += dt;

    // Sóng đuôi chữ S luôn uyển chuyển tự nhiên
    const tailFreq = state.startsWith('WALK') ? 3.2 : 1.9;
    tailBase.rotation.z = Math.sin(elapsedSec * tailFreq) * 0.16;
    tailMid.rotation.z = Math.sin(elapsedSec * tailFreq - 0.8) * 0.22;
    tailTip.rotation.z = Math.sin(elapsedSec * tailFreq - 1.5) * 0.26;

    // Mặc định mở mắt, chớp mắt nhanh 1 lần giữa lúc dừng
    let blinkClosed = false;

    if (state === 'WALK_FWD') {
      const u = THREE.MathUtils.clamp(stateTime / DUR_WALK_FWD, 0, 1);
      const eased = walkProgressEase(u);
      currentAngle = THREE.MathUtils.lerp(START_ANGLE, END_ANGLE, eased);
      currentYaw = -currentAngle; // mũi hướng tiếp tuyến (-sin a, cos a)
      const amp = smoothstep(0, 0.10, u) * (1 - smoothstep(0.90, 1.0, u));
      walkPhase += dt * (4.8 * (0.35 + 0.65 * amp));
      applyWalkGait(amp, walkPhase);
      if (u >= 1) { state = 'PAUSE_END'; stateTime = 0; }
    } else if (state === 'PAUSE_END') {
      const u = THREE.MathUtils.clamp(stateTime / DUR_PAUSE_END, 0, 1);
      applyStandingFeet(dt * 12);
      bodyPivot.position.y = BODY_BASE_Y + Math.sin(elapsedSec * 2.2) * 0.0025;
      bodyPivot.rotation.z *= 0.9;
      // Ngước mềm nhìn đèn cây thông phía bên trái trong rồi hạ lại
      const lookEnv = Math.sin(u * Math.PI);
      headPivot.rotation.y = 0.68 * lookEnv;
      headPivot.rotation.x = -0.28 * lookEnv;
      bellPivot.rotation.z *= 0.88;
      if (u > 0.44 && u < 0.52) blinkClosed = true;
      if (u >= 1) { state = 'TURN_AT_END'; stateTime = 0; }
    } else if (state === 'TURN_AT_END') {
      const u = THREE.MathUtils.clamp(stateTime / DUR_TURN_END, 0, 1);
      const s = smoothstep(0, 1, u);
      currentAngle = END_ANGLE;
      // Quay đầu chữ U 180° hướng VÀO PHÍA CÂY THÔNG (-endAngle -> -endAngle - PI)
      currentYaw = THREE.MathUtils.lerp(-END_ANGLE, -END_ANGLE - Math.PI, s);
      walkPhase += dt * 7.2;
      applyWalkGait(0.32 * Math.sin(u * Math.PI), walkPhase);
      headPivot.rotation.y = 0.18 * Math.sin(u * Math.PI);
      headPivot.rotation.x = -0.05;
      if (u >= 1) { state = 'WALK_BACK'; stateTime = 0; }
    } else if (state === 'WALK_BACK') {
      const u = THREE.MathUtils.clamp(stateTime / DUR_WALK_BACK, 0, 1);
      const eased = walkProgressEase(u);
      currentAngle = THREE.MathUtils.lerp(END_ANGLE, START_ANGLE, eased);
      currentYaw = -currentAngle + Math.PI; // mũi hướng tiếp tuyến ngược (+sin a, -cos a)
      const amp = smoothstep(0, 0.10, u) * (1 - smoothstep(0.90, 1.0, u));
      walkPhase += dt * (4.8 * (0.35 + 0.65 * amp));
      applyWalkGait(amp, walkPhase);
      if (u >= 1) { state = 'PAUSE_START'; stateTime = 0; }
    } else if (state === 'PAUSE_START') {
      const u = THREE.MathUtils.clamp(stateTime / DUR_PAUSE_START, 0, 1);
      applyStandingFeet(dt * 12);
      bodyPivot.position.y = BODY_BASE_Y + Math.sin(elapsedSec * 2.2) * 0.0025;
      bodyPivot.rotation.z *= 0.9;
      const lookEnv = Math.sin(u * Math.PI);
      headPivot.rotation.y = 0.68 * lookEnv;
      headPivot.rotation.x = -0.28 * lookEnv;
      bellPivot.rotation.z *= 0.88;
      if (u > 0.44 && u < 0.52) blinkClosed = true;
      if (u >= 1) { state = 'TURN_AT_START'; stateTime = 0; }
    } else if (state === 'TURN_AT_START') {
      const u = THREE.MathUtils.clamp(stateTime / DUR_TURN_START, 0, 1);
      const s = smoothstep(0, 1, u);
      currentAngle = START_ANGLE;
      // Quay đầu chữ U 180° hướng VÀO PHÍA CÂY THÔNG (-startAngle + PI -> -startAngle + 2*PI)
      currentYaw = THREE.MathUtils.lerp(-START_ANGLE + Math.PI, -START_ANGLE + Math.PI * 2, s);
      walkPhase += dt * 7.2;
      applyWalkGait(0.32 * Math.sin(u * Math.PI), walkPhase);
      headPivot.rotation.y = 0.18 * Math.sin(u * Math.PI);
      headPivot.rotation.x = -0.05;
      if (u >= 1) { state = 'WALK_FWD'; stateTime = 0; }
    }

    for (let i = 0; i < eyelidMeshes.length; i++) {
      eyelidMeshes[i].visible = blinkClosed;
      eyelidMeshes[i].scale.y = blinkClosed ? 1.0 : 0.05;
    }

    setPoseAtAngle(currentAngle, currentYaw);
  };

  // Đồng bộ ánh sáng theo công tắc đèn trần (mọi giá trị << ngưỡng Bloom 0.88)
  const emissiveSpecs = [
    { mat: darkFurMat, off: 0.24, on: 0.06 },
    { mat: whiteFurMat, off: 0.20, on: 0.06 },
    { mat: innerEarMat, off: 0.14, on: 0.04 },
    { mat: eyeAmberMat, off: 0.20, on: 0.06 },
    { mat: noseMat, off: 0.10, on: 0.04 },
    { mat: collarMat, off: 0.16, on: 0.05 },
    { mat: bellMat, off: 0.10, on: 0.04 },
    { mat: whiskerMat, off: 0.12, on: 0.04 }
  ];

  const setCeilingLight = (blendOrBool) => {
    const b = typeof blendOrBool === 'boolean' ? (blendOrBool ? 1 : 0) : THREE.MathUtils.clamp(blendOrBool, 0, 1);
    for (let i = 0; i < emissiveSpecs.length; i++) {
      const s = emissiveSpecs[i];
      s.mat.emissiveIntensity = THREE.MathUtils.lerp(s.off, s.on, b);
    }
  };
  setCeilingLight(false);

  const getWorldPosition = (out = new THREE.Vector3()) => group.getWorldPosition(out);
  const getForward = (out = new THREE.Vector3()) => {
    group.getWorldDirection(out);
    out.y = 0;
    if (out.lengthSq() < 1e-6) out.set(0, 0, 1);
    return out.normalize();
  };

  return {
    group,
    update,
    setCeilingLight,
    getWorldPosition,
    getForward,
    getState: () => ({ state, angle: currentAngle, yaw: currentYaw }),
    walkConfig: {
      radius: WALK_RADIUS,
      startAngle: START_ANGLE,
      endAngle: END_ANGLE,
      durations: { DUR_WALK_FWD, DUR_PAUSE_END, DUR_TURN_END, DUR_WALK_BACK, DUR_PAUSE_START, DUR_TURN_START }
    }
  };
}
