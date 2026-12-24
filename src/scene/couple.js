import * as THREE from 'three';
import { CONFIG } from '../config.js?v=perf-lite-1';
import { createSeededRandom } from '../utils/math.js';
import { createLapPoodle } from './poodle.js?v=perf-lite-1';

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
  fHairTexCanvas.width = 256;
  fHairTexCanvas.height = 256;
  const fhCtx = fHairTexCanvas.getContext('2d');
  fhCtx.scale(0.5, 0.5);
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
  maleHairTexCanvas.width = 256;
  maleHairTexCanvas.height = 256;
  const mhCtx = maleHairTexCanvas.getContext('2d');
  mhCtx.scale(0.5, 0.5);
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
      const fHeadHalfH = fHeadR * fScaleY; // 0.1786
      // Hàm biến dạng đối xứng dùng chung cho headMesh, faceDecalMesh và lớp tóc ôm sát sọ
      // Giữ nguyên 1.000 bề rộng trán & ngang mắt (ny >= -0.08); thu hẹp mượt xuống má dưới -> hàm -> cằm về 0.930 (V-line mềm ~7.0%)
      const taperCheekX = (localY) => {
        const ny = THREE.MathUtils.clamp(localY / fHeadHalfH, -1, 1);
        const tLower = THREE.MathUtils.smoothstep(-ny, 0.08, 0.92);
        return 1.0 - 0.070 * tLower;
      };
      // Hàm bề mặt giải tích chung cho cả hộp sọ, faceDecalMesh và lớp tóc ôm sát sọ (khóa nguyên Y và Z)
      evalFemaleHeadSurf = (azim, elev, pushOut = 0) => {
        const cosE = Math.cos(elev);
        const sinE = Math.sin(elev);
        const ny = sinE; // -1 (cằm) .. +1 (đỉnh đầu)
        const cheekBulge = Math.exp(-Math.pow((ny + 0.25) / 0.34, 2));
        const chinTaper = ny < -0.60 ? 1 - ((-0.60 - ny) / 0.40) * 0.16 : 1.0;
        const sideExpand = (1.0 + 0.068 * cheekBulge) * chinTaper;
        const frontExpand = Math.cos(azim) > 0 ? (1.0 + 0.028 * cheekBulge) : 1.0;

        const ry = sinE * fHeadR * fScaleY;
        const vLineX = taperCheekX(ry);
        const rx = Math.sin(azim) * cosE * fHeadR * fScaleX * sideExpand * vLineX;
        const rz = Math.cos(azim) * cosE * fHeadR * fScaleZ * frontExpand;
        if (pushOut === 0) return new THREE.Vector3(rx, ry, rz);
        const effScaleX = fScaleX * vLineX;
        const dir = new THREE.Vector3(rx / (effScaleX * effScaleX), ry / (fScaleY * fScaleY), rz / (fScaleZ * fScaleZ)).normalize();
        return new THREE.Vector3(rx + dir.x * pushOut, ry + dir.y * pushOut, rz + dir.z * pushOut);
      };

      const headGeo = new THREE.SphereGeometry(fHeadR, 40, 32);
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
        // Khép nhẹ mép trên ôm khít viền hàm/cằm V-line mới (~6-7%)
        const xMin = THREE.MathUtils.lerp(-0.144, -0.305, Math.pow(tv, 0.78));
        const xMax = THREE.MathUtils.lerp(0.138, 0.180, Math.pow(tv, 0.75));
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
          pts: [surfPt(0.42, 0.92, 0.028), surfPt(0.12, 0.78, 0.032), surfPt(-0.36, 0.56, 0.030), surfPt(-0.88, 0.34, 0.028), surfPt(-1.32, -0.05, 0.024), [-0.205, -0.225, -0.055]],
          w: 0.044, th: 0.015, ax: -0.008, az: 0.005, fq: 2.2, ph: 0.2, mat: femaleHairInnerMat
        },
        {
          pts: [surfPt(0.36, 0.80, 0.026), surfPt(-0.02, 0.60, 0.030), surfPt(-0.48, 0.42, 0.028), surfPt(-0.98, 0.22, 0.026), surfPt(-1.36, -0.18, 0.022), [-0.208, -0.295, -0.068]],
          w: 0.042, th: 0.014, ax: -0.010, az: 0.005, fq: 2.4, ph: 1.1, mat: femaleHairInnerMat
        },
        // 2) Lớp mái chính phồng chân tóc vươn cong mềm từ đường ngôi lệch +0.44 đổ vát chéo qua trán sang thái dương trái
        {
          pts: [surfPt(0.44, 1.06, 0.036), surfPt(0.18, 0.94, 0.048), surfPt(-0.28, 0.68, 0.044), surfPt(-0.82, 0.42, 0.038), surfPt(-1.26, 0.02, 0.030), [-0.222, -0.255, -0.058]],
          w: 0.048, th: 0.019, ax: -0.012, az: 0.006, fq: 2.6, ph: 0.5, mat: femaleHairMat
        },
        {
          pts: [surfPt(0.42, 0.96, 0.036), surfPt(0.08, 0.80, 0.046), surfPt(-0.38, 0.54, 0.040), surfPt(-0.90, 0.30, 0.034), surfPt(-1.32, -0.10, 0.026), [-0.232, -0.325, -0.068]],
          w: 0.046, th: 0.018, ax: -0.014, az: 0.006, fq: 2.8, ph: 1.5, mat: femaleHairMat
        },
        {
          pts: [surfPt(0.38, 0.86, 0.034), surfPt(-0.04, 0.66, 0.042), surfPt(-0.52, 0.44, 0.036), surfPt(-1.02, 0.18, 0.030), surfPt(-1.38, -0.22, 0.024), [-0.225, -0.365, -0.078]],
          w: 0.040, th: 0.016, ax: -0.012, az: 0.006, fq: 3.0, ph: 2.4, mat: femaleHairMat
        },
        {
          pts: [surfPt(0.46, 1.18, 0.034), surfPt(0.12, 1.06, 0.046), surfPt(-0.42, 0.78, 0.042), surfPt(-0.98, 0.44, 0.036), surfPt(-1.36, -0.02, 0.028), [-0.248, -0.345, -0.082]],
          w: 0.050, th: 0.019, ax: -0.016, az: 0.008, fq: 3.2, ph: 0.9, mat: femaleHairMat
        },
        // 3) 2 sợi tơi mảnh mặt ngoài bắt sáng ấm dịu tạo độ bay tự nhiên của mái phồng
        {
          pts: [surfPt(0.43, 1.02, 0.044), surfPt(0.12, 0.88, 0.054), surfPt(-0.34, 0.62, 0.048), surfPt(-0.88, 0.36, 0.040), surfPt(-1.30, -0.06, 0.030), [-0.236, -0.285, -0.062]],
          w: 0.028, th: 0.013, ax: -0.010, az: 0.005, fq: 2.6, ph: 0.3, mat: femaleHairHighlightMat
        },
        {
          pts: [surfPt(0.36, 0.88, 0.040), surfPt(-0.08, 0.64, 0.046), surfPt(-0.58, 0.42, 0.038), surfPt(-1.06, 0.14, 0.030), surfPt(-1.38, -0.24, 0.024), [-0.218, -0.340, -0.072]],
          w: 0.024, th: 0.012, ax: -0.012, az: 0.005, fq: 3.0, ph: 1.9, mat: femaleHairHighlightMat
        }
      ];
      sideSweptBangs.forEach((b) => addWavyHairRibbon(b.pts, b.w, b.th, b.ax, b.az, b.fq, b.ph, b.mat));

      // 3 dải tóc mỏng bên PHẢI đường ngôi (+X, phía bạn nam): để thoáng nhẹ góc trán trên-phải rồi vén gọn ra sau tai phải, không chạm vai bạn nam
      const rightPartStrands = [
        {
          pts: [surfPt(0.48, 1.02, 0.028), surfPt(0.84, 0.78, 0.030), surfPt(1.18, 0.36, 0.026), surfPt(1.38, -0.10, 0.022), [0.161, -0.245, -0.072]],
          w: 0.034, th: 0.014, ax: 0.008, az: 0.006, fq: 3.2, ph: 0.6, mat: femaleHairHighlightMat
        },
        {
          pts: [surfPt(0.50, 1.14, 0.028), surfPt(0.92, 0.84, 0.030), surfPt(1.28, 0.32, 0.026), surfPt(1.44, -0.18, 0.022), [0.165, -0.335, -0.092]],
          w: 0.040, th: 0.016, ax: 0.010, az: 0.008, fq: 3.4, ph: 1.8, mat: femaleHairMat
        },
        {
          pts: [surfPt(0.54, 0.90, 0.024), surfPt(0.98, 0.56, 0.026), surfPt(1.32, 0.08, 0.022), [0.159, -0.215, -0.082]],
          w: 0.032, th: 0.013, ax: 0.008, az: 0.006, fq: 3.0, ph: 2.7, mat: femaleHairInnerMat
        }
      ];
      rightPartStrands.forEach((r) => addWavyHairRibbon(r.pts, r.w, r.th, r.ax, r.az, r.fq, r.ph, r.mat));

      // D. 12 lọn sóng chữ S nhiều tầng so le phía bên TRÁI màn hình (local -X, phía bàn trà)
      // Tỏa đều từ thái dương -> sau tai -> gáy, rủ thẳng xuôi sát sau tay áo phồng trắng rồi xòe sóng 3-4 nhịp rõ rệt (tuyệt đối không tụ đuôi ngựa hay chụm nhọn)
      const leftLayeredWaves = [
        // Tầng trong (ngắn hơn, ôm sát sau vai áo phồng & má dưới V-line, xóa khe hở cổ-vai)
        { pts: [[-0.138, 0.065, 0.010], [-0.176, -0.065, -0.035], [-0.215, -0.215, -0.060], [-0.225, -0.365, -0.072]], w: 0.054, th: 0.020, ax: -0.032, az: 0.015, fq: 5.2, ph: 0.3, mat: femaleHairMat },
        { pts: [[-0.132, 0.050, -0.032], [-0.182, -0.095, -0.068], [-0.232, -0.255, -0.085], [-0.242, -0.415, -0.095]], w: 0.058, th: 0.022, ax: -0.036, az: 0.016, fq: 5.4, ph: 1.8, mat: femaleHairInnerMat },
        { pts: [[-0.118, 0.042, -0.078], [-0.178, -0.125, -0.112], [-0.220, -0.295, -0.125], [-0.215, -0.465, -0.132]], w: 0.062, th: 0.024, ax: -0.030, az: 0.014, fq: 5.0, ph: 3.1, mat: femaleHairInnerMat },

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
        { pts: [[0.133, 0.062, -0.008], [0.159, -0.065, -0.052], [0.178, -0.215, -0.085], [0.172, -0.375, -0.102]], w: 0.048, th: 0.019, ax: 0.018, az: 0.012, fq: 5.2, ph: 0.5, mat: femaleHairHighlightMat },
        { pts: [[0.137, 0.048, -0.045], [0.167, -0.088, -0.092], [0.184, -0.255, -0.118], [0.176, -0.435, -0.132], [0.162, -0.565, -0.140]], w: 0.054, th: 0.021, ax: 0.020, az: 0.012, fq: 5.4, ph: 2.0, mat: femaleHairMat },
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
