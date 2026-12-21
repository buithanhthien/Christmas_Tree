import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { createSeededRandom } from '../utils/math.js';
import { createLapPoodle } from './poodle.js';

export function buildSofaCouple(ctx, params) {
  const { renderer, createBeveledBox } = ctx;
  const {
    sofa,
    rightSeatCushion,
    backrest,
    rightArmrest,
    maleSitLocalX = -0.44,
    femaleSitLocalX = 0.18
  } = params;
  let sofaCoupleAnim = [];
  let coupleDynamicMats = null;

  // --- 2 Nhân vật vợ chồng dáng cao mảnh stylized mượt (kiểu Roblox Dress To Impress), tỷ lệ người thật với sofa ---
  sofa.updateMatrixWorld(true);
  const seatBoxWorld = new THREE.Box3().setFromObject(rightSeatCushion);
  const backBoxWorld = new THREE.Box3().setFromObject(backrest);
  const armBoxWorld = new THREE.Box3().setFromObject(rightArmrest);
  const seatTopY = seatBoxWorld.max.y;
  const seatFrontZ = seatBoxWorld.min.z - sofa.position.z;
  const backrestFrontZ = backBoxWorld.min.z - sofa.position.z;
  const rightArmInnerX = armBoxWorld.max.x - sofa.position.x;

  const BOW_WINE = '#722F37';
  const MOSS_GREEN = '#1f4026';
  const SAGE_GRAY = '#9c9882';
  const SOLE_BLACK = '#181b19';
  const WARM_WHITE = '#f5ece0';

  const femaleSkinMat = new THREE.MeshStandardMaterial({
    color: '#f7d6ca',
    emissive: '#a86452',
    emissiveIntensity: 0.36,
    roughness: 0.74,
    metalness: 0.0
  });
  const MALE_SKIN_COLOR = '#ddb386';
  const maleSkinMat = new THREE.MeshStandardMaterial({
    color: MALE_SKIN_COLOR,
    emissive: '#a04d2a',
    emissiveIntensity: 0.34,
    roughness: 0.74,
    metalness: 0.0
  });
  const warmWhiteMat = new THREE.MeshStandardMaterial({
    color: '#f5ece0',
    emissive: '#947456',
    emissiveIntensity: 0.38,
    roughness: 0.85,
    metalness: 0.0
  });
  const bowWineMat = new THREE.MeshStandardMaterial({
    color: '#882e3a',
    emissive: '#5c1420',
    emissiveIntensity: 0.34,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide
  });
  // Vật liệu len đỏ đô #722F37 trơn có vân dệt nổi nhẹ (ribbed/knit) riêng cho khăn quàng cổ nam
  const createMaleScarfWoolTextures = () => {
    const size = 256;
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cCtx = colorCanvas.getContext('2d');
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    cCtx.fillStyle = '#efe9ea';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Gân len đan dọc (ribbed) kết hợp mũi đan chữ V mịn
    const colW = 8;
    const rowH = 8;
    for (let x = 0; x < size; x += colW) {
      // Độ sâu rãnh giữa các cột gân len
      const colGrad = bCtx.createLinearGradient(x, 0, x + colW, 0);
      colGrad.addColorStop(0.0, '#464646');
      colGrad.addColorStop(0.28, '#bcbcbc');
      colGrad.addColorStop(0.5, '#dcdcdc');
      colGrad.addColorStop(0.72, '#bcbcbc');
      colGrad.addColorStop(1.0, '#464646');
      bCtx.fillStyle = colGrad;
      bCtx.fillRect(x, 0, colW, size);

      // Chênh sắc độ cực nhẹ trong cùng tông để nhìn xa vẫn đỏ đô trơn, nhìn gần rõ thớ len
      const cGrad = cCtx.createLinearGradient(x, 0, x + colW, 0);
      cGrad.addColorStop(0.0, '#d8cdd0');
      cGrad.addColorStop(0.5, '#f6f2f3');
      cGrad.addColorStop(1.0, '#d8cdd0');
      cCtx.fillStyle = cGrad;
      cCtx.fillRect(x, 0, colW, size);

      // Mũi len chữ V lặp dọc theo từng cột
      for (let y = 0; y < size; y += rowH) {
        bCtx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
        bCtx.lineWidth = 1.4;
        bCtx.beginPath();
        bCtx.moveTo(x + 1.4, y + 1.4);
        bCtx.lineTo(x + colW * 0.5, y + rowH - 1.5);
        bCtx.lineTo(x + colW - 1.4, y + 1.4);
        bCtx.stroke();

        bCtx.strokeStyle = 'rgba(40, 40, 40, 0.28)';
        bCtx.lineWidth = 1.0;
        bCtx.beginPath();
        bCtx.moveTo(x + 1.4, y + rowH * 0.5);
        bCtx.lineTo(x + colW * 0.5, y + rowH);
        bCtx.lineTo(x + colW - 1.4, y + rowH * 0.5);
        bCtx.stroke();
      }
    }

    // Hạt xơ len mềm rất nhỏ (seeded RNG để giữ 100% deterministic)
    const wRng = createSeededRandom(9427);
    for (let i = 0; i < 1100; i++) {
      const fx = wRng() * size;
      const fy = wRng() * size;
      const bright = wRng() > 0.5;
      bCtx.fillStyle = bright ? 'rgba(255,255,255,0.12)' : 'rgba(20,20,20,0.12)';
      bCtx.fillRect(fx, fy, 1.5, 2.2);
      cCtx.fillStyle = bright ? 'rgba(255,255,255,0.06)' : 'rgba(45,15,20,0.06)';
      cCtx.fillRect(fx, fy, 1.5, 2.0);
    }

    const colorTex = new THREE.CanvasTexture(colorCanvas);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.wrapS = THREE.RepeatWrapping;
    colorTex.wrapT = THREE.RepeatWrapping;
    colorTex.repeat.set(3, 5);

    const bumpTex = new THREE.CanvasTexture(bumpCanvas);
    bumpTex.wrapS = THREE.RepeatWrapping;
    bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(3, 5);

    return { colorTex, bumpTex };
  };
  const { colorTex: maleScarfColorTex, bumpTex: maleScarfBumpTex } = createMaleScarfWoolTextures();
  const maleScarfMat = new THREE.MeshStandardMaterial({
    color: BOW_WINE,
    map: maleScarfColorTex,
    bumpMap: maleScarfBumpTex,
    bumpScale: 0.012,
    emissive: '#5a1622',
    emissiveIntensity: 0.28,
    roughness: 0.88,
    metalness: 0.0
  });
  const mossClothMat = new THREE.MeshStandardMaterial({
    color: MOSS_GREEN,
    emissive: '#0c1b10',
    emissiveIntensity: 0.12,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide
  });
  // Texture tóc nữ nâu đỏ đồng ấm gợn sóng (nhiều tầng sắc độ, không bị chìm đen trong phòng tối)
  const fHairTexCanvas = document.createElement('canvas');
  fHairTexCanvas.width = 512;
  fHairTexCanvas.height = 512;
  const fhCtx = fHairTexCanvas.getContext('2d');
  fhCtx.fillStyle = '#8e3f25';
  fhCtx.fillRect(0, 0, 512, 512);
  const fhRng = createSeededRandom(8291);
  for (let i = 0; i < 1800; i++) {
    const sx = fhRng() * 512;
    const sy = fhRng() * 512;
    const len = 40 + fhRng() * 90;
    const pick = fhRng();
    fhCtx.strokeStyle = pick > 0.72
      ? 'rgba(194, 102, 60, 0.56)'  // lọn nhấn đồng ấm #c2663c
      : pick > 0.34
        ? 'rgba(170, 82, 49, 0.52)' // lớp sáng vừa #aa5231
        : 'rgba(88, 35, 19, 0.58)'; // bóng sâu bên trong #582313
    fhCtx.lineWidth = 1.6 + fhRng() * 2.6;
    fhCtx.beginPath();
    fhCtx.moveTo(sx, sy);
    fhCtx.quadraticCurveTo(sx + (fhRng() - 0.5) * 14, sy + len * 0.5, sx + (fhRng() - 0.5) * 8, sy + len);
    fhCtx.stroke();
  }
  const femaleHairTex = new THREE.CanvasTexture(fHairTexCanvas);
  femaleHairTex.colorSpace = THREE.SRGBColorSpace;
  femaleHairTex.wrapS = THREE.RepeatWrapping;
  femaleHairTex.wrapT = THREE.RepeatWrapping;
  femaleHairTex.repeat.set(2, 2);

  const femaleHairMat = new THREE.MeshStandardMaterial({
    map: femaleHairTex,
    color: '#ffffff',
    emissive: '#541e0d',
    emissiveIntensity: 0.24,
    roughness: 0.70,
    metalness: 0.0
  });
  const femaleHairInnerMat = new THREE.MeshStandardMaterial({
    map: femaleHairTex,
    color: '#c47e62',
    emissive: '#3e1509',
    emissiveIntensity: 0.20,
    roughness: 0.76,
    metalness: 0.0
  });
  // Texture tóc nam Textured Crop / Modern Caesar nâu espresso đậm (sợi thẳng chải đổ về trước, KHÔNG xoăn)
  const maleHairTexCanvas = document.createElement('canvas');
  maleHairTexCanvas.width = 512;
  maleHairTexCanvas.height = 512;
  const mhCtx = maleHairTexCanvas.getContext('2d');
  mhCtx.fillStyle = '#4a3528';
  mhCtx.fillRect(0, 0, 512, 512);
  const mhRng = createSeededRandom(6143);
  for (let i = 0; i < 1600; i++) {
    const sx = mhRng() * 512;
    const sy = mhRng() * 512;
    const len = 28 + mhRng() * 58;
    const pick = mhRng();
    mhCtx.strokeStyle = pick > 0.64
      ? 'rgba(112, 84, 64, 0.58)'   // highlight nâu hạt dẻ ấm dịu
      : pick > 0.28
        ? 'rgba(89, 64, 48, 0.52)'  // nâu espresso ấm
        : 'rgba(46, 32, 24, 0.62)'; // bóng rãnh tối
    mhCtx.lineWidth = 1.4 + mhRng() * 2.2;
    mhCtx.beginPath();
    mhCtx.moveTo(sx, sy);
    mhCtx.lineTo(sx + (mhRng() - 0.5) * 6, sy + len);
    mhCtx.stroke();
  }
  const maleHairTex = new THREE.CanvasTexture(maleHairTexCanvas);
  maleHairTex.colorSpace = THREE.SRGBColorSpace;
  maleHairTex.wrapS = THREE.RepeatWrapping;
  maleHairTex.wrapT = THREE.RepeatWrapping;
  maleHairTex.repeat.set(2, 2);

  const maleHairMat = new THREE.MeshStandardMaterial({
    map: maleHairTex,
    color: '#ffffff',
    emissive: '#281a11',
    emissiveIntensity: 0.20,
    roughness: 0.80,
    metalness: 0.0
  });

  // Texture RGBA cho lớp skin fade cao-vừa ôm sát hộp sọ (thái dương + quanh tai + sau gáy tan mượt vào da)
  const fadeCanvas = document.createElement('canvas');
  fadeCanvas.width = 512;
  fadeCanvas.height = 512;
  const fCtx = fadeCanvas.getContext('2d');
  fCtx.clearRect(0, 0, 512, 512);
  const fRng = createSeededRandom(7781);
  // UV SphereGeometry xoay -PI/2: mặt trước tại u = 0.5 (x = 256), hai bên tai u ≈ 0.25 & 0.75, sau gáy u ≈ 0/1
  // Vẽ lớp nền fade theo từng cột X để bo góc mai sắc nét (temple line-up) & fade mượt quanh tai + gáy
  for (let x = 0; x < 512; x++) {
    const u = x / 512;
    const distFromFront = Math.abs(u - 0.5); // 0 = chính giữa trán, 0.25 = hai bên tai, 0.5 = chính giữa gáy
    let fadeStartY, fadeEndY;
    if (distFromFront < 0.145) {
      // Vùng trán phía trước: dừng cao gọn trên lông mày (không che mặt)
      fadeStartY = 128;
      fadeEndY = 148;
    } else if (distFromFront < 0.185) {
      // Đường bo góc mai trước (temple line-up sắc gọn)
      const t = (distFromFront - 0.145) / 0.040;
      fadeStartY = 128 + t * 54;
      fadeEndY = 152 + t * 88;
    } else if (distFromFront < 0.30) {
      // Hai bên hông / quanh tai: high-mid skin fade
      fadeStartY = 182;
      fadeEndY = 266;
    } else {
      // Sau gáy: fade thấp mềm mượt xuống gáy
      const t = Math.min(1, (distFromFront - 0.30) / 0.15);
      fadeStartY = 182 + t * 52;
      fadeEndY = 266 + t * 76;
    }
    const grad = fCtx.createLinearGradient(x, 0, x, fadeEndY);
    grad.addColorStop(0.0, 'rgba(74, 53, 40, 1.0)');
    grad.addColorStop(Math.min(0.92, fadeStartY / fadeEndY), 'rgba(76, 55, 42, 0.96)');
    grad.addColorStop(Math.min(0.97, (fadeStartY + (fadeEndY - fadeStartY) * 0.45) / fadeEndY), 'rgba(84, 62, 48, 0.46)');
    grad.addColorStop(1.0, 'rgba(84, 62, 48, 0.0)');
    fCtx.fillStyle = grad;
    fCtx.fillRect(x, 0, 1, fadeEndY);
  }
  // Chấm stubble fade cực mịn vùng chuyển tiếp (tạo chất cắt barber)
  for (let i = 0; i < 2400; i++) {
    const sx = fRng() * 512;
    const u = sx / 512;
    if (Math.abs(u - 0.5) < 0.145) continue;
    const sy = 155 + fRng() * 145;
    fCtx.fillStyle = fRng() > 0.45 ? 'rgba(72, 52, 39, 0.28)' : 'rgba(112, 84, 64, 0.18)';
    fCtx.fillRect(sx, sy, 2, 2);
  }
  const maleSkinFadeTex = new THREE.CanvasTexture(fadeCanvas);
  maleSkinFadeTex.colorSpace = THREE.SRGBColorSpace;
  const maleSkinFadeMat = new THREE.MeshStandardMaterial({
    map: maleSkinFadeTex,
    transparent: true,
    depthWrite: false,
    emissive: '#24170f',
    emissiveIntensity: 0.18,
    roughness: 0.84,
    metalness: 0.0
  });
  const soleBlackMat = new THREE.MeshStandardMaterial({
    color: SOLE_BLACK,
    roughness: 0.80,
    metalness: 0.08
  });
  const sageMat = new THREE.MeshStandardMaterial({
    color: SAGE_GRAY,
    emissive: '#645940',
    emissiveIntensity: 0.26,
    roughness: 0.86,
    metalness: 0.02
  });
  const eyeletMetalMat = new THREE.MeshStandardMaterial({
    color: '#484d4a',
    roughness: 0.42,
    metalness: 0.75
  });

  // Texture da giày xanh rêu đậm có đường chỉ may mảnh quanh mũi & gót
  const bootLeatherCanvas = document.createElement('canvas');
  bootLeatherCanvas.width = 256;
  bootLeatherCanvas.height = 256;
  const blCtx = bootLeatherCanvas.getContext('2d');
  blCtx.fillStyle = MOSS_GREEN;
  blCtx.fillRect(0, 0, 256, 256);
  const blRng = createSeededRandom(5519);
  for (let i = 0; i < 1600; i++) {
    blCtx.fillStyle = blRng() > 0.5 ? 'rgba(180,210,185,0.035)' : 'rgba(8,16,10,0.06)';
    blCtx.fillRect(blRng() * 256, blRng() * 256, 2, 2);
  }
  blCtx.strokeStyle = 'rgba(135, 162, 144, 0.42)';
  blCtx.lineWidth = 2;
  blCtx.setLineDash([5, 4]);
  blCtx.beginPath();
  blCtx.moveTo(0, 178);
  blCtx.quadraticCurveTo(128, 152, 256, 178);
  blCtx.stroke();
  blCtx.beginPath();
  blCtx.moveTo(0, 212);
  blCtx.lineTo(256, 212);
  blCtx.stroke();
  const bootLeatherTex = new THREE.CanvasTexture(bootLeatherCanvas);
  bootLeatherTex.colorSpace = THREE.SRGBColorSpace;
  const bootLeatherMat = new THREE.MeshStandardMaterial({
    map: bootLeatherTex,
    color: '#ffffff',
    emissive: '#0c1b10',
    emissiveIntensity: 0.10,
    roughness: 0.54,
    metalness: 0.06
  });

  // Texture cổ len dệt xương cá / vặn thừng dày (kèm bumpMap từ chính canvas)
  const knitCanvas = document.createElement('canvas');
  knitCanvas.width = 256;
  knitCanvas.height = 128;
  const kCtx = knitCanvas.getContext('2d');
  kCtx.fillStyle = SAGE_GRAY;
  kCtx.fillRect(0, 0, 256, 128);
  for (let col = 0; col < 256; col += 16) {
    for (let row = 0; row < 128; row += 12) {
      kCtx.strokeStyle = 'rgba(235, 234, 224, 0.42)';
      kCtx.lineWidth = 2.5;
      kCtx.beginPath();
      kCtx.moveTo(col + 2, row + 10);
      kCtx.lineTo(col + 8, row + 2);
      kCtx.lineTo(col + 14, row + 10);
      kCtx.stroke();
      kCtx.strokeStyle = 'rgba(52, 54, 46, 0.42)';
      kCtx.lineWidth = 1.6;
      kCtx.beginPath();
      kCtx.moveTo(col + 8, row);
      kCtx.lineTo(col + 8, row + 12);
      kCtx.stroke();
    }
  }
  const knitTex = new THREE.CanvasTexture(knitCanvas);
  knitTex.colorSpace = THREE.SRGBColorSpace;
  knitTex.wrapS = THREE.RepeatWrapping;
  knitTex.wrapT = THREE.RepeatWrapping;
  knitTex.repeat.set(3, 1.4);
  const bootKnitMat = new THREE.MeshStandardMaterial({
    map: knitTex,
    bumpMap: knitTex,
    bumpScale: 0.018,
    color: '#ffffff',
    emissive: '#645940',
    emissiveIntensity: 0.26,
    roughness: 0.90,
    metalness: 0.0
  });

  // Hình ngôi sao 5 cánh ExtrudeGeometry dùng cho mặt hông ngoài mỗi chiếc bốt
  const bootStarShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? 0.044 : 0.019;
    if (i === 0) bootStarShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else bootStarShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  bootStarShape.closePath();
  const bootStarGeo = new THREE.ExtrudeGeometry(bootStarShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.0025,
    bevelThickness: 0.0025
  });
  bootStarGeo.translate(0, 0, -0.004);

  // Texture vớ dệt gân sọc dọc mảnh (procedural bumpMap 128x128) cho nhân vật nữ
  const femaleSockColor = '#f0e9de';
  const sockCanvas = document.createElement('canvas');
  sockCanvas.width = 128;
  sockCanvas.height = 128;
  const skCtx = sockCanvas.getContext('2d');
  skCtx.fillStyle = '#808080';
  skCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 8) {
    const g = skCtx.createLinearGradient(x, 0, x + 8, 0);
    g.addColorStop(0.0, '#4a4a4a');
    g.addColorStop(0.5, '#efefef');
    g.addColorStop(1.0, '#4a4a4a');
    skCtx.fillStyle = g;
    skCtx.fillRect(x, 0, 8, 128);
  }
  const femaleSockBumpTex = new THREE.CanvasTexture(sockCanvas);
  femaleSockBumpTex.wrapS = femaleSockBumpTex.wrapT = THREE.RepeatWrapping;
  femaleSockBumpTex.repeat.set(3, 1.5);
  const femaleSockMat = new THREE.MeshStandardMaterial({
    color: '#f6ede0',
    bumpMap: femaleSockBumpTex,
    bumpScale: 0.008,
    emissive: '#6e5840',
    emissiveIntensity: 0.34,
    roughness: 0.92,
    metalness: 0.0
  });

  // Helper dựng đôi bốt cổ cao xanh rêu đậm (đồng bộ phom 1:1 gọn thanh thoát giữa nam và nữ)
  // outerSideSign: -1 hoặc +1 trong hệ tọa độ nhân vật để ngôi sao luôn nằm ở MẶT NGOÀI mỗi bàn chân
  const createMossCombatBoot = (outerSideSign, isFemale = false) => {
    const boot = new THREE.Group();
    const soleScaleY = 0.78;

    // 1) Đế đen răng cưa (gót khối + mũi đế + 7 khấc lug tread — gọn mỏng đồng bộ 1:1)
    const heelBlock = new THREE.Mesh(createBeveledBox(0.145, 0.095 * soleScaleY, 0.125, 0.014 * soleScaleY), soleBlackMat);
    heelBlock.position.set(0, 0.048 * soleScaleY, -0.085);
    boot.add(heelBlock);
    const midSole = new THREE.Mesh(createBeveledBox(0.142, 0.068 * soleScaleY, 0.34, 0.016 * soleScaleY), soleBlackMat);
    midSole.position.set(0, 0.068 * soleScaleY, 0.045);
    boot.add(midSole);
    for (let i = 0; i < 7; i++) {
      const lugZ = -0.12 + i * 0.055;
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.032 * soleScaleY, 0.032), soleBlackMat);
      lug.position.set(0, 0.016 * soleScaleY, lugZ);
      boot.add(lug);
    }

    // 2) Thân giày da xanh rêu đậm + mũi tròn gọn + cổ ống thanh thoát (1:1 nam & nữ)
    const vampY = 0.128;
    const vamp = new THREE.Mesh(createBeveledBox(0.142, 0.118, 0.25, 0.032), bootLeatherMat);
    vamp.position.set(0, vampY, 0.03);
    boot.add(vamp);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), bootLeatherMat);
    toeCap.scale.set(1.0, 0.78, 1.38);
    toeCap.position.set(0, vampY - 0.003, 0.148);
    boot.add(toeCap);

    const shaftProfile = [
      new THREE.Vector2(0.080, 0.11),
      new THREE.Vector2(0.094, 0.23),
      new THREE.Vector2(0.104, 0.36),
      new THREE.Vector2(0.108, 0.455)
    ];
    const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftProfile, 20), bootLeatherMat);
    shaft.position.set(0, 0, -0.055);
    boot.add(shaft);

    // 3) Nữ: viền bo mảnh xanh sage ôm khít vớ dệt gân cao; Nam: gấu xắn len xanh sage gọn trên đỉnh thân giày (hẳn trên dây đan)
    if (isFemale) {
      const trimProfile = [
        new THREE.Vector2(0.102, 0.435),
        new THREE.Vector2(0.114, 0.445),
        new THREE.Vector2(0.116, 0.472),
        new THREE.Vector2(0.110, 0.486),
        new THREE.Vector2(0.096, 0.484),
        new THREE.Vector2(0.095, 0.445)
      ];
      const sageTrim = new THREE.Mesh(new THREE.LatheGeometry(trimProfile, 22), bootKnitMat);
      sageTrim.position.set(0, 0, -0.055);
      boot.add(sageTrim);
    } else {
      const cuffProfile = [
        new THREE.Vector2(0.102, 0.425),
        new THREE.Vector2(0.116, 0.442),
        new THREE.Vector2(0.118, 0.488),
        new THREE.Vector2(0.113, 0.520),
        new THREE.Vector2(0.096, 0.525),
        new THREE.Vector2(0.092, 0.460)
      ];
      const knitCuff = new THREE.Mesh(new THREE.LatheGeometry(cuffProfile, 22), bootKnitMat);
      knitCuff.position.set(0, 0, -0.055);
      boot.add(knitCuff);
    }

    // 4) Quai kéo sau gót (pull tab) nhô nhẹ phía sau cổ bốt
    const pullTab = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 12), bootLeatherMat);
    pullTab.rotation.y = Math.PI / 2;
    pullTab.position.set(0, isFemale ? 0.485 : 0.522, -0.155);
    boot.add(pullTab);

    // 5) 4 cặp khuy kim loại + 1 cụm dây đan chéo chữ X liên tục + nơ buộc SAGE_GRAY ở mặt trước (gọn dưới cổ bo/gấu xắn)
    const laceYs = [0.20, 0.25, 0.30, 0.35];
    const laceBaseZ = 0.050;
    for (let i = 0; i < laceYs.length; i++) {
      const ly = laceYs[i];
      const lz = laceBaseZ - i * 0.002;
      for (const sx of [-0.038, 0.038]) {
        const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.003, 6, 10), eyeletMetalMat);
        eyelet.position.set(sx, ly, lz);
        boot.add(eyelet);
      }
      if (i < laceYs.length - 1) {
        const nextY = laceYs[i + 1];
        const nextZ = laceBaseZ - (i + 1) * 0.002;
        for (const dir of [-1, 1]) {
          const lc = new THREE.CatmullRomCurve3([
            new THREE.Vector3(dir * 0.036, ly, lz + 0.004),
            new THREE.Vector3(0, (ly + nextY) * 0.5, (lz + nextZ) * 0.5 + 0.011),
            new THREE.Vector3(-dir * 0.036, nextY, nextZ + 0.004)
          ]);
          boot.add(new THREE.Mesh(new THREE.TubeGeometry(lc, 6, 0.0055, 5, false), sageMat));
        }
      }
    }
    // Nơ dây buộc nhỏ xinh ở đỉnh mu cổ chân
    const laceBowY = 0.385;
    const laceBowZ = 0.044;
    for (const s of [-1, 1]) {
      const bLoop = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0055, 6, 12), sageMat);
      bLoop.position.set(s * 0.024, laceBowY + 0.005, laceBowZ + 0.012);
      bLoop.rotation.z = s * 0.35;
      bLoop.rotation.y = s * 0.3;
      boot.add(bLoop);
      const bTail = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.004, 0.055, 5), sageMat);
      bTail.position.set(s * 0.018, laceBowY - 0.028, laceBowZ + 0.016);
      bTail.rotation.z = s * 0.25;
      boot.add(bTail);
    }
    const laceKnot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), sageMat);
    laceKnot.position.set(0, laceBowY, laceBowZ + 0.014);
    boot.add(laceKnot);

    // 6) Ngôi sao 5 cánh SAGE_GRAY gắn sát mặt HÔNG NGOÀI của bốt (dưới cổ bo/gập)
    const starMesh = new THREE.Mesh(bootStarGeo, sageMat);
    starMesh.rotation.y = outerSideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    starMesh.position.set(outerSideSign * 0.100, 0.325, -0.058);
    boot.add(starMesh);

    return boot;
  };

  // Texture khuôn mặt nữ cắt trực tiếp từ face_ref.png (320x180 RGBA WebP Base64 nội tuyến, 100% offline)
  const FEMALE_FACE_DATA_URL = 'data:image/webp;base64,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';
  const femaleFaceImg = new Image();
  const femaleFaceTex = new THREE.Texture(femaleFaceImg);
  femaleFaceTex.colorSpace = THREE.SRGBColorSpace;
  femaleFaceTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  femaleFaceImg.onload = () => { femaleFaceTex.needsUpdate = true; };
  femaleFaceImg.src = FEMALE_FACE_DATA_URL;

  const femaleFaceDecalMat = new THREE.MeshBasicMaterial({
    map: femaleFaceTex,
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    color: 0xdad5d3
  });

  // Texture mặt kaomoji "= ω =" + 2 đốm má hồng đào ấm (512x512, nền trong suốt alpha=0) cho maleFaceDecalMesh
  function createMaleKaomojiFaceTexture() {
    const W = 512, H = 512;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    // 2 cặp gạch ngang "=" (mắt kaomoji)
    const drawEqEye = (cx, cy) => {
      const barW = 84, barH = 19, gap = 28;
      ctx.fillStyle = '#09090b';
      ctx.fillRect(cx - barW / 2, cy - gap / 2 - barH, barW, barH);
      ctx.fillRect(cx - barW / 2, cy + gap / 2, barW, barH);
    };
    drawEqEye(142, 222);
    drawEqEye(370, 222);

    // 2 đốm má hồng bầu dục (sắc đào ấm mềm để nổi tự nhiên trên da bánh mật)
    const drawBlush = (bx, by) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(1, 0.5);
      const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 34);
      g.addColorStop(0.0, 'rgba(232, 144, 132, 0.78)');
      g.addColorStop(0.65, 'rgba(232, 144, 132, 0.62)');
      g.addColorStop(1.0, 'rgba(232, 144, 132, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawBlush(116, 304);
    drawBlush(396, 304);

    // Miệng "ω" thu gọn ~75%, nét bo tròn mượt
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(198, 346);
    ctx.bezierCurveTo(190, 408, 254, 416, 256, 370);
    ctx.bezierCurveTo(258, 416, 322, 408, 314, 346);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
    return tex;
  }

  const maleFaceDecalMat = new THREE.MeshBasicMaterial({
    map: createMaleKaomojiFaceTexture(),
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    color: 0xf4f0ee
  });

  // Lưu tham chiếu vật liệu để tự động bù màu ấm khi tắt/bật đèn chùm trần (chống ám xanh cực quang & tránh cháy Bloom)
  coupleDynamicMats = {
    femaleSkinMat,
    maleSkinMat,
    warmWhiteMat,
    sageMat,
    bootKnitMat,
    bowWineMat,
    femaleHairMat,
    femaleHairInnerMat
  };

  const treeTargetWorld = new THREE.Vector3(0, CONFIG.treeHeight * 0.45, 0);
  sofaCoupleAnim = [];

  // Hàm dựng 1 nhân vật tỷ lệ chibi stylized ~3.0 đầu (đầu to tròn, cổ ngắn, thân gọn, tay chân ngắn mũm mĩm, bốt to bản)
  const createStylizedPerson = ({ isMale, scale, localX, localZ, bodyYawOffset, seatSinkY = 0.065 }) => {
    const skinMat = isMale ? maleSkinMat : femaleSkinMat;
    const person = new THREE.Group();
    person.position.set(localX, seatTopY - seatSinkY, localZ);
    person.scale.setScalar(scale);

    const worldPos = new THREE.Vector3(sofa.position.x + localX, seatTopY + 0.9, sofa.position.z + localZ);
    const yawToTree = Math.atan2(treeTargetWorld.x - worldPos.x, treeTargetWorld.z - worldPos.z);
    person.rotation.y = Math.PI + bodyYawOffset;
    const rawDeltaYaw = yawToTree - person.rotation.y;
    const deltaYawToTree = Math.atan2(Math.sin(rawDeltaYaw), Math.cos(rawDeltaYaw));
    sofa.add(person);

    // 1) Hông tròn + Đùi (+10%: 0.55->0.605 nữ, 0.57->0.627 nam, giữ nguyên độ dày) + Cẳng chân (+10%: 0.22->0.242) + Bốt giữ nguyên 1.0x
    const kneeZ = isMale ? 0.627 : 0.605;
    const legSpread = isMale ? 0.145 : 0.115;

    const hipMat = mossClothMat;
    const pelvis = new THREE.Mesh(
      new THREE.SphereGeometry(isMale ? 0.215 : 0.210, 18, 14),
      hipMat
    );
    pelvis.scale.set(isMale ? 1.18 : 1.20, 0.56, 0.95);
    pelvis.position.set(0, 0.095, -0.02);
    person.add(pelvis);

    // Đùi mũm mĩm (giữ nguyên bán kính/độ dày 1.0x, chỉ kéo dài +10%)
    const thighProfile = [
      new THREE.Vector2(isMale ? 0.132 : 0.122, 0),
      new THREE.Vector2(isMale ? 0.124 : 0.114, kneeZ * 0.5),
      new THREE.Vector2(isMale ? 0.108 : 0.100, kneeZ)
    ];
    const thighGeo = new THREE.LatheGeometry(thighProfile, 16);
    thighGeo.rotateX(Math.PI / 2);

    // Cẳng chân mũm mĩm (kéo dài +10%: 0.22 -> 0.242, giữ nguyên bán kính/độ dày 1.0x)
    const calfH = 0.242;
    const calfProfile = [
      new THREE.Vector2(isMale ? 0.096 : 0.088, 0),
      new THREE.Vector2(isMale ? 0.106 : 0.096, calfH * 0.52),
      new THREE.Vector2(isMale ? 0.104 : 0.095, calfH)
    ];
    const calfGeo = new THREE.LatheGeometry(calfProfile, 16);

    const legMat = isMale ? mossClothMat : femaleSkinMat;

    for (const s of [-1, 1]) {
      const lx = s * legSpread;
      const thigh = new THREE.Mesh(thighGeo, legMat);
      thigh.position.set(lx, 0.095, 0.0);
      person.add(thigh);

      const knee = new THREE.Mesh(new THREE.SphereGeometry(isMale ? 0.106 : 0.098, 16, 12), legMat);
      knee.position.set(lx, 0.092, kneeZ + 0.004);
      person.add(knee);

      const calf = new THREE.Mesh(calfGeo, legMat);
      calf.position.set(lx, 0.095 - calfH, kneeZ + 0.012);
      calf.rotation.x = 0.04;
      person.add(calf);

      // Gấu quần xắn gọn ngay trên mép cổ len xanh sage (chỉ dành cho Nam — không cắt ngang dây đan giày)
      if (isMale) {
        const pantCuff = new THREE.Mesh(new THREE.TorusGeometry(0.100, 0.016, 8, 16), mossClothMat);
        pantCuff.rotation.x = Math.PI / 2;
        pantCuff.position.set(lx, 0.095 - calfH + 0.112, kneeZ + 0.016);
        person.add(pantCuff);
      }

      // Vớ dệt gân cao gần dưới gối (~84% cẳng chân) ôm khít bắp chân bạn nữ, dừng gọn ngay bên dưới cổ viền sage (0% lòi qua thân bốt)
      if (!isMale) {
        const sockBotY = calfH * 0.26;
        const sockTopY = calfH * 0.84;
        const sockProfile = [
          new THREE.Vector2(0.092, sockBotY),
          new THREE.Vector2(0.097, calfH * 0.50),
          new THREE.Vector2(0.099, calfH * 0.68),
          new THREE.Vector2(0.099, sockTopY)
        ];
        const sock = new THREE.Mesh(new THREE.LatheGeometry(sockProfile, 20), femaleSockMat);
        sock.position.set(lx, 0.095 - calfH, kneeZ + 0.012);
        sock.rotation.x = 0.04;
        person.add(sock);

        // Viền bo gân kín mép trên vớ
        const sockRim = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.0085, 8, 22), femaleSockMat);
        sockRim.rotation.x = Math.PI / 2 + 0.04;
        sockRim.position.set(lx, 0.095 - calfH + sockTopY, kneeZ + 0.012 + Math.sin(0.04) * sockTopY);
        person.add(sockRim);
      }

      // Đôi bốt cổ cao (Nam & Nữ cân bằng 1:1 kích thước thế giới — bù đúng hệ số scale 1.023 của bạn nam)
      const boot = createMossCombatBoot(s, !isMale);
      if (isMale) {
        boot.scale.set(1.00, 0.765, 0.94);
        boot.position.set(lx, -0.422, kneeZ + 0.068);
        boot.rotation.y = s * 0.06;
      } else {
        boot.scale.set(1.02, 0.78, 0.96);
        boot.position.set(lx, -0.418, kneeZ + 0.068);
        boot.rotation.y = s * 0.05;
      }
      person.add(boot);
    }

    // Chân váy xếp ly dài phủ ~85%–92% chiều dài đùi nhìn thấy (tới ngay trên chỏm đầu gối hồng, chừa lộ nhẹ đầu gối trên cổ vớ trắng cao)
    if (!isMale) {
      const waistBand = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.198, 0.068, 24), mossClothMat);
      waistBand.scale.set(1.14, 1, 0.92);
      waistBand.position.set(0, 0.205, -0.02);
      person.add(waistBand);

      const skirtSegs = 64;
      const skirtRings = 22;
      const targetFrontZ = kneeZ * 1.055; // Phủ trọn ~85%–88% chiều dài tới trước đầu gối (0.707), lộ nhẹ đầu gối hồng tròn phía trên vớ cao
      const sPos = [];
      const sIdx = [];
      for (let r = 0; r <= skirtRings; r++) {
        const v = r / skirtRings;
        for (let k = 0; k <= skirtSegs; k++) {
          const a = (k / skirtSegs) * Math.PI * 2;
          const cosA = Math.cos(a);
          const sinA = Math.sin(a);
          const frontFactor = Math.max(0, cosA);
          const frontCos = cosA >= 0 ? Math.pow(cosA, 0.45) : 0; // Kéo đều gấu trước ôm trọn cả 2 đùi, không hụt chéo hai bên
          const sideFactor = Math.abs(sinA);
          const pleat = Math.sin(a * 20) * 0.013 * Math.pow(v, 0.72);

          // Bo kín hai bên đùi nhưng gọn ngang để không chạm đùi bạn nam hay gối vàng
          const radX = 0.196 + v * (0.132 + 0.020 * frontFactor) + pleat;
          const frontZ = 0.14 + v * (targetFrontZ - 0.14);
          const backZ = -0.170 - v * 0.022;
          let sx = sinA * radX;
          let sz = (cosA >= 0 ? frontCos * frontZ : cosA * (-backZ)) + cosA * pleat * 0.45 - 0.015;

          // Đường cong vòm ôm sát 2 đùi, rủ mềm nhẹ xuống phía mép gấu ngay trên đầu gối
          const frontCurveY = 0.242 - v * 0.018 - Math.pow(Math.max(0, (v - 0.72) / 0.28), 1.45) * 0.024;
          const sideBackY = 0.215 - v * 0.175;
          let sy = sideBackY + Math.pow(frontFactor, 1.05) * (frontCurveY - sideBackY)
            + pleat * 0.24 * frontFactor
            + sideFactor * 0.006 * v;

          // Khóa clearance cứng >= +0.015 bên ngoài mặt da của CẢ 2 ống đùi trái/phải và mép sau đầu gối (x = ±legSpread, y = 0.095)
          if (sz > -0.06 && sz < kneeZ + 0.08) {
            const tZ = THREE.MathUtils.clamp(sz / kneeZ, 0, 1);
            const thighR = THREE.MathUtils.lerp(0.122, 0.100, tZ);
            const minClearR = thighR + 0.015;
            for (const s of [-1, 1]) {
              const cx = s * legSpread;
              const cy = 0.095;
              const dx = sx - cx;
              const dy = sy - cy;
              const dist = Math.hypot(dx, dy);
              if (dist < minClearR) {
                const pushDirX = dist > 1e-4 ? dx / dist : s * 0.35;
                const pushDirY = dist > 1e-4 ? Math.max(0.25, dy / dist) : 1.0;
                const pLen = Math.hypot(pushDirX, pushDirY) || 1;
                sx = cx + (pushDirX / pLen) * minClearR;
                sy = cy + (pushDirY / pLen) * minClearR;
              }
            }
          }
          // Giữ mép dưới váy không chìm xuyên mặt đệm sofa
          sy = Math.max(0.026, sy);
          sPos.push(sx, sy, sz);
        }
      }
      for (let r = 0; r < skirtRings; r++) {
        for (let k = 0; k < skirtSegs; k++) {
          const a = r * (skirtSegs + 1) + k;
          const b = a + skirtSegs + 1;
          sIdx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const skirtGeo = new THREE.BufferGeometry();
      skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
      skirtGeo.setIndex(sIdx);
      skirtGeo.computeVertexNormals();
      person.add(new THREE.Mesh(skirtGeo, mossClothMat));

      const skirtLiningMat = new THREE.MeshStandardMaterial({
        color: '#112616',
        roughness: 0.94,
        metalness: 0,
        side: THREE.DoubleSide
      });
      const liningGeo = new THREE.CylinderGeometry(0.155, 0.195, 0.065, 20, 1, false);
      liningGeo.scale(0.96, 1.0, 1.02);
      const liningMesh = new THREE.Mesh(liningGeo, skirtLiningMat);
      liningMesh.position.set(0, 0.145, 0.035);
      person.add(liningMesh);
    } else {
      // Thắt lưng đen mờ gọn cho quần âu Nam
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.050, 22), soleBlackMat);
      belt.scale.set(1.16, 1, 0.86);
      belt.position.set(0, 0.185, -0.02);
      person.add(belt);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.044, 0.016), eyeletMetalMat);
      buckle.position.set(0, 0.185, 0.172);
      person.add(buckle);
    }

    // 2) Thân trên chibi kéo dài +10% (torsoH: 0.48 -> 0.528 nữ, 0.51 -> 0.561 nam; giữ nguyên bề ngang/độ dày 1.0x)
    const upperBody = new THREE.Group();
    upperBody.position.set(0, 0.17, -0.02);
    person.add(upperBody);

    if (!isMale) {
      // Thân nữ chibi kéo dài +10% theo trục Y (0.48 -> 0.528), giữ nguyên bán kính
      const fTorsoProf = [
        new THREE.Vector2(0.162, 0.0),
        new THREE.Vector2(0.148, 0.132),
        new THREE.Vector2(0.186, 0.275),
        new THREE.Vector2(0.202, 0.374),
        new THREE.Vector2(0.174, 0.473),
        new THREE.Vector2(0.086, 0.528) // cổ áo (torsoH = 0.528, Δ = +0.048)
      ];
      const fTorso = new THREE.Mesh(new THREE.LatheGeometry(fTorsoProf, 24), warmWhiteMat);
      fTorso.scale.set(1.12, 1.0, 0.92);
      upperBody.add(fTorso);

      // Nơ ruy-băng 3D ĐẶC KHỐI màu #722F37 nâng theo cổ áo mới (+0.048), giữ nguyên kích thước 1.0x
      const bowGroup = new THREE.Group();
      bowGroup.position.set(0, 0.514, 0.118);
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10), bowWineMat);
        wing.scale.set(1.28, 0.72, 0.38);
        wing.position.set(s * 0.054, 0.004, 0.004);
        wing.rotation.z = s * 0.16;
        wing.rotation.y = -s * 0.14;
        bowGroup.add(wing);
        const tail = new THREE.Mesh(createBeveledBox(0.028, 0.070, 0.010, 0.004), bowWineMat);
        tail.position.set(s * 0.026, -0.042, 0.005);
        tail.rotation.z = s * 0.24;
        bowGroup.add(tail);
      }
      const bowKnot = new THREE.Mesh(createBeveledBox(0.034, 0.028, 0.024, 0.008), bowWineMat);
      bowKnot.position.set(0, 0.002, 0.012);
      bowGroup.add(bowKnot);
      upperBody.add(bowGroup);

      // Họa tiết nơ hình trái tim 3D màu đỏ đô #722F37 giữa ngực áo trắng (giữ nguyên tỷ lệ +4%, nâng theo ngực trên mới)
      const chestEmb = new THREE.Group();
      chestEmb.position.set(0, 0.408, 0.194);
      chestEmb.rotation.x = -0.10;
      const heartScale = 1.04; // To hơn đúng +4% so với họa tiết ngực cũ

      // 2 cánh nơ đối xứng mang dáng cánh trái tim mềm (ExtrudeGeometry có bevel tròn)
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0.004, 0.002);
      wingShape.bezierCurveTo(0.014, 0.025, 0.046, 0.027, 0.047, 0.004);
      wingShape.bezierCurveTo(0.048, -0.016, 0.024, -0.021, 0.004, -0.005);
      wingShape.closePath();
      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.007,
        bevelEnabled: true,
        bevelThickness: 0.0035,
        bevelSize: 0.0028,
        bevelSegments: 4,
        curveSegments: 16
      });
      wingGeo.center();
      for (const s of [-1, 1]) {
        const hWing = new THREE.Mesh(wingGeo, bowWineMat);
        hWing.scale.set(s * heartScale, heartScale, heartScale);
        hWing.position.set(s * 0.026 * heartScale, 0.003 * heartScale, 0);
        hWing.rotation.z = s * 0.10;
        hWing.rotation.y = -s * 0.14;
        chestEmb.add(hWing);
      }

      // Nút thắt chính giữa hình trái tim 3D phồng mịn nổi rõ trên 2 cánh nơ
      const heartKnotShape = new THREE.Shape();
      heartKnotShape.moveTo(0, -0.014);
      heartKnotShape.bezierCurveTo(0.016, -0.004, 0.018, 0.013, 0.009, 0.016);
      heartKnotShape.bezierCurveTo(0.003, 0.018, 0, 0.012, 0, 0.008);
      heartKnotShape.bezierCurveTo(0, 0.012, -0.003, 0.018, -0.009, 0.016);
      heartKnotShape.bezierCurveTo(-0.018, 0.013, -0.016, -0.004, 0, -0.014);
      const heartKnotGeo = new THREE.ExtrudeGeometry(heartKnotShape, {
        depth: 0.008,
        bevelEnabled: true,
        bevelThickness: 0.0038,
        bevelSize: 0.0025,
        bevelSegments: 4,
        curveSegments: 16
      });
      heartKnotGeo.center();
      const heartKnot = new THREE.Mesh(heartKnotGeo, bowWineMat);
      heartKnot.scale.setScalar(heartScale);
      heartKnot.position.set(0, 0.002 * heartScale, 0.004);
      chestEmb.add(heartKnot);

      // 2 đuôi ruy-băng nhỏ gọn rủ mềm dưới nút tim để giữ rõ dáng nơ
      for (const s of [-1, 1]) {
        const hTail = new THREE.Mesh(createBeveledBox(0.011 * heartScale, 0.024 * heartScale, 0.006, 0.002), bowWineMat);
        hTail.position.set(s * 0.011 * heartScale, -0.016 * heartScale, -0.001);
        hTail.rotation.z = s * 0.24;
        chestEmb.add(hTail);
      }
      upperBody.add(chestEmb);
    } else {
      // Thân nam chibi kéo dài +10% theo trục Y (torsoH: 0.51 -> 0.561, Δ = +0.051), giữ nguyên bán kính
      const mTorsoProf = [
        new THREE.Vector2(0.182, 0.0),
        new THREE.Vector2(0.180, 0.132),
        new THREE.Vector2(0.222, 0.308),
        new THREE.Vector2(0.244, 0.451),
        new THREE.Vector2(0.208, 0.528),
        new THREE.Vector2(0.098, 0.561)
      ];
      const mTorso = new THREE.Mesh(new THREE.LatheGeometry(mTorsoProf, 24), warmWhiteMat);
      mTorso.scale.set(1.18, 1.0, 0.84);
      upperBody.add(mTorso);

      // Cổ áo bẻ + nẹp nút nâng theo Δ_mTorso = +0.051
      for (const s of [-1, 1]) {
        const collarFlap = new THREE.Mesh(createBeveledBox(0.072, 0.045, 0.015, 0.005), warmWhiteMat);
        collarFlap.position.set(s * 0.054, 0.545, 0.112);
        collarFlap.rotation.z = s * 0.34;
        collarFlap.rotation.x = -0.18;
        upperBody.add(collarFlap);
      }
      const placket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.154, 0.012), warmWhiteMat);
      placket.position.set(0, 0.448, 0.194);
      upperBody.add(placket);

      // Khăn len quàng cổ mùa đông màu đỏ đô #722F37 nâng theo cổ mới (+0.051), giữ nguyên dáng & độ dài 2 vạt
      const scarfGroup = new THREE.Group();

      const evalMaleChestFrontZ = (yVal, xVal = 0) => {
        const yClamped = THREE.MathUtils.clamp(yVal, 0.132, 0.561);
        let r = 0.222;
        if (yClamped <= 0.308) {
          r = THREE.MathUtils.lerp(0.180, 0.222, (yClamped - 0.132) / (0.308 - 0.132));
        } else if (yClamped <= 0.451) {
          r = THREE.MathUtils.lerp(0.222, 0.244, (yClamped - 0.308) / (0.451 - 0.308));
        } else if (yClamped <= 0.528) {
          r = THREE.MathUtils.lerp(0.244, 0.208, (yClamped - 0.451) / (0.528 - 0.451));
        } else {
          r = THREE.MathUtils.lerp(0.208, 0.098, (yClamped - 0.528) / (0.561 - 0.528));
        }
        const rx = r * 1.18;
        const rz = r * 0.84;
        const nx = THREE.MathUtils.clamp(xVal / Math.max(rx, 0.001), -0.92, 0.92);
        const torsoZ = rz * Math.sqrt(Math.max(0.05, 1 - nx * nx));
        const placketZ = (yClamped >= 0.36 && yClamped <= 0.53 && Math.abs(xVal) < 0.026) ? 0.201 : 0;
        return Math.max(torsoZ, placketZ);
      };

      const buildNeckWrapRing = (yBase, rx, rz, radW, radH, foldAmp, segU = 44, segV = 16) => {
        const pos = [];
        const uvs = [];
        const idx = [];
        for (let iu = 0; iu <= segU; iu++) {
          const tu = iu / segU;
          const theta = tu * Math.PI * 2;
          const sinT = Math.sin(theta);
          const cosT = Math.cos(theta);
          const organicY = yBase - 0.007 * cosT + 0.003 * Math.sin(theta * 2.0 + 0.6);
          const organicR = 1.0 + foldAmp * Math.sin(theta * 3.0 - 0.4) + (foldAmp * 0.6) * Math.cos(theta * 5.0);
          const cx = sinT * rx * organicR;
          const cz = 0.012 + cosT * rz * organicR;
          const outX = sinT;
          const outZ = cosT;

          for (let iv = 0; iv <= segV; iv++) {
            const tv = iv / segV;
            const phi = tv * Math.PI * 2;
            const cosP = Math.cos(phi);
            const sinP = Math.sin(phi);
            const crease = 1.0 + 0.06 * Math.sin(theta * 4.0 + phi * 2.0);
            const px = cx + outX * (cosP * radW * crease);
            const py = organicY + sinP * radH * crease;
            const pz = cz + outZ * (cosP * radW * crease);
            pos.push(px, py, pz);
            uvs.push(tu * 4.0, tv * 1.4);
          }
        }
        const stride = segV + 1;
        for (let iu = 0; iu < segU; iu++) {
          for (let iv = 0; iv < segV; iv++) {
            const a = iu * stride + iv;
            const b = (iu + 1) * stride + iv;
            const c = (iu + 1) * stride + (iv + 1);
            const d = iu * stride + (iv + 1);
            idx.push(a, b, d, b, c, d);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        return new THREE.Mesh(geo, maleScarfMat);
      };

      const mainWrap = buildNeckWrapRing(0.553, 0.124, 0.114, 0.036, 0.033, 0.026);
      scarfGroup.add(mainWrap);
      const lowerFold = buildNeckWrapRing(0.529, 0.134, 0.124, 0.028, 0.024, 0.034, 40, 12);
      lowerFold.rotation.z = -0.04;
      scarfGroup.add(lowerFold);

      const knotGeo = new THREE.SphereGeometry(0.046, 18, 14);
      const scarfKnot = new THREE.Mesh(knotGeo, maleScarfMat);
      scarfKnot.scale.set(1.26, 0.84, 0.66);
      scarfKnot.position.set(0.004, 0.523, 0.156);
      scarfKnot.rotation.z = -0.08;
      scarfKnot.rotation.x = 0.18;
      scarfGroup.add(scarfKnot);

      const buildCurvedScarfTail = ({
        width,
        length,
        thickness,
        topY,
        topX,
        bottomX,
        zClearance,
        waveAmp
      }) => {
        const segY = 14;
        const ringPts = 14;
        const pos = [];
        const uvs = [];
        const idx = [];

        const evalTailPoint = (ty, uNorm) => {
          const y = topY - ty * length;
          const easeX = ty * ty * 0.35 + ty * 0.65;
          const cx = THREE.MathUtils.lerp(topX, bottomX, easeX) + Math.sin(ty * Math.PI) * waveAmp;
          const endRound = ty > 0.92 ? Math.sqrt(Math.max(0.18, 1 - Math.pow((ty - 0.92) / 0.085, 2))) : 1.0;
          const halfW = width * 0.5 * (0.94 + 0.06 * ty) * endRound;
          const x = cx + uNorm * halfW;
          const chestZ = evalMaleChestFrontZ(y, x);
          const backZ = chestZ + zClearance + Math.sin(ty * Math.PI) * 0.003;
          const endThick = ty > 0.94 ? THREE.MathUtils.lerp(1.0, 0.55, (ty - 0.94) / 0.06) : 1.0;
          return { x, y, backZ, thick: thickness * endThick };
        };

        for (let iy = 0; iy <= segY; iy++) {
          const ty = iy / segY;
          for (let ir = 0; ir <= ringPts; ir++) {
            const tr = ir / ringPts;
            const ang = tr * Math.PI * 2;
            const uNorm = Math.cos(ang);
            const vDepth = Math.sin(ang);
            const flatU = Math.sign(uNorm) * Math.pow(Math.abs(uNorm), 0.72);
            const flatV = Math.sign(vDepth) * Math.pow(Math.abs(vDepth), 0.68);
            const pt = evalTailPoint(ty, flatU);
            const z = pt.backZ + (flatV * 0.5 + 0.5) * pt.thick;
            pos.push(pt.x, pt.y, z);
            uvs.push(tr * 1.6, ty * (length / 0.09));
          }
        }

        const stride = ringPts + 1;
        for (let iy = 0; iy < segY; iy++) {
          for (let ir = 0; ir < ringPts; ir++) {
            const a = iy * stride + ir;
            const b = (iy + 1) * stride + ir;
            const c = (iy + 1) * stride + (ir + 1);
            const d = iy * stride + (ir + 1);
            idx.push(a, d, b, b, d, c);
          }
        }

        const bottomStart = segY * stride;
        const bottomCenterIdx = pos.length / 3;
        const bc = evalTailPoint(1.0, 0);
        pos.push(bc.x, bc.y - 0.002, bc.backZ + bc.thick * 0.5);
        uvs.push(0.5, length / 0.09);
        for (let ir = 0; ir < ringPts; ir++) {
          idx.push(bottomStart + ir, bottomStart + ir + 1, bottomCenterIdx);
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();

        const tailGroup = new THREE.Group();
        tailGroup.add(new THREE.Mesh(geo, maleScarfMat));

        const hemY = topY - length + 0.011;
        const hemCenter = evalTailPoint(0.95, 0);
        const hemWeld = new THREE.Mesh(
          createBeveledBox(width * 0.94, 0.012, thickness * 1.10, 0.004),
          maleScarfMat
        );
        hemWeld.position.set(hemCenter.x, hemY, hemCenter.backZ + hemCenter.thick * 0.5);
        hemWeld.rotation.z = Math.atan2(bottomX - topX, length) * 0.6;
        tailGroup.add(hemWeld);

        return tailGroup;
      };

      // 2 vạt khăn ngắn gọn nâng theo cổ mới (+0.051), giữ nguyên kích thước & độ dài gốc
      const underTail = buildCurvedScarfTail({
        width: 0.068,
        length: 0.145,
        thickness: 0.014,
        topY: 0.525,
        topX: -0.012,
        bottomX: -0.044,
        zClearance: 0.011,
        waveAmp: -0.003
      });
      scarfGroup.add(underTail);

      const frontTail = buildCurvedScarfTail({
        width: 0.072,
        length: 0.180,
        thickness: 0.015,
        topY: 0.529,
        topX: 0.014,
        bottomX: 0.038,
        zClearance: 0.023,
        waveAmp: 0.004
      });
      scarfGroup.add(frontTail);

      upperBody.add(scarfGroup);
    }

    // 3) Cổ giữ nguyên kích thước 1.0x & Đầu giữ nguyên kích thước 1.0x, nâng đúng ΔtorsoH (+0.048 nữ, +0.051 nam)
    const neckLen = isMale ? 0.084 : 0.088;
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(isMale ? 0.080 : 0.064, isMale ? 0.088 : 0.072, neckLen, 16),
      skinMat
    );
    neck.position.set(0, (isMale ? 0.561 : 0.528) + neckLen * 0.36, 0.01);
    upperBody.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, (isMale ? 0.779 : 0.726), 0.018);
    // Phóng to đầu bầu bĩnh chibi (toàn bộ tóc, faceDecalMesh đi kèm con của headGroup nên tự khớp 100%)
    if (isMale) {
      headGroup.scale.set(1.30, 1.14, 1.24);
    } else {
      headGroup.scale.set(1.28, 1.18, 1.24);
    }
    if (isMale) {
      const relHeadYaw = THREE.MathUtils.clamp(yawToTree - person.rotation.y, -0.30, 0.30);
      headGroup.rotation.y = relHeadYaw;
      headGroup.rotation.x = -0.04;
    } else {
      // Nữ: chia đều góc xoay tự nhiên về thẳng tâm cây thông Noel (65% thân trên + 35% đầu, ánh mắt ngang thẳng)
      upperBody.rotation.y = deltaYawToTree * 0.65;
      headGroup.rotation.y = deltaYawToTree * 0.35;
      headGroup.rotation.x = 0.0;
    }
    upperBody.add(headGroup);

    // Đầu mượt (Nữ: thu thon ~12% chiều ngang, bầu má dịu thu về cằm bo tròn + faceDecalMesh giữ nguyên Base64 320:180; Nam: giữ nguyên 100%)
    const eyelids = [];
    let evalFemaleHeadSurf = null;
    if (!isMale) {
      const fHeadR = 0.190;
      const fScaleX = 0.94; // Thu thon ~12% so với 1.07 cũ
      const fScaleY = 0.94;
      const fScaleZ = 0.93;
      // Hàm bề mặt giải tích chung cho cả hộp sọ, faceDecalMesh và lớp tóc ôm sát sọ
      evalFemaleHeadSurf = (azim, elev, pushOut = 0) => {
        const cosE = Math.cos(elev);
        const sinE = Math.sin(elev);
        const ny = sinE; // -1 (cằm) .. +1 (đỉnh đầu)
        const cheekBulge = Math.exp(-Math.pow((ny + 0.25) / 0.34, 2));
        const chinTaper = ny < -0.60 ? 1 - ((-0.60 - ny) / 0.40) * 0.16 : 1.0;
        const sideExpand = (1.0 + 0.068 * cheekBulge) * chinTaper;
        const frontExpand = Math.cos(azim) > 0 ? (1.0 + 0.028 * cheekBulge) : 1.0;

        const rx = Math.sin(azim) * cosE * fHeadR * fScaleX * sideExpand;
        const ry = sinE * fHeadR * fScaleY;
        const rz = Math.cos(azim) * cosE * fHeadR * fScaleZ * frontExpand;
        if (pushOut === 0) return new THREE.Vector3(rx, ry, rz);
        const dir = new THREE.Vector3(rx / (fScaleX * fScaleX), ry / (fScaleY * fScaleY), rz / (fScaleZ * fScaleZ)).normalize();
        return new THREE.Vector3(rx + dir.x * pushOut, ry + dir.y * pushOut, rz + dir.z * pushOut);
      };

      const headGeo = new THREE.SphereGeometry(fHeadR, 34, 26);
      const hp = headGeo.attributes.position;
      for (let i = 0; i < hp.count; i++) {
        const ox = hp.getX(i);
        const oy = hp.getY(i);
        const oz = hp.getZ(i);
        const len = Math.hypot(ox, oy, oz) || 1;
        const elev = Math.asin(THREE.MathUtils.clamp(oy / len, -1, 1));
        const azim = Math.atan2(ox, oz);
        const p = evalFemaleHeadSurf(azim, elev, 0);
        hp.setXYZ(i, p.x, p.y, p.z);
      }
      headGeo.computeVertexNormals();
      const headMesh = new THREE.Mesh(headGeo, femaleSkinMat);
      headGroup.add(headMesh);

      // Tấm mặt cong PlaneGeometry(24x16) bám khít mặt trước headMesh mới (+Z), giữ đúng tỷ lệ 320:180 & đẩy nhô +0.012 theo pháp tuyến
      const faceW = 0.242; // Thu nhỏ ~12% tương ứng mặt thon mới (0.276 -> 0.242)
      const faceH = faceW * (180 / 320); // Giữ chính xác tuyệt đối tỷ lệ 320:180 (0.136125)
      const faceCenterY = -0.022;
      const faceDecalGeo = new THREE.PlaneGeometry(faceW, faceH, 24, 16);
      const fp = faceDecalGeo.attributes.position;
      for (let i = 0; i < fp.count; i++) {
        const vx = fp.getX(i);
        const vy = fp.getY(i) + faceCenterY;
        const elev = Math.asin(THREE.MathUtils.clamp(vy / (fHeadR * fScaleY), -0.92, 0.92));
        const cosE = Math.max(0.25, Math.cos(elev));
        const azim = Math.asin(THREE.MathUtils.clamp(vx / (fHeadR * fScaleX * cosE * 1.05), -0.88, 0.88));
        const p = evalFemaleHeadSurf(azim, elev, 0.012);
        fp.setXYZ(i, p.x, p.y, p.z);
      }
      faceDecalGeo.computeVertexNormals();
      const faceDecalMesh = new THREE.Mesh(faceDecalGeo, femaleFaceDecalMat);
      faceDecalMesh.renderOrder = 2;
      headGroup.add(faceDecalMesh);

      // Tạm tắt mí mắt chớp của nhân vật nữ (visible = false) để tránh lệch vị trí che mắt gốc
    } else {
      // Nam: giữ nguyên phom đầu (0.96, 1.12, 0.98), dùng chung maleSkinMat đồng bộ cổ/tay + gắn maleFaceDecalMesh kaomoji "= ω =", ẩn mí chớp cũ
      const mHeadR = 0.195;
      const mSx = 0.96, mSy = 1.12, mSz = 0.98;
      const headGeo = new THREE.SphereGeometry(mHeadR, 28, 22);
      const headMesh = new THREE.Mesh(headGeo, maleSkinMat);
      headMesh.rotation.y = -Math.PI / 2;
      headMesh.scale.set(mSx, mSy, mSz);
      headGroup.add(headMesh);

      // Tấm mặt cong maleFaceDecalMesh bám khít mặt trước (+Z) của đầu nam, đẩy nhô +0.010 theo pháp tuyến (tỷ lệ 1:1 khớp canvas 512x512)
      const mFaceW = 0.244;
      const mFaceH = 0.244;
      const mFaceCenterY = -0.020;
      const mFaceGeo = new THREE.PlaneGeometry(mFaceW, mFaceH, 22, 18);
      const mfp = mFaceGeo.attributes.position;
      const mRx = mHeadR * mSx, mRy = mHeadR * mSy, mRz = mHeadR * mSz;
      for (let i = 0; i < mfp.count; i++) {
        const vx = mfp.getX(i);
        const vy = mfp.getY(i) + mFaceCenterY;
        const elev = Math.asin(THREE.MathUtils.clamp(vy / mRy, -0.92, 0.92));
        const cosE = Math.max(0.25, Math.cos(elev));
        const azim = Math.asin(THREE.MathUtils.clamp(vx / (mRx * cosE), -0.88, 0.88));
        const sx = Math.sin(azim) * cosE * mRx;
        const sy = Math.sin(elev) * mRy;
        const sz = Math.cos(azim) * cosE * mRz;
        const norm = new THREE.Vector3(sx / (mRx * mRx), sy / (mRy * mRy), sz / (mRz * mRz)).normalize();
        mfp.setXYZ(i, sx + norm.x * 0.010, sy + norm.y * 0.010, sz + norm.z * 0.010);
      }
      mFaceGeo.computeVertexNormals();
      const maleFaceDecalMesh = new THREE.Mesh(mFaceGeo, maleFaceDecalMat);
      maleFaceDecalMesh.renderOrder = 2;
      headGroup.add(maleFaceDecalMesh);

      // Ẩn mí mắt chớp cũ của nhân vật nam (mắt kaomoji "=" không chớp)
    }

    // 4) Tóc nâu hạt dẻ sáng ấm cất gọn trong mũ + Mũ len chụp tai Chullo đỏ gạch (miếng vá kem có khuy gỗ + 2 nút thắt & dây ngắn) + Kính Boston gọng nhựa trong nâu xám khói
    if (!isMale) {
      // --- A. TÓC NÂU HẠT DẺ SÁNG ẤM CẤT GỌN TRONG NÓN (0 pixel tóc xuyên qua mũ len) ---
      const femaleHairHighlightMat = new THREE.MeshStandardMaterial({
        map: femaleHairTex,
        color: '#d8beae',
        emissive: '#582210',
        emissiveIntensity: 0.22,
        roughness: 0.68,
        metalness: 0.0
      });

      // A. Lớp tóc nền (hair cap) ôm hộp sọ với đường ngôi rẽ lệch sâu bên PHẢI màn hình (azim = +0.44 ~ 7/3), phồng chân tóc bên mái đổ sang TRÁI & kín da đầu ở mọi góc nhìn
      const partAzim = 0.44; // local +X -> bên PHẢI màn hình (sát bạn nam)
      const capSegU = 48;
      const capSegV = 22;
      const capPos = [];
      const capUvs = [];
      const capIdx = [];
      for (let iv = 0; iv <= capSegV; iv++) {
        const tv = iv / capSegV; // 0 = đỉnh đầu (elev = PI/2), 1 = đường chân tóc / gáy
        for (let iu = 0; iu <= capSegU; iu++) {
          const tu = iu / capSegU;
          const azim = -Math.PI + tu * Math.PI * 2; // 0 = chính giữa trán (+Z), +-PI = gáy (-Z)
          const absAz = Math.abs(azim);
          const distPart = Math.abs(azim - partAzim);

          // Đường chân tóc phía sau/thái dương kín sọ, phía trước hơi cao thoáng để các dải mái bay 3D phủ chéo phía trước trán
          let bottomElev;
          if (absAz < 1.32) {
            const tFront = absAz / 1.32;
            const archDrop = 0.24 * Math.pow(tFront, 1.8) + 0.78 * Math.pow(Math.max(0, (tFront - 0.28) / 0.72), 1.55);
            bottomElev = 0.68 - archDrop;
          } else {
            const tBack = (absAz - 1.32) / (Math.PI - 1.32);
            bottomElev = -0.34 - 0.36 * Math.sin(tBack * Math.PI * 0.5);
          }
          const elev = THREE.MathUtils.lerp(Math.PI * 0.495, bottomElev, tv);

          // Rãnh ngôi rẽ lệch sâu tại azim = +0.44 + độ phồng chân tóc tự nhiên bên trái đường ngôi (azim < +0.44)
          const partGroove = 1.0 - 0.52 * Math.exp(-Math.pow(distPart / 0.11, 2)) * Math.max(0, 1.0 - tv * 1.15);
          const sweepSideLift = azim < partAzim && azim > -1.25
            ? 1.0 + 0.36 * Math.exp(-Math.pow((azim - 0.08) / 0.55, 2)) * Math.sin(tv * Math.PI * 0.85)
            : 1.0;
          const strandRib = 1.0 + 0.12 * Math.sin(azim * 18.0) * Math.sin(tv * Math.PI);
          const edgeTaper = tv > 0.84 ? THREE.MathUtils.lerp(1.0, 0.25, (tv - 0.84) / 0.16) : 1.0;
          const backFullness = absAz > 1.45 ? 1.24 : 1.0;
          const pushOut = 0.020 * partGroove * sweepSideLift * strandRib * edgeTaper * backFullness + 0.004;

          const p = evalFemaleHeadSurf(azim, elev, pushOut);
          capPos.push(p.x, p.y, p.z);
          capUvs.push(tu * 2.6, tv * 1.5);
        }
      }
      for (let iv = 0; iv < capSegV; iv++) {
        for (let iu = 0; iu < capSegU; iu++) {
          const a = iv * (capSegU + 1) + iu;
          const b = a + capSegU + 1;
          capIdx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const hairCapGeo = new THREE.BufferGeometry();
      hairCapGeo.setAttribute('position', new THREE.Float32BufferAttribute(capPos, 3));
      hairCapGeo.setAttribute('uv', new THREE.Float32BufferAttribute(capUvs, 2));
      hairCapGeo.setIndex(capIdx);
      hairCapGeo.computeVertexNormals();
      headGroup.add(new THREE.Mesh(hairCapGeo, femaleHairMat));

      // B. Lớp nền sau đầu–gáy–lưng (backSheet) chạy liền mạch từ sau tai trái qua gáy sang sau tai phải, bám sát sau cổ & mặt sau hai bờ vai (xóa sạch khe hở tam giác cạnh cổ/vai)
      const bsSegU = 22;
      const bsSegV = 16;
      const bsPos = [];
      const bsUvs = [];
      const bsIdx = [];
      for (let iv = 0; iv <= bsSegV; iv++) {
        const tv = iv / bsSegV; // 0 = gáy (y=0.05), 1 = ngang lưng dưới (y=-0.62)
        const py = THREE.MathUtils.lerp(0.05, -0.62, tv);
        // Mở rộng dần mượt về bên trái màn hình (local -X, phía bàn trà) nhưng giữ gọn phía bạn nam (local +X <= 0.185)
        const xMin = THREE.MathUtils.lerp(-0.155, -0.305, Math.pow(tv, 0.78));
        const xMax = THREE.MathUtils.lerp(0.148, 0.180, Math.pow(tv, 0.75));
        for (let iu = 0; iu <= bsSegU; iu++) {
          const tu = iu / bsSegU;
          const px = THREE.MathUtils.lerp(xMin, xMax, tu);
          const edgeFactor = Math.abs(tu - 0.5) * 2.0; // 0 giữa gáy, 1 hai biên
          // Uốn cong ôm sau cổ & vai, giữ z >= -0.182 tránh xuyên tựa lưng sofa
          const baseZ = THREE.MathUtils.lerp(-0.112, -0.160, Math.min(1, tv * 1.4)) + (1.0 - edgeFactor * edgeFactor) * -0.016 + edgeFactor * 0.032 * (1.0 - tv * 0.5);
          const waveZ = Math.sin(tv * Math.PI * 5.2 + tu * 4.2) * 0.012 * Math.sin(tv * Math.PI);
          const waveX = Math.sin(tv * Math.PI * 5.4 + tu * 2.4) * 0.018 * (tv > 0.15 ? 1 : tv / 0.15);
          const pz = Math.max(-0.182, Math.min(-0.055, baseZ + waveZ));
          bsPos.push(px + waveX, py, pz);
          bsUvs.push(tu * 2.0, tv * 2.0);
        }
      }
      for (let iv = 0; iv < bsSegV; iv++) {
        for (let iu = 0; iu < bsSegU; iu++) {
          const a = iv * (bsSegU + 1) + iu;
          const b = a + bsSegU + 1;
          bsIdx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const backSheetGeo = new THREE.BufferGeometry();
      backSheetGeo.setAttribute('position', new THREE.Float32BufferAttribute(bsPos, 3));
      backSheetGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bsUvs, 2));
      backSheetGeo.setIndex(bsIdx);
      backSheetGeo.computeVertexNormals();
      const backSheetMat = femaleHairInnerMat.clone();
      backSheetMat.side = THREE.DoubleSide;
      headGroup.add(new THREE.Mesh(backSheetGeo, backSheetMat));

      // Helper dựng dải lọn tóc dẹt bản vừa có sóng chữ S rõ nét (3-4 nhịp scalloped) & đầu mũi bo mềm tách từng lọn (tuyệt đối không gộp chóp nhọn)
      const addWavyHairRibbon = (ctrlPts, widthBase, thickBase, waveAmpX, waveAmpZ, waveFreq, phase, mat) => {
        const curve = new THREE.CatmullRomCurve3(ctrlPts.map((p) => new THREE.Vector3(...p)));
        const segs = 34;
        const ringPts = 10;
        const pos = [];
        const uvs = [];
        const idx = [];
        const upRef = new THREE.Vector3(0, 0, 1);
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const p = curve.getPoint(t);
          const tang = curve.getTangent(t).normalize();
          // Biên độ sóng chữ S nổi rõ dọc toàn thân lọn từ ngang má/cổ tới đuôi (3-4 nhịp sóng mềm nhấp nhô)
          const waveEnv = Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.90) * (0.25 + 0.75 * Math.min(1, t * 3.2));
          const wx = Math.sin(t * Math.PI * waveFreq + phase) * waveAmpX * waveEnv;
          const wz = Math.cos(t * Math.PI * waveFreq + phase * 0.85) * waveAmpZ * waveEnv;
          const cz = Math.max(-0.184, p.z + wz); // Clearance an toàn với tựa lưng sofa
          const center = new THREE.Vector3(p.x + wx, p.y, cz);

          let side = new THREE.Vector3().crossVectors(tang, upRef);
          if (side.lengthSq() < 0.001) side.set(1, 0, 0);
          side.normalize();
          const norm = new THREE.Vector3().crossVectors(side, tang).normalize();

          // Gốc chìm mượt vào hairCapGeo; đuôi bo mềm tự nhiên (taper mượt, giữ độ mềm không nhọn sắc như vây cá)
          const rootBlend = Math.min(1, t * 4.5);
          const tipBlend = t > 0.78 ? Math.cos(((t - 0.78) / 0.22) * Math.PI * 0.48) : 1.0;
          const w = widthBase * (0.24 + 0.76 * rootBlend) * Math.max(0.22, tipBlend);
          const th = thickBase * (0.28 + 0.72 * rootBlend) * Math.max(0.26, tipBlend);

          for (let j = 0; j <= ringPts; j++) {
            const a = (j / ringPts) * Math.PI * 2;
            const ca = Math.cos(a);
            const sa = Math.sin(a);
            const vx = center.x + side.x * ca * w + norm.x * sa * th;
            const vy = center.y + side.y * ca * w + norm.y * sa * th;
            const vz = Math.max(-0.192, center.z + side.z * ca * w + norm.z * sa * th);
            pos.push(vx, vy, vz);
            uvs.push(j / ringPts, t * 2.4);
          }
        }
        for (let i = 0; i < segs; i++) {
          for (let j = 0; j < ringPts; j++) {
            const a = i * (ringPts + 1) + j;
            const b = a + ringPts + 1;
            idx.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        headGroup.add(new THREE.Mesh(geo, mat));
      };

      // C. Mái rẽ ngôi lệch sâu bên PHẢI màn hình (+X, azim ≈ +0.44) đánh phồng chân tóc & đổ vát chéo che trước trán sang bên TRÁI (-X) nối mượt vào khối sóng vai trái
      // Dùng evalFemaleHeadSurf(azim, elev, pushOut) với pushOut ∈ [+0.026..+0.054] (> faceDecalMesh +0.012) để tuyệt đối không xuyên trán hay Z-fighting, và giữ mép dưới elev >= 0.34 (y >= +0.058) chừa thoáng hoàn toàn 2 con mắt Base64
      const surfPt = (az, el, push) => {
        const v = evalFemaleHeadSurf(az, el, push);
        return [v.x, v.y, v.z];
      };

      // 8 dải mái bay lệch tầng (2 lót tối sát trán, 4 dải chính phồng chân tóc, 2 sợi tơi sáng nhẹ mặt ngoài)
      const sideSweptBangs = [
        // 1) Lớp lót sâu phía trong (che kín góc trán giữa-trái, tối hơn ~15% tạo chiều sâu)
        {
          pts: [surfPt(0.42, 0.92, 0.028), surfPt(0.12, 0.78, 0.032), surfPt(-0.36, 0.56, 0.030), surfPt(-0.88, 0.34, 0.028), surfPt(-1.32, -0.05, 0.024), [-0.215, -0.225, -0.055]],
          w: 0.044, th: 0.015, ax: -0.008, az: 0.005, fq: 2.2, ph: 0.2, mat: femaleHairInnerMat
        },
        {
          pts: [surfPt(0.36, 0.80, 0.026), surfPt(-0.02, 0.60, 0.030), surfPt(-0.48, 0.42, 0.028), surfPt(-0.98, 0.22, 0.026), surfPt(-1.36, -0.18, 0.022), [-0.218, -0.295, -0.068]],
          w: 0.042, th: 0.014, ax: -0.010, az: 0.005, fq: 2.4, ph: 1.1, mat: femaleHairInnerMat
        },
        // 2) Lớp mái chính phồng chân tóc vươn cong mềm từ đường ngôi lệch +0.44 đổ vát chéo qua trán sang thái dương trái
        {
          pts: [surfPt(0.44, 1.06, 0.036), surfPt(0.18, 0.94, 0.048), surfPt(-0.28, 0.68, 0.044), surfPt(-0.82, 0.42, 0.038), surfPt(-1.26, 0.02, 0.030), [-0.232, -0.255, -0.058]],
          w: 0.048, th: 0.019, ax: -0.012, az: 0.006, fq: 2.6, ph: 0.5, mat: femaleHairMat
        },
        {
          pts: [surfPt(0.42, 0.96, 0.036), surfPt(0.08, 0.80, 0.046), surfPt(-0.38, 0.54, 0.040), surfPt(-0.90, 0.30, 0.034), surfPt(-1.32, -0.10, 0.026), [-0.242, -0.325, -0.068]],
          w: 0.046, th: 0.018, ax: -0.014, az: 0.006, fq: 2.8, ph: 1.5, mat: femaleHairMat
        },
        {
          pts: [surfPt(0.38, 0.86, 0.034), surfPt(-0.04, 0.66, 0.042), surfPt(-0.52, 0.44, 0.036), surfPt(-1.02, 0.18, 0.030), surfPt(-1.38, -0.22, 0.024), [-0.235, -0.365, -0.078]],
          w: 0.040, th: 0.016, ax: -0.012, az: 0.006, fq: 3.0, ph: 2.4, mat: femaleHairMat
        },
        {
          pts: [surfPt(0.46, 1.18, 0.034), surfPt(0.12, 1.06, 0.046), surfPt(-0.42, 0.78, 0.042), surfPt(-0.98, 0.44, 0.036), surfPt(-1.36, -0.02, 0.028), [-0.258, -0.345, -0.082]],
          w: 0.050, th: 0.019, ax: -0.016, az: 0.008, fq: 3.2, ph: 0.9, mat: femaleHairMat
        },
        // 3) 2 sợi tơi mảnh mặt ngoài bắt sáng ấm dịu tạo độ bay tự nhiên của mái phồng
        {
          pts: [surfPt(0.43, 1.02, 0.044), surfPt(0.12, 0.88, 0.054), surfPt(-0.34, 0.62, 0.048), surfPt(-0.88, 0.36, 0.040), surfPt(-1.30, -0.06, 0.030), [-0.246, -0.285, -0.062]],
          w: 0.028, th: 0.013, ax: -0.010, az: 0.005, fq: 2.6, ph: 0.3, mat: femaleHairHighlightMat
        },
        {
          pts: [surfPt(0.36, 0.88, 0.040), surfPt(-0.08, 0.64, 0.046), surfPt(-0.58, 0.42, 0.038), surfPt(-1.06, 0.14, 0.030), surfPt(-1.38, -0.24, 0.024), [-0.228, -0.340, -0.072]],
          w: 0.024, th: 0.012, ax: -0.012, az: 0.005, fq: 3.0, ph: 1.9, mat: femaleHairHighlightMat
        }
      ];
      sideSweptBangs.forEach((b) => addWavyHairRibbon(b.pts, b.w, b.th, b.ax, b.az, b.fq, b.ph, b.mat));

      // 3 dải tóc mỏng bên PHẢI đường ngôi (+X, phía bạn nam): để thoáng nhẹ góc trán trên-phải rồi vén gọn ra sau tai phải, không chạm vai bạn nam
      const rightPartStrands = [
        {
          pts: [surfPt(0.48, 1.02, 0.028), surfPt(0.84, 0.78, 0.030), surfPt(1.18, 0.36, 0.026), surfPt(1.38, -0.10, 0.022), [0.170, -0.245, -0.072]],
          w: 0.034, th: 0.014, ax: 0.008, az: 0.006, fq: 3.2, ph: 0.6, mat: femaleHairHighlightMat
        },
        {
          pts: [surfPt(0.50, 1.14, 0.028), surfPt(0.92, 0.84, 0.030), surfPt(1.28, 0.32, 0.026), surfPt(1.44, -0.18, 0.022), [0.174, -0.335, -0.092]],
          w: 0.040, th: 0.016, ax: 0.010, az: 0.008, fq: 3.4, ph: 1.8, mat: femaleHairMat
        },
        {
          pts: [surfPt(0.54, 0.90, 0.024), surfPt(0.98, 0.56, 0.026), surfPt(1.32, 0.08, 0.022), [0.168, -0.215, -0.082]],
          w: 0.032, th: 0.013, ax: 0.008, az: 0.006, fq: 3.0, ph: 2.7, mat: femaleHairInnerMat
        }
      ];
      rightPartStrands.forEach((r) => addWavyHairRibbon(r.pts, r.w, r.th, r.ax, r.az, r.fq, r.ph, r.mat));

      // D. 12 lọn sóng chữ S nhiều tầng so le phía bên TRÁI màn hình (local -X, phía bàn trà)
      // Tỏa đều từ thái dương -> sau tai -> gáy, rủ thẳng xuôi sát sau tay áo phồng trắng rồi xòe sóng 3-4 nhịp rõ rệt (tuyệt đối không tụ đuôi ngựa hay chụm nhọn)
      const leftLayeredWaves = [
        // Tầng trong (ngắn hơn, ôm sát sau vai áo phồng, xóa khe hở cổ-vai)
        { pts: [[-0.148, 0.065, 0.010], [-0.186, -0.065, -0.035], [-0.215, -0.215, -0.060], [-0.225, -0.365, -0.072]], w: 0.054, th: 0.020, ax: -0.032, az: 0.015, fq: 5.2, ph: 0.3, mat: femaleHairMat },
        { pts: [[-0.142, 0.050, -0.032], [-0.192, -0.095, -0.068], [-0.232, -0.255, -0.085], [-0.242, -0.415, -0.095]], w: 0.058, th: 0.022, ax: -0.036, az: 0.016, fq: 5.4, ph: 1.8, mat: femaleHairInnerMat },
        { pts: [[-0.128, 0.042, -0.078], [-0.188, -0.125, -0.112], [-0.220, -0.295, -0.125], [-0.215, -0.465, -0.132]], w: 0.062, th: 0.024, ax: -0.030, az: 0.014, fq: 5.0, ph: 3.1, mat: femaleHairInnerMat },

        // Tầng giữa (dài qua khuỷu tay, sóng chữ S đan xen tạo độ dày bồng bềnh)
        { pts: [[-0.155, 0.072, -0.008], [-0.218, -0.075, -0.048], [-0.268, -0.245, -0.068], [-0.282, -0.415, -0.080], [-0.265, -0.555, -0.092]], w: 0.060, th: 0.022, ax: -0.046, az: 0.018, fq: 5.8, ph: 0.7, mat: femaleHairHighlightMat },
        { pts: [[-0.152, 0.060, -0.045], [-0.228, -0.095, -0.082], [-0.285, -0.275, -0.098], [-0.298, -0.455, -0.108], [-0.275, -0.595, -0.115]], w: 0.064, th: 0.024, ax: -0.048, az: 0.018, fq: 5.6, ph: 2.1, mat: femaleHairMat },
        { pts: [[-0.145, 0.045, -0.088], [-0.225, -0.125, -0.122], [-0.275, -0.315, -0.135], [-0.285, -0.495, -0.142], [-0.258, -0.625, -0.145]], w: 0.066, th: 0.024, ax: -0.042, az: 0.016, fq: 5.4, ph: 3.6, mat: femaleHairInnerMat },
        { pts: [[-0.135, 0.032, -0.118], [-0.205, -0.145, -0.148], [-0.245, -0.335, -0.155], [-0.248, -0.525, -0.158], [-0.222, -0.645, -0.158]], w: 0.068, th: 0.025, ax: -0.038, az: 0.014, fq: 5.2, ph: 1.2, mat: femaleHairInnerMat },

        // Tầng rìa ngoài (dài nhất ngang eo, tạo đường biên scalloped 3-4 nhịp sóng chữ S rõ rệt giống ảnh mẫu, đuôi tách lọn so le không chụm 1 chóp)
        { pts: [[-0.162, 0.055, -0.022], [-0.245, -0.095, -0.058], [-0.315, -0.265, -0.074], [-0.345, -0.445, -0.088], [-0.330, -0.615, -0.098]], w: 0.058, th: 0.022, ax: -0.056, az: 0.020, fq: 6.2, ph: 0.1, mat: femaleHairHighlightMat },
        { pts: [[-0.158, 0.042, -0.058], [-0.252, -0.118, -0.092], [-0.328, -0.295, -0.108], [-0.355, -0.485, -0.118], [-0.322, -0.675, -0.125]], w: 0.062, th: 0.024, ax: -0.058, az: 0.020, fq: 6.0, ph: 1.6, mat: femaleHairMat },
        { pts: [[-0.150, 0.028, -0.092], [-0.248, -0.142, -0.124], [-0.318, -0.335, -0.136], [-0.338, -0.535, -0.142], [-0.295, -0.715, -0.146]], w: 0.060, th: 0.023, ax: -0.052, az: 0.018, fq: 5.8, ph: 2.9, mat: femaleHairHighlightMat },
        { pts: [[-0.165, 0.015, -0.042], [-0.262, -0.155, -0.080], [-0.338, -0.345, -0.098], [-0.362, -0.525, -0.110], [-0.345, -0.655, -0.118]], w: 0.052, th: 0.020, ax: -0.054, az: 0.018, fq: 6.4, ph: 4.1, mat: femaleHairMat },
        { pts: [[-0.112, 0.048, -0.128], [-0.165, -0.155, -0.158], [-0.188, -0.365, -0.164], [-0.182, -0.575, -0.164], [-0.165, -0.695, -0.160]], w: 0.066, th: 0.024, ax: -0.032, az: 0.012, fq: 5.0, ph: 0.9, mat: femaleHairInnerMat }
      ];
      leftLayeredWaves.forEach((l) => addWavyHairRibbon(l.pts, l.w, l.th, l.ax, l.az, l.fq, l.ph, l.mat));

      // E. 5 lọn sóng mảnh phía bên PHẢI màn hình (local +X, sát bạn nam): liên kết cân đối từ sau tai xuống sau vai/lưng, ép gọn x <= 0.192 để tuyệt đối KHÔNG chạm vai/tay áo bạn nam
      const rightLayeredWaves = [
        { pts: [[0.142, 0.062, -0.008], [0.168, -0.065, -0.052], [0.178, -0.215, -0.085], [0.172, -0.375, -0.102]], w: 0.048, th: 0.019, ax: 0.018, az: 0.012, fq: 5.2, ph: 0.5, mat: femaleHairHighlightMat },
        { pts: [[0.146, 0.048, -0.045], [0.176, -0.088, -0.092], [0.184, -0.255, -0.118], [0.176, -0.435, -0.132], [0.162, -0.565, -0.140]], w: 0.054, th: 0.021, ax: 0.020, az: 0.012, fq: 5.4, ph: 2.0, mat: femaleHairMat },
        { pts: [[0.138, 0.038, -0.088], [0.172, -0.115, -0.132], [0.178, -0.295, -0.148], [0.168, -0.485, -0.155], [0.152, -0.625, -0.158]], w: 0.058, th: 0.022, ax: 0.018, az: 0.012, fq: 5.0, ph: 3.4, mat: femaleHairInnerMat },
        { pts: [[0.105, 0.052, -0.122], [0.135, -0.135, -0.154], [0.142, -0.335, -0.162], [0.135, -0.535, -0.164], [0.122, -0.655, -0.162]], w: 0.064, th: 0.024, ax: 0.020, az: 0.012, fq: 5.2, ph: 1.3, mat: femaleHairMat },
        { pts: [[0.035, 0.058, -0.136], [0.045, -0.145, -0.164], [0.048, -0.355, -0.168], [0.042, -0.555, -0.166], [0.035, -0.670, -0.162]], w: 0.072, th: 0.026, ax: 0.022, az: 0.012, fq: 4.8, ph: 2.7, mat: femaleHairInnerMat }
      ];
      rightLayeredWaves.forEach((r) => addWavyHairRibbon(r.pts, r.w, r.th, r.ax, r.az, r.fq, r.ph, r.mat));
    } else {
      // Kiểu tóc Nam mới: Textured Crop / Modern Caesar tóc thẳng nâu espresso đậm + High-Mid Skin Fade (KHÔNG xoăn, KHÔNG râu)
      // 1) Lớp skin fade ôm sát toàn bộ đỉnh, thái dương, quanh tai & sau gáy (lấp kín 100% lỗi hở thái dương)
      const skinFadeCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.198, 28, 22),
        maleSkinFadeMat
      );
      skinFadeCap.rotation.y = -Math.PI / 2;
      skinFadeCap.scale.set(0.975, 1.132, 0.995);
      headGroup.add(skinFadeCap);

      // 2) Lớp đỉnh đầu ngắn thẳng ôm mượt liền mạch vào đường fade cao (chải đổ về trước, không tạo bậc nắp)
      const cropCrown = new THREE.Mesh(
        new THREE.SphereGeometry(0.200, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.42),
        maleHairMat
      );
      cropCrown.scale.set(1.005, 1.135, 1.025);
      cropCrown.position.set(0, 0.020, -0.004);
      cropCrown.rotation.x = -0.06;
      headGroup.add(cropCrown);

      // 3) Các cụm lọn tóc thẳng ngắn tỉa lớp dẹt mượt (textured forward-combed tufts, không xoăn, không cục khối)
      const cropTopTufts = [
        [-0.10, 0.214, -0.045, 0.078, 0.026, 0.12, 0.24, 0.16],
        [-0.03, 0.225, -0.055, 0.084, 0.028, 0.13, 0.22, 0.05],
        [0.04, 0.225, -0.045, 0.082, 0.026, 0.13, 0.22, -0.06],
        [0.10, 0.212, -0.035, 0.076, 0.026, 0.12, 0.25, -0.16],
        [-0.125, 0.186, 0.028, 0.068, 0.024, 0.11, 0.36, 0.24],
        [-0.05, 0.210, 0.042, 0.080, 0.026, 0.12, 0.34, 0.06],
        [0.02, 0.212, 0.046, 0.080, 0.026, 0.12, 0.34, -0.04],
        [0.09, 0.202, 0.036, 0.074, 0.025, 0.11, 0.36, -0.18],
        [0.128, 0.184, 0.024, 0.066, 0.024, 0.10, 0.38, -0.26],
        [-0.08, 0.196, -0.108, 0.082, 0.026, 0.11, -0.20, 0.14],
        [0.00, 0.202, -0.116, 0.088, 0.028, 0.11, -0.24, 0.00],
        [0.08, 0.196, -0.108, 0.082, 0.026, 0.11, -0.20, -0.14]
      ];
      cropTopTufts.forEach(([x, y, z, w, h, d, rx, rz]) => {
        const tuft = new THREE.Mesh(createBeveledBox(w, h, d, 0.010), maleHairMat);
        tuft.position.set(x, y, z);
        tuft.rotation.set(rx, 0, rz);
        headGroup.add(tuft);
      });

      // 4) Phần mái ngang tỉa lởm chởm (choppy straight Caesar fringe) ôm cong sát trán ngay trên lông mày
      const fringeSpecs = [
        { a: -0.70, len: 0.068, w: 0.034, yTop: 0.150 },
        { a: -0.54, len: 0.078, w: 0.036, yTop: 0.164 },
        { a: -0.38, len: 0.088, w: 0.038, yTop: 0.174 },
        { a: -0.22, len: 0.072, w: 0.036, yTop: 0.178 },
        { a: -0.07, len: 0.090, w: 0.038, yTop: 0.181 },
        { a:  0.08, len: 0.074, w: 0.036, yTop: 0.180 },
        { a:  0.23, len: 0.088, w: 0.038, yTop: 0.177 },
        { a:  0.39, len: 0.073, w: 0.036, yTop: 0.171 },
        { a:  0.55, len: 0.080, w: 0.036, yTop: 0.162 },
        { a:  0.70, len: 0.066, w: 0.034, yTop: 0.148 }
      ];
      fringeSpecs.forEach((f, idx) => {
        const rad = 0.184;
        const fx = Math.sin(f.a) * rad * 0.96;
        const fz = Math.cos(f.a) * rad * 0.98 + 0.004;
        const lock = new THREE.Mesh(createBeveledBox(f.w, f.len, 0.020, 0.007), maleHairMat);
        lock.position.set(fx, f.yTop - f.len * 0.42, fz);
        lock.rotation.y = f.a;
        lock.rotation.x = -0.34; // Ôm sát độ cong trán, không chìa ngang lơ lửng
        lock.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.05;
        headGroup.add(lock);
      });
    }

    // 5) Cánh tay giữ nguyên độ dày 1.0x, nâng vai theo đúng ΔtorsoH (+0.048 nữ / +0.051 nam)
    let poodleRef = null;
    let updatePetting = null;
    if (!isMale) {
      // Bé Teacup Poodle lông xù đa lớp trắng kem bơ ấm cuộn tròn ngủ gọn trên 2 đùi cô gái (tỷ lệ ~72% bản cũ -> ~0.28 thế giới)
      const poodle = createLapPoodle();
      poodle.group.scale.setScalar(0.91);
      poodle.group.position.set(-0.008, 0.236, 0.370);
      poodle.group.rotation.x = 0.03; // Nằm êm trên mặt váy xếp ly mới (0% vải xuyên bụng/shell bé)
      person.add(poodle.group);
      poodleRef = poodle;
      coupleDynamicMats.poodleMainMat = poodle.materials.poodleMainMat;
      coupleDynamicMats.poodleShadeMat = poodle.materials.poodleShadeMat;

      // 2 tay áo phồng trắng giữ nguyên 100%
      for (const s of [-1, 1]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.106, 16, 12), warmWhiteMat);
        puff.scale.set(0.96, 1.06, 0.98);
        puff.position.set(s * 0.232, 0.433, 0.015);
        upperBody.add(puff);
      }

      // Tay ngoài (bên TRÁI màn hình / local -X / tay phải cô gái): đặt khít êm lên lưng trên bé Teacup (0% khe hở, 0% gờ cổ tay)
      const petArmPivot = new THREE.Group();
      petArmPivot.position.set(-0.232, 0.392, 0.025);
      upperBody.add(petArmPivot);

      const petArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.000,  0.000, 0.000),
        new THREE.Vector3(-0.014, -0.156, 0.128),
        new THREE.Vector3( 0.070, -0.194, 0.264),
        new THREE.Vector3( 0.172, -0.196, 0.340)
      ]);
      petArmPivot.add(new THREE.Mesh(new THREE.TubeGeometry(petArmCurve, 20, 0.056, 14, false), skinMat));
      const petHand = new THREE.Mesh(new THREE.SphereGeometry(0.059, 16, 14), skinMat);
      petHand.scale.set(1.04, 0.96, 1.05);
      petHand.position.set(0.175, -0.196, 0.343);
      petArmPivot.add(petHand);

      // Tay trong (bên PHẢI màn hình / local +X / tay trái cô gái): ôm đỡ khít bên hông bé Teacup trên váy (0% gờ cổ tay)
      const supportArmPivot = new THREE.Group();
      supportArmPivot.position.set(0.232, 0.392, 0.025);
      upperBody.add(supportArmPivot);

      const supportArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.000,  0.000, 0.000),
        new THREE.Vector3(-0.018, -0.166, 0.124),
        new THREE.Vector3(-0.058, -0.242, 0.266),
        new THREE.Vector3(-0.096, -0.248, 0.354)
      ]);
      supportArmPivot.add(new THREE.Mesh(new THREE.TubeGeometry(supportArmCurve, 20, 0.056, 14, false), skinMat));
      const supportHand = new THREE.Mesh(new THREE.SphereGeometry(0.059, 16, 14), skinMat);
      supportHand.scale.set(0.98, 0.96, 1.06);
      supportHand.position.set(-0.098, -0.248, 0.357);
      supportArmPivot.add(supportHand);

      // Chuyển động vuốt ve êm sát mặt lông xù (biên độ gọn ±0.085 rad khớp lưng Teacup, đồng bộ nhịp thở)
      updatePetting = (elapsedSec, breathLiftY = 0) => {
        const stroke = Math.sin(elapsedSec * 1.9); // ~3.3s / nhịp vuốt qua lại êm ái
        petArmPivot.rotation.y = stroke * 0.085;
        const arcLift = (1.0 - stroke * stroke) * 0.010;
        petArmPivot.rotation.x = -(arcLift + breathLiftY * 1.15) * 1.8;
        petArmPivot.rotation.z = stroke * 0.016;

        // Tay trong đỡ êm bên hông (nhịp khẽ đồng bộ hơi thở)
        supportArmPivot.rotation.x = -breathLiftY * 1.25 + Math.sin(elapsedSec * 1.55) * 0.010;
      };
    } else {
      // Nam: giữ nguyên độ dày cánh tay 1.0x, nâng vai theo Δ_mTorso = +0.051 và đặt bàn tay phải êm lên mặt trên đùi mới
      const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.094, 14, 10), warmWhiteMat);
      rShoulder.position.set(0.258, 0.471, 0.015);
      upperBody.add(rShoulder);
      const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.090, 0.082, 0.155, 14), warmWhiteMat);
      rSleeve.position.set(0.285, 0.406, 0.032);
      rSleeve.rotation.z = 0.28;
      rSleeve.rotation.x = -0.28;
      upperBody.add(rSleeve);
      const rArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.285, 0.391, 0.045),
        new THREE.Vector3(0.308, 0.235, 0.125),
        new THREE.Vector3(0.245, 0.095, 0.250),
        new THREE.Vector3(0.168, 0.036, 0.340)
      ]);
      upperBody.add(new THREE.Mesh(new THREE.TubeGeometry(rArmCurve, 18, 0.068, 12, false), skinMat));
      const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), skinMat);
      rHand.scale.set(0.95, 0.85, 1.08);
      rHand.position.set(0.162, 0.030, 0.350);
      upperBody.add(rHand);

      // Tay trái (local -X, về phía vợ): nâng theo vai mới (+0.051), vòng êm sau vai vợ
      const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.090, 14, 10), warmWhiteMat);
      lShoulder.position.set(-0.255, 0.466, -0.01);
      upperBody.add(lShoulder);
      const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.078, 0.15, 14), warmWhiteMat);
      lSleeve.position.set(-0.285, 0.441, -0.045);
      lSleeve.rotation.z = -0.78;
      lSleeve.rotation.x = 0.16;
      upperBody.add(lSleeve);
      const lArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.30, 0.436, -0.06),
        new THREE.Vector3(-0.44, 0.426, -0.13),
        new THREE.Vector3(-0.56, 0.411, -0.15)
      ]);
      upperBody.add(new THREE.Mesh(new THREE.TubeGeometry(lArmCurve, 14, 0.064, 12, false), skinMat));
      const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.060, 10, 8), skinMat);
      lHand.position.set(-0.575, 0.406, -0.15);
      upperBody.add(lHand);
    }

    // Ngả nhẹ thân trên thoải mái vào vết lõm tựa lưng Cloud Sofa (giữ thẳng tự nhiên, không nghiêng chéo cứng)
    upperBody.rotation.x = -0.07;

    sofaCoupleAnim.push({
      person,
      upperBody,
      baseBodyY: upperBody.position.y,
      headGroup,
      baseHeadX: headGroup.rotation.x,
      baseHeadZ: headGroup.rotation.z,
      eyelids,
      poodle: poodleRef,
      updatePetting,
      breathPhase: isMale ? 0.0 : 1.85,
      blinkPeriod: isMale ? 4.4 : 3.8,
      blinkElapsed: isMale ? 1.8 : 2.2
    });
  };

  // Tỷ lệ chibi ~3.0 đầu, mông đặt êm trong lòng đệm và đầu gối vừa ôm qua mép trước đệm kem để bốt chunky lơ lửng sạch đẹp không xuyên đệm
  const coupleUniformScale = 0.86;
  const seatSitZ = -0.34;
  createStylizedPerson({
    isMale: false,
    scale: coupleUniformScale,
    localX: femaleSitLocalX,
    localZ: seatSitZ,
    bodyYawOffset: -0.02,
    seatSinkY: 0.064
  });
  createStylizedPerson({
    isMale: true,
    scale: coupleUniformScale * 1.023, // Nam cao hơn nữ nhẹ (~2.3%)
    localX: maleSitLocalX,
    localZ: seatSitZ - 0.005,
    bodyYawOffset: -0.06, // Chỉ hơi xoay nhẹ ~3.5° thân mật về phía vợ, giữ lưng thẳng tự nhiên
    seatSinkY: 0.068
  });


  return { sofaCoupleAnim, coupleDynamicMats };
}
