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

  // Helper dựng đôi bốt cổ cao xanh rêu đậm (cổ cao +30%, đế răng cưa đen, cổ len gập, dây + nơ, sao mặt ngoài)
  // outerSideSign: -1 hoặc +1 trong hệ tọa độ nhân vật để ngôi sao luôn nằm ở MẶT NGOÀI mỗi bàn chân
  const createMossCombatBoot = (outerSideSign) => {
    const boot = new THREE.Group();

    // 1) Đế đen răng cưa dày (gót khối + mũi đế + 7 khấc lug tread)
    const heelBlock = new THREE.Mesh(createBeveledBox(0.145, 0.095, 0.125, 0.014), soleBlackMat);
    heelBlock.position.set(0, 0.048, -0.085);
    boot.add(heelBlock);
    const midSole = new THREE.Mesh(createBeveledBox(0.142, 0.068, 0.34, 0.016), soleBlackMat);
    midSole.position.set(0, 0.068, 0.045);
    boot.add(midSole);
    for (let i = 0; i < 7; i++) {
      const lugZ = -0.12 + i * 0.055;
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.032, 0.032), soleBlackMat);
      lug.position.set(0, 0.016, lugZ);
      boot.add(lug);
    }

    // 2) Thân giày da xanh rêu đậm + mũi tròn khỏe khoắn + cổ ống cao giữa bắp chân (+30%)
    const vamp = new THREE.Mesh(createBeveledBox(0.142, 0.125, 0.25, 0.032), bootLeatherMat);
    vamp.position.set(0, 0.145, 0.03);
    boot.add(vamp);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), bootLeatherMat);
    toeCap.scale.set(1.0, 0.82, 1.38);
    toeCap.position.set(0, 0.142, 0.148);
    boot.add(toeCap);

    const shaftProfile = [
      new THREE.Vector2(0.066, 0.12),
      new THREE.Vector2(0.072, 0.24),
      new THREE.Vector2(0.076, 0.38),
      new THREE.Vector2(0.082, 0.49)
    ];
    const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftProfile, 18), bootLeatherMat);
    shaft.position.set(0, 0, -0.055);
    boot.add(shaft);

    // 3) Cổ len dệt xương cá gập dày (SAGE_GRAY) ở đỉnh ống bốt (y = 0.44 -> 0.56)
    const cuffProfile = [
      new THREE.Vector2(0.075, 0.43),
      new THREE.Vector2(0.095, 0.445),
      new THREE.Vector2(0.098, 0.51),
      new THREE.Vector2(0.093, 0.555),
      new THREE.Vector2(0.074, 0.56),
      new THREE.Vector2(0.068, 0.49)
    ];
    const knitCuff = new THREE.Mesh(new THREE.LatheGeometry(cuffProfile, 22), bootKnitMat);
    knitCuff.position.set(0, 0, -0.055);
    boot.add(knitCuff);

    // 4) Quai kéo sau gót (pull tab) nhô nhẹ phía sau cổ bốt
    const pullTab = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 12), bootLeatherMat);
    pullTab.rotation.y = Math.PI / 2;
    pullTab.position.set(0, 0.565, -0.145);
    boot.add(pullTab);

    // 5) 4 cặp khuy kim loại + dây đan chéo + nơ buộc SAGE_GRAY ở mặt trước
    const laceYs = [0.22, 0.275, 0.33, 0.385];
    for (let i = 0; i < laceYs.length; i++) {
      const ly = laceYs[i];
      const lz = 0.036 - i * 0.006;
      for (const sx of [-0.038, 0.038]) {
        const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.003, 6, 10), eyeletMetalMat);
        eyelet.position.set(sx, ly, lz);
        boot.add(eyelet);
      }
      if (i < laceYs.length - 1) {
        const nextY = laceYs[i + 1];
        const nextZ = 0.036 - (i + 1) * 0.006;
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
    const laceBowY = 0.415;
    const laceBowZ = 0.025;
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

    // 6) Ngôi sao 5 cánh SAGE_GRAY gắn sát mặt HÔNG NGOÀI của bốt (dưới cổ len gập)
    const starMesh = new THREE.Mesh(bootStarGeo, sageMat);
    starMesh.rotation.y = outerSideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    starMesh.position.set(outerSideSign * 0.081, 0.355, -0.058);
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

    const worldPos = new THREE.Vector3(localX, seatTopY + 0.9, sofa.position.z + localZ);
    const yawToTree = Math.atan2(treeTargetWorld.x - worldPos.x, treeTargetWorld.z - worldPos.z);
    person.rotation.y = Math.PI + bodyYawOffset;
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

      // Gấu quần xắn gọn ngay trên cổ len bốt (chỉ dành cho Nam)
      if (isMale) {
        const pantCuff = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.018, 8, 16), mossClothMat);
        pantCuff.rotation.x = Math.PI / 2;
        pantCuff.position.set(lx, 0.095 - calfH + 0.028, kneeZ + 0.020);
        person.add(pantCuff);
      }

      // Đôi bốt cổ cao chunky chibi giữ nguyên kích thước 1.0x, hạ xuống theo đúng ΔshinLen = 0.022 (-0.42 -> -0.442)
      const boot = createMossCombatBoot(s);
      boot.scale.set(1.24, 0.84, 1.16);
      boot.position.set(lx, -0.442, kneeZ + 0.075);
      boot.rotation.y = s * (isMale ? 0.09 : 0.06);
      person.add(boot);
    }

    // Chân váy xếp ly ngắn chibi cho tư thế ngồi (che mượt ~58% đùi trên, khóa clearance cứng >= +0.020 ngoài 2 ống đùi -> 0% da xuyên váy)
    if (!isMale) {
      const waistBand = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.198, 0.068, 24), mossClothMat);
      waistBand.scale.set(1.14, 1, 0.92);
      waistBand.position.set(0, 0.205, -0.02);
      person.add(waistBand);

      const skirtSegs = 64;
      const skirtRings = 16;
      const targetFrontZ = kneeZ * 0.58; // Che mượt ~58% đùi trên (ngắn chibi, lộ rõ gối & bốt)
      const sPos = [];
      const sIdx = [];
      for (let r = 0; r <= skirtRings; r++) {
        const v = r / skirtRings;
        for (let k = 0; k <= skirtSegs; k++) {
          const a = (k / skirtSegs) * Math.PI * 2;
          const cosA = Math.cos(a);
          const sinA = Math.sin(a);
          const frontFactor = Math.max(0, cosA);
          const sideFactor = Math.abs(sinA);
          const pleat = Math.sin(a * 20) * 0.014 * Math.pow(v, 0.72);

          // Mở rộng bề ngang ôm trọn 2 đùi chibi dày (đùi ngoài tới |x| ≈ 0.237) và xòe nhẹ kiểu váy xếp ly học sinh
          const radX = 0.196 + v * (0.145 + 0.025 * frontFactor) + pleat;
          const frontZ = 0.14 + v * (targetFrontZ - 0.14);
          const backZ = -0.175 - v * 0.030;
          let sx = sinA * radX;
          let sz = (cosA >= 0 ? cosA * frontZ : cosA * (-backZ)) + cosA * pleat * 0.45 - 0.015;

          // Đường cong vòm ôm phía trên 2 đùi dày phía trước (cao hơn mặt đùi 0.217), hai bên/sau rủ êm sát đệm
          const frontCurveY = 0.242 - v * 0.012 - Math.pow(Math.max(0, (v - 0.72) / 0.28), 1.5) * 0.018;
          const sideBackY = 0.215 - v * 0.175;
          let sy = sideBackY + Math.pow(frontFactor, 1.15) * (frontCurveY - sideBackY)
            + pleat * 0.26 * frontFactor
            + sideFactor * 0.008 * v;

          // Khóa clearance cứng >= +0.020 bên ngoài mặt da của CẢ 2 ống đùi trái/phải (x = ±legSpread, y = 0.095)
          if (sz > -0.06 && sz < kneeZ + 0.05) {
            const tZ = THREE.MathUtils.clamp(sz / kneeZ, 0, 1);
            const thighR = THREE.MathUtils.lerp(0.122, 0.100, tZ);
            const minClearR = thighR + 0.022;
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
    const relHeadYaw = THREE.MathUtils.clamp(yawToTree - person.rotation.y, -0.30, 0.30);
    headGroup.rotation.y = relHeadYaw;
    headGroup.rotation.x = -0.04;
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
      // Bé Toy/Teacup Poodle lông trắng kem ấm cuộn tròn ngủ yên bình trên 2 đùi cô gái (đầu bên trái -X, lưng/đuôi bên phải +X)
      const poodle = createLapPoodle();
      poodle.group.position.set(-0.010, 0.222, 0.375);
      poodle.group.rotation.x = 0.04; // Hơi nghiêng nhẹ theo độ dốc tự nhiên của 2 đùi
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

      // Tay ngoài (bên TRÁI màn hình / local -X / tay phải cô gái): đặt lên vùng đầu–lưng trên bé Poodle và vuốt ve nhẹ qua lại liên tục
      const petArmPivot = new THREE.Group();
      petArmPivot.position.set(-0.232, 0.392, 0.025);
      upperBody.add(petArmPivot);

      const petArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.000,  0.000, 0.000),
        new THREE.Vector3(-0.018, -0.145, 0.130),
        new THREE.Vector3( 0.072, -0.182, 0.266),
        new THREE.Vector3( 0.182, -0.176, 0.340)
      ]);
      petArmPivot.add(new THREE.Mesh(new THREE.TubeGeometry(petArmCurve, 18, 0.058, 12, false), skinMat));
      const petHand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), skinMat);
      petHand.scale.set(1.06, 0.80, 1.06);
      petHand.position.set(0.184, -0.176, 0.342);
      petArmPivot.add(petHand);

      // Tay trong (bên PHẢI màn hình / local +X / tay trái cô gái): khép gọn tránh bạn nam, đỡ/ôm nhẹ bên hông–mông bé Poodle trên đùi
      const supportArmPivot = new THREE.Group();
      supportArmPivot.position.set(0.232, 0.392, 0.025);
      upperBody.add(supportArmPivot);

      const supportArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.000,  0.000, 0.000),
        new THREE.Vector3(-0.008, -0.152, 0.125),
        new THREE.Vector3(-0.028, -0.228, 0.258),
        new THREE.Vector3(-0.048, -0.226, 0.344)
      ]);
      supportArmPivot.add(new THREE.Mesh(new THREE.TubeGeometry(supportArmCurve, 18, 0.058, 12, false), skinMat));
      const supportHand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), skinMat);
      supportHand.scale.set(0.96, 0.86, 1.06);
      supportHand.position.set(-0.048, -0.226, 0.346);
      supportArmPivot.add(supportHand);

      // Chuyển động vuốt ve êm sát mặt lông (nâng đồng bộ theo cung lưng + nhịp thở của bé để tuyệt đối không đâm xuyên lông)
      updatePetting = (elapsedSec, breathLiftY = 0) => {
        const stroke = Math.sin(elapsedSec * 1.9); // ~3.3s / nhịp vuốt qua lại êm ái
        petArmPivot.rotation.y = stroke * 0.115;   // Lướt qua lại ~±0.042 dọc vùng lưng trên – gần đầu bé
        const arcLift = (1.0 - stroke * stroke) * 0.015;
        petArmPivot.rotation.x = -(arcLift + breathLiftY * 1.15) * 2.1;
        petArmPivot.rotation.z = stroke * 0.024;

        // Tay trong đỡ êm bên hông (nhịp khẽ đồng bộ hơi thở)
        supportArmPivot.rotation.x = -breathLiftY * 1.3 + Math.sin(elapsedSec * 1.55) * 0.012;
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
    bodyYawOffset: -0.04,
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
