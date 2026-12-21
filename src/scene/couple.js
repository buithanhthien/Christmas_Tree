import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { createSeededRandom } from '../utils/math.js';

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

    // 1) Hông tròn + Đùi ngắn mũm mĩm (+1.65x dày) + Cẳng chân ngắn mũm mĩm (-48% dài) + Bốt chunky chibi lơ lửng ngay trước mặt đệm kem (không xuyên đệm)
    const kneeZ = isMale ? 0.57 : 0.55; // Vừa vặn ôm qua mép trước đệm (-0.79) để cẳng chân & bốt rủ hoàn toàn bên ngoài mặt trước đệm
    const legSpread = isMale ? 0.145 : 0.115;

    const hipMat = mossClothMat;
    const pelvis = new THREE.Mesh(
      new THREE.SphereGeometry(isMale ? 0.215 : 0.210, 18, 14),
      hipMat
    );
    pelvis.scale.set(isMale ? 1.18 : 1.20, 0.56, 0.95);
    pelvis.position.set(0, 0.095, -0.02);
    person.add(pelvis);

    // Đùi mũm mĩm (bán kính tăng ~1.65x so với bản mảnh cũ)
    const thighProfile = [
      new THREE.Vector2(isMale ? 0.132 : 0.122, 0),
      new THREE.Vector2(isMale ? 0.124 : 0.114, kneeZ * 0.5),
      new THREE.Vector2(isMale ? 0.108 : 0.100, kneeZ)
    ];
    const thighGeo = new THREE.LatheGeometry(thighProfile, 16);
    thighGeo.rotateX(Math.PI / 2);

    // Cẳng chân ngắn mũm mĩm (calfH = 0.22, rút ngắn ~48% so với cũ)
    const calfH = 0.22;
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

      // Đôi bốt cổ cao chunky chibi (~1.2x bề ngang ôm khít cổ chân dày mới, đế lơ lửng ngang nửa dưới mặt trước đệm kem)
      const boot = createMossCombatBoot(s);
      boot.scale.set(1.24, 0.84, 1.16);
      boot.position.set(lx, -0.42, kneeZ + 0.075);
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

    // 2) Thân trên chibi gọn đầy đặn (rút ngắn ~33% so với cũ, torsoH = 0.48 nữ / 0.51 nam)
    const upperBody = new THREE.Group();
    upperBody.position.set(0, 0.17, -0.02);
    person.add(upperBody);

    if (!isMale) {
      // Thân nữ chibi gọn bầu mềm + áo trắng ôm eo
      const fTorsoProf = [
        new THREE.Vector2(0.162, 0.0),
        new THREE.Vector2(0.148, 0.12),
        new THREE.Vector2(0.186, 0.25),
        new THREE.Vector2(0.202, 0.34),
        new THREE.Vector2(0.174, 0.43),
        new THREE.Vector2(0.086, 0.48)  // cổ áo (torsoH = 0.48)
      ];
      const fTorso = new THREE.Mesh(new THREE.LatheGeometry(fTorsoProf, 24), warmWhiteMat);
      fTorso.scale.set(1.12, 1.0, 0.92);
      upperBody.add(fTorso);

      // Nơ ruy-băng 3D ĐẶC KHỐI màu #722F37 bám sát cổ áo mới
      const bowGroup = new THREE.Group();
      bowGroup.position.set(0, 0.466, 0.118);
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

      // Họa tiết nơ hình trái tim 3D màu đỏ đô #722F37 giữa ngực áo trắng (to hơn bản cũ +4%: ~0.099 × 0.057 × 0.015, giữ nguyên nơ cổ lớn)
      const chestEmb = new THREE.Group();
      chestEmb.position.set(0, 0.368, 0.194);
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
      // Thân nam chibi gọn đầy đặn (torsoH = 0.51, vai rộng mềm dễ thương)
      const mTorsoProf = [
        new THREE.Vector2(0.182, 0.0),
        new THREE.Vector2(0.180, 0.12),
        new THREE.Vector2(0.222, 0.28),
        new THREE.Vector2(0.244, 0.41),
        new THREE.Vector2(0.208, 0.48),
        new THREE.Vector2(0.098, 0.51)
      ];
      const mTorso = new THREE.Mesh(new THREE.LatheGeometry(mTorsoProf, 24), warmWhiteMat);
      mTorso.scale.set(1.18, 1.0, 0.84);
      upperBody.add(mTorso);

      // Cổ áo bẻ + nẹp nút gọn trên thân mới
      for (const s of [-1, 1]) {
        const collarFlap = new THREE.Mesh(createBeveledBox(0.072, 0.045, 0.015, 0.005), warmWhiteMat);
        collarFlap.position.set(s * 0.054, 0.494, 0.112);
        collarFlap.rotation.z = s * 0.34;
        collarFlap.rotation.x = -0.18;
        upperBody.add(collarFlap);
      }
      const placket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.012), warmWhiteMat);
      placket.position.set(0, 0.40, 0.194);
      upperBody.add(placket);

      // Khăn len quàng cổ mùa đông màu đỏ đô #722F37 căn khớp hoàn toàn theo thân áo ngắn chibi mới
      const scarfGroup = new THREE.Group();

      const evalMaleChestFrontZ = (yVal, xVal = 0) => {
        const yClamped = THREE.MathUtils.clamp(yVal, 0.12, 0.51);
        let r = 0.222;
        if (yClamped <= 0.28) {
          r = THREE.MathUtils.lerp(0.180, 0.222, (yClamped - 0.12) / (0.28 - 0.12));
        } else if (yClamped <= 0.41) {
          r = THREE.MathUtils.lerp(0.222, 0.244, (yClamped - 0.28) / (0.41 - 0.28));
        } else if (yClamped <= 0.48) {
          r = THREE.MathUtils.lerp(0.244, 0.208, (yClamped - 0.41) / (0.48 - 0.41));
        } else {
          r = THREE.MathUtils.lerp(0.208, 0.098, (yClamped - 0.48) / (0.51 - 0.48));
        }
        const rx = r * 1.18;
        const rz = r * 0.84;
        const nx = THREE.MathUtils.clamp(xVal / Math.max(rx, 0.001), -0.92, 0.92);
        const torsoZ = rz * Math.sqrt(Math.max(0.05, 1 - nx * nx));
        const placketZ = (yClamped >= 0.32 && yClamped <= 0.48 && Math.abs(xVal) < 0.026) ? 0.201 : 0;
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

      const mainWrap = buildNeckWrapRing(0.502, 0.124, 0.114, 0.036, 0.033, 0.026);
      scarfGroup.add(mainWrap);
      const lowerFold = buildNeckWrapRing(0.478, 0.134, 0.124, 0.028, 0.024, 0.034, 40, 12);
      lowerFold.rotation.z = -0.04;
      scarfGroup.add(lowerFold);

      const knotGeo = new THREE.SphereGeometry(0.046, 18, 14);
      const scarfKnot = new THREE.Mesh(knotGeo, maleScarfMat);
      scarfKnot.scale.set(1.26, 0.84, 0.66);
      scarfKnot.position.set(0.004, 0.472, 0.156);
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

      // 2 vạt khăn ngắn gọn theo thân áo chibi (chừa thoáng thân áo trắng phía dưới, không chạm thắt lưng)
      const underTail = buildCurvedScarfTail({
        width: 0.068,
        length: 0.145,
        thickness: 0.014,
        topY: 0.474,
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
        topY: 0.478,
        topX: 0.014,
        bottomX: 0.038,
        zClearance: 0.023,
        waveAmp: 0.004
      });
      scarfGroup.add(frontTail);

      upperBody.add(scarfGroup);
    }

    // 3) Cổ ngắn mập (-45% dài, +1.3x dày) & Đầu to tròn chibi (~1.26x so với thân mới)
    const neckLen = isMale ? 0.084 : 0.088;
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(isMale ? 0.080 : 0.064, isMale ? 0.088 : 0.072, neckLen, 16),
      skinMat
    );
    neck.position.set(0, (isMale ? 0.51 : 0.48) + neckLen * 0.36, 0.01);
    upperBody.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, (isMale ? 0.728 : 0.678), 0.018);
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

    // 4) Tóc chi tiết mượt (Nữ: giữ nguyên họ màu nâu sẫm hiện tại, mái rẽ thoáng mềm có độ phồng chân tóc, lớp backSheet kín sau cổ/vai & 17 lọn sóng chữ S so le nhiều tầng; Nam: giữ nguyên)
    if (!isMale) {
      // Sắc độ highlight rất nhẹ trong cùng họ màu nâu sẫm để bắt sáng vào gờ sóng chữ S (không đổi sang nâu đỏ sáng)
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

    // 5) Cánh tay ngắn mũm mĩm mượt mà (KHÔNG khớp bi rời rạc; Nữ ôm ly ca cao trước ngực; Nam đặt tay phải mềm lên đùi/gối)
    let mugSteamRef = null;
    if (!isMale) {
      for (const s of [-1, 1]) {
        // Tay áo phồng tròn trắng mềm ở vai chibi
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.106, 16, 12), warmWhiteMat);
        puff.scale.set(0.96, 1.06, 0.98);
        puff.position.set(s * 0.232, 0.385, 0.015);
        upperBody.add(puff);

        // Cánh tay ngắn mũm mĩm (+52% bán kính, -32% dài) đưa ra ôm ly ca cao gần ngực
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.232, 0.34, 0.025),
          new THREE.Vector3(s * 0.220, 0.225, 0.11),
          new THREE.Vector3(s * 0.142, 0.188, 0.22),
          new THREE.Vector3(s * 0.082, 0.208, 0.275)
        ]);
        upperBody.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 18, 0.062, 12, false), skinMat));
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), skinMat);
        hand.scale.set(0.94, 0.94, 1.08);
        hand.position.set(s * 0.076, 0.210, 0.285);
        upperBody.add(hand);
      }

      // Ly gốm đỏ đất ca cao nóng (#8c4c3f) + marshmallow + hơi nước cục bộ siêu mờ
      const mugGroup = new THREE.Group();
      mugGroup.position.set(0, 0.218, 0.298);
      mugGroup.scale.setScalar(1.06);
      upperBody.add(mugGroup);
      const wifeMugMat = new THREE.MeshStandardMaterial({
        color: '#8c4c3f',
        emissive: '#3a1812',
        emissiveIntensity: 0.18,
        roughness: 0.46,
        metalness: 0.04
      });
      mugGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.122, 18), wifeMugMat));
      const mugH = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.010, 6, 12), wifeMugMat);
      mugH.position.set(0.068, 0, 0);
      mugGroup.add(mugH);
      const cocoaTop = new THREE.Mesh(
        new THREE.CircleGeometry(0.058, 14),
        new THREE.MeshStandardMaterial({ color: '#3b1c12', roughness: 0.28 })
      );
      cocoaTop.rotation.x = -Math.PI / 2;
      cocoaTop.position.y = 0.050;
      mugGroup.add(cocoaTop);
      const marshMat = new THREE.MeshStandardMaterial({ color: '#efe5d4', roughness: 0.85 });
      for (const [mx, mz] of [[-0.018, 0.01], [0.018, -0.012], [0.002, 0.022]]) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.014, 8), marshMat);
        m.position.set(mx, 0.056, mz);
        mugGroup.add(m);
      }
      const wifeSteam = new THREE.Group();
      wifeSteam.position.set(0, 0.070, 0);
      mugGroup.add(wifeSteam);
      const wifeSteamMat = new THREE.MeshBasicMaterial({
        color: '#fff2de',
        transparent: true,
        opacity: 0.12,
        depthWrite: false
      });
      for (const sx of [-0.018, 0.018]) {
        const sc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx, 0, 0),
          new THREE.Vector3(sx + 0.012, 0.055, 0),
          new THREE.Vector3(sx - 0.010, 0.11, 0),
          new THREE.Vector3(sx + 0.008, 0.165, 0)
        ]);
        wifeSteam.add(new THREE.Mesh(new THREE.TubeGeometry(sc, 8, 0.0045, 5, false), wifeSteamMat));
      }
      mugSteamRef = wifeSteam;
    } else {
      // Nam: tay áo ngắn mũm mĩm + cánh tay bo nối mượt (KHÔNG còn khớp bi khuỷu tay lồi cứng)
      // Tay phải (local +X, phía bên phải màn hình): gập khuỷu mềm mại nghỉ tự nhiên lên đùi/đầu gối
      const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.094, 14, 10), warmWhiteMat);
      rShoulder.position.set(0.258, 0.42, 0.015);
      upperBody.add(rShoulder);
      const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.090, 0.082, 0.155, 14), warmWhiteMat);
      rSleeve.position.set(0.285, 0.355, 0.032);
      rSleeve.rotation.z = 0.28;
      rSleeve.rotation.x = -0.28;
      upperBody.add(rSleeve);
      const rArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.285, 0.34, 0.045),
        new THREE.Vector3(0.305, 0.21, 0.115),
        new THREE.Vector3(0.245, 0.09, 0.235),
        new THREE.Vector3(0.168, 0.038, 0.315)
      ]);
      upperBody.add(new THREE.Mesh(new THREE.TubeGeometry(rArmCurve, 18, 0.068, 12, false), skinMat));
      const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), skinMat);
      rHand.scale.set(0.95, 0.85, 1.08);
      rHand.position.set(0.162, 0.032, 0.325);
      upperBody.add(rHand);

      // Tay trái (local -X, về phía vợ): vòng nhẹ phía sau vai vợ (êm ái, không xuyên tóc/tay phồng)
      const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.090, 14, 10), warmWhiteMat);
      lShoulder.position.set(-0.255, 0.415, -0.01);
      upperBody.add(lShoulder);
      const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.078, 0.15, 14), warmWhiteMat);
      lSleeve.position.set(-0.285, 0.39, -0.045);
      lSleeve.rotation.z = -0.78;
      lSleeve.rotation.x = 0.16;
      upperBody.add(lSleeve);
      const lArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.30, 0.385, -0.06),
        new THREE.Vector3(-0.44, 0.375, -0.13),
        new THREE.Vector3(-0.56, 0.360, -0.15)
      ]);
      upperBody.add(new THREE.Mesh(new THREE.TubeGeometry(lArmCurve, 14, 0.064, 12, false), skinMat));
      const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.060, 10, 8), skinMat);
      lHand.position.set(-0.575, 0.355, -0.15);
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
      mugSteam: mugSteamRef,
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
