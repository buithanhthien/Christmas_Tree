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
  // Texture tóc nữ nâu hạt dẻ sáng ấm (nổi bật rõ khỏi nền tựa lưng sofa nâu ngay cả khi đèn trần tắt)
  const fHairTexCanvas = document.createElement('canvas');
  fHairTexCanvas.width = 512;
  fHairTexCanvas.height = 512;
  const fhCtx = fHairTexCanvas.getContext('2d');
  fhCtx.fillStyle = '#8c5636';
  fhCtx.fillRect(0, 0, 512, 512);
  const fhRng = createSeededRandom(8291);
  for (let i = 0; i < 1800; i++) {
    const sx = fhRng() * 512;
    const sy = fhRng() * 512;
    const len = 40 + fhRng() * 90;
    const pick = fhRng();
    fhCtx.strokeStyle = pick > 0.70
      ? 'rgba(196, 134, 88, 0.56)'  // highlight nâu hạt dẻ sáng ấm
      : pick > 0.34
        ? 'rgba(154, 98, 62, 0.52)' // nâu hạt dẻ sáng
        : 'rgba(102, 60, 36, 0.54)'; // bóng sợi ấm dịu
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
    color: '#945c39',
    emissive: '#3e200e',
    emissiveIntensity: 0.24,
    roughness: 0.80,
    metalness: 0.0
  });
  const femaleHairInnerMat = new THREE.MeshStandardMaterial({
    map: femaleHairTex,
    color: '#855233',
    emissive: '#341a0b',
    emissiveIntensity: 0.20,
    roughness: 0.82,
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
      // 1) Lớp tóc nền ôm sát sọ nằm gọn sâu bên trong lòng mũ (pushOut <= +0.007 < hatInner - 0.018)
      const capSegU = 40;
      const capSegV = 18;
      const capPos = [];
      const capUvs = [];
      const capIdx = [];
      for (let iv = 0; iv <= capSegV; iv++) {
        const tv = iv / capSegV;
        for (let iu = 0; iu <= capSegU; iu++) {
          const tu = iu / capSegU;
          const azim = -Math.PI + tu * Math.PI * 2;
          const absAz = Math.abs(azim);
          const bottomElev = absAz < 1.15 ? 0.34 : THREE.MathUtils.lerp(0.34, -0.58, (absAz - 1.15) / (Math.PI - 1.15));
          const elev = THREE.MathUtils.lerp(Math.PI * 0.49, bottomElev, tv);
          const p = evalFemaleHeadSurf(azim, elev, 0.006);
          capPos.push(p.x, p.y, p.z);
          capUvs.push(tu * 2.2, tv * 1.4);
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
      headGroup.add(new THREE.Mesh(hairCapGeo, femaleHairInnerMat));

      // 2) Tóc dài sau lưng ngang eo / sát trên mép chân váy (suôn gợn sóng chữ S nhẹ, thấy rõ sau 2 vai & dọc lưng, không xuyên tựa lưng/gối vàng/bạn nam)
      const bsSegU = 22;
      const bsSegV = 18;
      const bsPos = [];
      const bsUvs = [];
      const bsIdx = [];
      for (let iv = 0; iv <= bsSegV; iv++) {
        const tv = iv / bsSegV;
        // Kéo dài xuống tận ngang eo / sát trên chân váy (y = -0.58 trong hệ headGroup)
        const py = THREE.MathUtils.lerp(0.03, -0.58, tv);
        // Mở rộng vừa phải sau 2 vai (xMin = -0.225 bên trái màn hình, xMax = +0.182 bên phải sát bạn nam) để thấy rõ ở góc chính diện & 3/4
        const xMin = THREE.MathUtils.lerp(-0.155, -0.225, Math.pow(tv, 0.72));
        const xMax = THREE.MathUtils.lerp(0.148, 0.182, Math.pow(tv, 0.72));
        for (let iu = 0; iu <= bsSegU; iu++) {
          const tu = iu / bsSegU;
          const px = THREE.MathUtils.lerp(xMin, xMax, tu);
          const edgeF = Math.abs(tu - 0.5) * 2.0;
          // Uốn nhẹ tránh xuyên tựa lưng sofa (z >= -0.174) và hơi lượn sóng S mềm mại
          const baseZ = THREE.MathUtils.lerp(-0.118, -0.156, Math.min(1, tv * 1.3)) - (1 - edgeF * edgeF) * 0.014 + edgeF * 0.028;
          const waveZ = Math.sin(tv * Math.PI * 3.8 + tu * 3.2) * 0.009 * Math.sin(tv * Math.PI);
          const waveX = Math.sin(tv * Math.PI * 3.6 + tu * 2.2) * 0.011 * (tv > 0.15 ? 1 : tv / 0.15);
          const pz = Math.max(-0.174, Math.min(-0.072, baseZ + waveZ));
          bsPos.push(px + waveX, py, pz);
          bsUvs.push(tu * 2.0, tv * 2.2);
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
      const backSheetMat = femaleHairMat.clone();
      backSheetMat.side = THREE.DoubleSide;
      headGroup.add(new THREE.Mesh(backSheetGeo, backSheetMat));

      // Helper dựng dải tóc mượt có độ dày thật
      const addSmoothHairStrand = (ctrlPts, widthBase, thickBase, mat, waveAmpX = 0, waveFreq = 3.2, phase = 0) => {
        const curve = new THREE.CatmullRomCurve3(ctrlPts.map((p) => new THREE.Vector3(...p)));
        const segs = 26;
        const ringPts = 10;
        const pos = [];
        const uvs = [];
        const idx = [];
        const upRef = new THREE.Vector3(0, 0, 1);
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const pt = curve.getPoint(t);
          const waveEnv = Math.sin(t * Math.PI) * (t > 0.12 ? 1 : t / 0.12);
          const center = new THREE.Vector3(
            pt.x + Math.sin(t * Math.PI * waveFreq + phase) * waveAmpX * waveEnv,
            pt.y,
            Math.max(-0.176, pt.z)
          );
          const tang = curve.getTangent(t).normalize();
          let side = new THREE.Vector3().crossVectors(tang, upRef);
          if (side.lengthSq() < 0.001) side.set(1, 0, 0);
          side.normalize();
          const norm = new THREE.Vector3().crossVectors(side, tang).normalize();
          const tip = t > 0.74 ? Math.cos(((t - 0.74) / 0.26) * Math.PI * 0.45) : 1.0;
          const w = widthBase * Math.max(0.28, tip);
          const th = thickBase * Math.max(0.32, tip);
          for (let j = 0; j <= ringPts; j++) {
            const a = (j / ringPts) * Math.PI * 2;
            pos.push(
              center.x + side.x * Math.cos(a) * w + norm.x * Math.sin(a) * th,
              center.y + side.y * Math.cos(a) * w + norm.y * Math.sin(a) * th,
              Math.max(-0.180, center.z + side.z * Math.cos(a) * w + norm.z * Math.sin(a) * th)
            );
            uvs.push(j / ringPts, t * 2.2);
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

      // 3) 2 lọn tóc mai dày vừa ôm PHÍA TRƯỚC 2 bên má (z ≈ +0.088..+0.096 > đường xích đạo đầu, thấy rõ từ góc chính diện, nằm bên trong 2 dây mũ đỏ)
      //    + 6 lọn tóc dài gợn sóng nhẹ sau 2 vai xuống ngang eo (y = -0.58)
      for (const s of [-1, 1]) {
        // Lọn tóc ôm phía trước má (rõ ràng ở góc chính diện, không che mắt/kính/môi/nơ cổ)
        addSmoothHairStrand([
          [s * 0.142, 0.068, 0.082],
          [s * 0.160, -0.020, 0.096],
          [s * 0.150, -0.125, 0.088],
          [s * 0.146, -0.245, 0.068],
          [s * 0.144, -0.340, 0.048]
        ], 0.036, 0.016, femaleHairMat, s * 0.005, 2.4, s > 0 ? 0.4 : 1.5);

        // 3 lọn tóc dài gợn sóng chữ S nhẹ rủ sau vai xuống ngang eo (gọn bề ngang: trái tới -0.235, phải <= +0.185)
        const sideOuter = s < 0 ? -0.225 : 0.182;
        const sideMid = s < 0 ? -0.195 : 0.168;
        addSmoothHairStrand([
          [s * 0.150, 0.045, -0.012],
          [sideOuter * 0.92, -0.105, -0.052],
          [sideOuter, -0.310, -0.092],
          [sideOuter * 0.96, -0.565, -0.118]
        ], 0.046, 0.019, femaleHairMat, s * 0.016, 4.0, s > 0 ? 0.3 : 1.4);

        addSmoothHairStrand([
          [s * 0.142, 0.035, -0.062],
          [sideMid, -0.140, -0.108],
          [sideMid * 1.02, -0.355, -0.138],
          [sideMid * 0.95, -0.585, -0.148]
        ], 0.050, 0.020, femaleHairMat, s * 0.014, 3.8, s > 0 ? 1.8 : 2.9);

        addSmoothHairStrand([
          [s * 0.095, 0.038, -0.118],
          [s * 0.115, -0.165, -0.150],
          [s * 0.112, -0.385, -0.162],
          [s * 0.105, -0.590, -0.160]
        ], 0.054, 0.021, femaleHairMat, s * 0.012, 3.4, s > 0 ? 2.5 : 0.8);
      }

      // --- B. MŨ LEN CHỤP TAI CHULLO ĐỎ ẤM / ĐỎ GẠCH + MIẾNG VÁ KEM CÓ KHUY + 2 NÚT THẮT & CHÙM DÂY NGẮN ---
      const createBeanieKnitTextures = (mode = 'basket', seed = 5109) => {
        const size = 256;
        const cC = document.createElement('canvas');
        cC.width = size; cC.height = size;
        const cCtx = cC.getContext('2d');
        const bC = document.createElement('canvas');
        bC.width = size; bC.height = size;
        const bCtx = bC.getContext('2d');
        cCtx.fillStyle = '#f0e8e4';
        cCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = '#808080';
        bCtx.fillRect(0, 0, size, size);

        if (mode === 'basket') {
          // Vân đan ô vuông (basketweave) dày thủ công kiểu mũ len Chullo
          const cell = 16;
          for (let gy = 0; gy < size; gy += cell) {
            for (let gx = 0; gx < size; gx += cell) {
              const horiz = ((gx / cell) + (gy / cell)) % 2 === 0;
              for (let k = 0; k < 4; k++) {
                const offset = k * 4;
                if (horiz) {
                  bCtx.fillStyle = k % 2 === 0 ? '#dcdcdc' : '#525252';
                  bCtx.fillRect(gx + 1, gy + offset, cell - 2, 2.6);
                  cCtx.fillStyle = k % 2 === 0 ? '#fbf5f2' : '#d5c8c2';
                  cCtx.fillRect(gx + 1, gy + offset, cell - 2, 2.6);
                } else {
                  bCtx.fillStyle = k % 2 === 0 ? '#d8d8d8' : '#565656';
                  bCtx.fillRect(gx + offset, gy + 1, 2.6, cell - 2);
                  cCtx.fillStyle = k % 2 === 0 ? '#f8f0ec' : '#d2c4be';
                  cCtx.fillRect(gx + offset, gy + 1, 2.6, cell - 2);
                }
              }
            }
          }
        } else {
          // Vân len gân (ribbed) cho vành mũ & 2 nút thắt
          const colW = 8;
          for (let x = 0; x < size; x += colW) {
            const gB = bCtx.createLinearGradient(x, 0, x + colW, 0);
            gB.addColorStop(0.0, '#444444');
            gB.addColorStop(0.5, '#e2e2e2');
            gB.addColorStop(1.0, '#444444');
            bCtx.fillStyle = gB;
            bCtx.fillRect(x, 0, colW, size);
            const gC = cCtx.createLinearGradient(x, 0, x + colW, 0);
            gC.addColorStop(0.0, '#d2c6c0');
            gC.addColorStop(0.5, '#faf4f0');
            gC.addColorStop(1.0, '#d2c6c0');
            cCtx.fillStyle = gC;
            cCtx.fillRect(x, 0, colW, size);
          }
        }
        const rng = createSeededRandom(seed);
        for (let i = 0; i < 900; i++) {
          const fx = rng() * size, fy = rng() * size;
          bCtx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(20,20,20,0.14)';
          bCtx.fillRect(fx, fy, 1.5, 2.0);
        }
        const map = new THREE.CanvasTexture(cC);
        map.colorSpace = THREE.SRGBColorSpace;
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        map.repeat.set(3, 2);
        const bumpMap = new THREE.CanvasTexture(bC);
        bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
        bumpMap.repeat.set(3, 2);
        return { map, bumpMap };
      };

      const beanieBasketTex = createBeanieKnitTextures('basket', 5109);
      const beanieRibTex = createBeanieKnitTextures('ribbed', 5213);

      const beanieRedMat = new THREE.MeshStandardMaterial({
        map: beanieBasketTex.map,
        bumpMap: beanieBasketTex.bumpMap,
        bumpScale: 0.013,
        color: '#b83224',
        emissive: '#42100a',
        emissiveIntensity: 0.22,
        roughness: 0.92,
        metalness: 0.0
      });
      const beanieRedRibMat = new THREE.MeshStandardMaterial({
        map: beanieRibTex.map,
        bumpMap: beanieRibTex.bumpMap,
        bumpScale: 0.012,
        color: '#ad2d20',
        emissive: '#3d0e09',
        emissiveIntensity: 0.22,
        roughness: 0.92,
        metalness: 0.0
      });
      const beanieCreamMat = new THREE.MeshStandardMaterial({
        map: beanieRibTex.map,
        bumpMap: beanieRibTex.bumpMap,
        bumpScale: 0.010,
        color: '#e6cca8',
        emissive: '#785a3a',
        emissiveIntensity: 0.26,
        roughness: 0.90,
        metalness: 0.0
      });
      const buttonWoodMat = new THREE.MeshStandardMaterial({
        color: '#5a3a22',
        emissive: '#28170b',
        emissiveIntensity: 0.16,
        roughness: 0.72,
        metalness: 0.02
      });

      const beanieGroup = new THREE.Group();
      headGroup.add(beanieGroup);

      // Hàm đo đường biên mép dưới mũ len: phía trước cao thoáng trên kính (elev = +0.36), hai bên & gáy ôm sâu êm
      const getBeanieBrimElev = (azim) => {
        const absAz = Math.abs(azim);
        if (absAz < 0.95) {
          const t = absAz / 0.95;
          return 0.36 - 0.10 * t * t; // Trán trên kính: elev = 0.36 -> 0.26
        }
        const tBack = (absAz - 0.95) / (Math.PI - 0.95);
        return 0.26 - 0.56 * Math.sin(tBack * Math.PI * 0.5); // Hai bên & sau gáy ôm sâu xuống -0.30
      };

      // 1) Chỏm mũ len đỏ gạch phồng dày (+0.032..+0.044 ngoài mặt sọ)
      const domeSegU = 48;
      const domeSegV = 20;
      const dPos = [];
      const dUvs = [];
      const dIdx = [];
      for (let iv = 0; iv <= domeSegV; iv++) {
        const tv = iv / domeSegV;
        for (let iu = 0; iu <= domeSegU; iu++) {
          const tu = iu / domeSegU;
          const azim = -Math.PI + tu * Math.PI * 2;
          const brimEl = getBeanieBrimElev(azim);
          const elev = THREE.MathUtils.lerp(Math.PI * 0.495, brimEl, tv);
          // Phồng dày thủ công trên đỉnh & sườn mũ
          const slouch = 0.032 + 0.012 * Math.sin(tv * Math.PI * 0.85) + (Math.abs(azim) > 1.8 ? 0.008 * (1 - tv) : 0);
          const p = evalFemaleHeadSurf(azim, elev, slouch);
          dPos.push(p.x, p.y, p.z);
          dUvs.push(tu * 3.0, tv * 1.6);
        }
      }
      for (let iv = 0; iv < domeSegV; iv++) {
        for (let iu = 0; iu < domeSegU; iu++) {
          const a = iv * (domeSegU + 1) + iu;
          const b = a + domeSegU + 1;
          dIdx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const domeGeo = new THREE.BufferGeometry();
      domeGeo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
      domeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(dUvs, 2));
      domeGeo.setIndex(dIdx);
      domeGeo.computeVertexNormals();
      beanieGroup.add(new THREE.Mesh(domeGeo, beanieRedMat));

      // 2) Vành gân dày ôm quanh trán -> thái dương -> gáy
      const brimPts = [];
      const brimSamples = 48;
      for (let i = 0; i < brimSamples; i++) {
        const azim = -Math.PI + (i / brimSamples) * Math.PI * 2;
        brimPts.push(evalFemaleHeadSurf(azim, getBeanieBrimElev(azim) + 0.02, 0.036));
      }
      const brimCurve = new THREE.CatmullRomCurve3(brimPts, true);
      const brimMesh = new THREE.Mesh(new THREE.TubeGeometry(brimCurve, 56, 0.018, 10, true), beanieRedRibMat);
      beanieGroup.add(brimMesh);

      // 3) Miếng vá len kem yến mạch ấm (#e6cca8) bo tròn mềm dạng oval/rounded-rect không méo viền + khuy gỗ ở bên TRÁI khung hình (local -X)
      const buildCreamPatch = () => {
        const rings = 8;
        const segs = 28;
        const centerAz = -0.86;
        const centerEl = 0.58;
        const rxAz = 0.34;
        const ryEl = 0.22;
        const baseOff = 0.046; // Offset dương cứng ngoài mặt mũ đỏ -> 0 Z-fighting
        const thick = 0.012;

        const pos = [];
        const uvs = [];
        const idx = [];
        const pushV = (p, u, v) => {
          const i = pos.length / 3;
          pos.push(p.x, p.y, p.z);
          uvs.push(u, v);
          return i;
        };

        // Tâm trên & tâm dưới
        const topCenter = pushV(evalFemaleHeadSurf(centerAz, centerEl, baseOff + thick), 0.5, 0.5);
        const botCenter = pushV(evalFemaleHeadSurf(centerAz, centerEl, baseOff), 0.5, 0.5);

        const topRings = [];
        const botRings = [];
        for (let r = 1; r <= rings; r++) {
          const tr = r / rings;
          const bevel = r === rings ? 0.35 : Math.sin(Math.min(1, (1 - tr) / 0.22) * Math.PI * 0.5) * 0.65 + 0.35;
          const tRow = [];
          const bRow = [];
          for (let s = 0; s < segs; s++) {
            const a = (s / segs) * Math.PI * 2;
            const ca = Math.cos(a);
            const sa = Math.sin(a);
            // Bo góc mềm superellipse (rounded rectangle / soft oval đều đẹp, không bị nhọn góc)
            const su = Math.sign(ca) * Math.pow(Math.abs(ca), 0.76) * tr;
            const sv = Math.sign(sa) * Math.pow(Math.abs(sa), 0.76) * tr;
            const az = centerAz + su * rxAz;
            const el = centerEl + sv * ryEl;
            tRow.push(pushV(evalFemaleHeadSurf(az, el, baseOff + thick * bevel), 0.5 + su * 0.5, 0.5 + sv * 0.5));
            bRow.push(pushV(evalFemaleHeadSurf(az, el, baseOff), 0.5 + su * 0.5, 0.5 + sv * 0.5));
          }
          topRings.push(tRow);
          botRings.push(bRow);
        }

        // Quạt quanh tâm
        for (let s = 0; s < segs; s++) {
          const sn = (s + 1) % segs;
          idx.push(topCenter, topRings[0][s], topRings[0][sn]);
          idx.push(botCenter, botRings[0][sn], botRings[0][s]);
        }
        // Các vành đồng tâm
        for (let r = 0; r < rings - 1; r++) {
          for (let s = 0; s < segs; s++) {
            const sn = (s + 1) % segs;
            idx.push(topRings[r][s], topRings[r + 1][s], topRings[r + 1][sn], topRings[r][s], topRings[r + 1][sn], topRings[r][sn]);
            idx.push(botRings[r][s], botRings[r + 1][sn], botRings[r + 1][s], botRings[r][s], botRings[r][sn], botRings[r + 1][sn]);
          }
        }
        // Đóng kín viền bo ngoài
        const outerT = topRings[rings - 1];
        const outerB = botRings[rings - 1];
        for (let s = 0; s < segs; s++) {
          const sn = (s + 1) % segs;
          idx.push(outerT[s], outerB[s], outerB[sn], outerT[s], outerB[sn], outerT[sn]);
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        return new THREE.Mesh(geo, beanieCreamMat);
      };
      beanieGroup.add(buildCreamPatch());

      // Khuy tròn nhỏ màu nâu gỗ (#5a3a22) + 2 chấm chỉ tối mảnh gắn khít chính giữa miếng vá kem
      const btnCenter = evalFemaleHeadSurf(-0.86, 0.58, 0.062);
      const btnNormal = evalFemaleHeadSurf(-0.86, 0.58, 0.12).sub(btnCenter).normalize();
      const btnGroup = new THREE.Group();
      btnGroup.position.copy(btnCenter);
      btnGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), btnNormal);
      btnGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.007, 16), buttonWoodMat));
      const stitchMat = new THREE.MeshBasicMaterial({ color: '#2b1b11' });
      for (const sx of [-0.0045, 0.0045]) {
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0085, 8), stitchMat);
        hole.position.set(sx, 0.0005, 0);
        btnGroup.add(hole);
      }
      beanieGroup.add(btnGroup);

      // 4) 2 nắp tai len đỏ + 2 nút thắt tròn dày + chùm 5 dây ngắn:
      //    ÉP THỨ TỰ LỚP Z NGHIÊM NGẶT: tóc dài sau -> tay áo phồng (mặt trước z=+0.081) -> tóc má (+0.096) -> dây mũ & nút thắt (+0.116..+0.128) -> 0% XUYÊN TAY ÁO PHỒNG!
      for (const s of [-1, 1]) {
        const flapCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.205, 0.055, 0.025),
          new THREE.Vector3(s * 0.214, -0.045, 0.068),
          new THREE.Vector3(s * 0.200, -0.145, 0.098),
          new THREE.Vector3(s * 0.184, -0.208, 0.112)
        ]);
        const flapSegs = 18;
        const flapRing = 12;
        const fPos = [], fUvs = [], fIdx = [];
        for (let i = 0; i <= flapSegs; i++) {
          const t = i / flapSegs;
          const pt = flapCurve.getPoint(t);
          const wZ = THREE.MathUtils.lerp(0.052, 0.022, t);
          const thX = THREE.MathUtils.lerp(0.018, 0.015, t);
          for (let j = 0; j <= flapRing; j++) {
            const a = (j / flapRing) * Math.PI * 2;
            fPos.push(pt.x + Math.cos(a) * thX, pt.y, pt.z + Math.sin(a) * wZ);
            fUvs.push(j / flapRing, t * 2.0);
          }
        }
        for (let i = 0; i < flapSegs; i++) {
          for (let j = 0; j < flapRing; j++) {
            const a = i * (flapRing + 1) + j;
            const b = a + flapRing + 1;
            fIdx.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
        const flapGeo = new THREE.BufferGeometry();
        flapGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
        flapGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUvs, 2));
        flapGeo.setIndex(fIdx);
        flapGeo.computeVertexNormals();
        beanieGroup.add(new THREE.Mesh(flapGeo, beanieRedMat));

        // Nút thắt len tròn dày nằm hẳn PHÍA TRƯỚC mặt trước tay áo phồng (z = +0.116 > z_puff_front +0.081)
        const bobble = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), beanieRedRibMat);
        bobble.scale.set(1.06, 0.92, 1.02);
        bobble.position.set(s * 0.182, -0.216, 0.116);
        beanieGroup.add(bobble);

        // Chùm 5 dây len ngắn rủ thẳng phía trước tay áo phồng (z = +0.118 -> +0.128, 0% chui vào tay áo, tránh nơ cổ & nơ tim)
        const cordOffsets = [
          [-0.012, 0.008, 0.105, 0.010],
          [-0.005, 0.012, 0.118, 0.015],
          [0.002, 0.010, 0.112, 0.006],
          [0.009, 0.006, 0.100, -0.004],
          [0.000, 0.002, 0.108, 0.003]
        ];
        cordOffsets.forEach(([ox, oz, len, flare]) => {
          const bx = s * 0.182 + ox;
          const by = -0.234;
          const bz = 0.116 + oz;
          const cordCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(bx, by, bz),
            new THREE.Vector3(bx + s * flare * 0.6, by - len * 0.5, bz + 0.006),
            new THREE.Vector3(bx + s * flare, by - len, bz + 0.010)
          ]);
          beanieGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 8, 0.0055, 6, false), beanieRedRibMat));
        });
      }

      // --- C. CẶP KÍNH BOSTON GỌNG NHỰA BÁN TRONG SUỐT NÂU XÁM KHÓI + CHỐT KIM LOẠI + TRÒNG TRONG NHẸ ---
      const glassesGroup = new THREE.Group();
      headGroup.add(glassesGroup);

      const glassesFrameMat = new THREE.MeshStandardMaterial({
        color: '#5a504b',
        emissive: '#241f1c',
        emissiveIntensity: 0.16,
        transparent: true,
        opacity: 0.80,
        roughness: 0.26,
        metalness: 0.05
      });
      const glassesLensMat = new THREE.MeshPhysicalMaterial({
        color: '#eef4ff',
        transparent: true,
        opacity: 0.09,
        roughness: 0.08,
        metalness: 0.0,
        depthWrite: false
      });
      const glassesPinMat = new THREE.MeshStandardMaterial({
        color: '#d4d8dc',
        roughness: 0.25,
        metalness: 0.75
      });

      const eyeOffsetX = 0.068;
      const eyeCenterY = -0.004;
      const lensRx = 0.050;
      const lensRy = 0.043;
      const glassPushOut = 0.025; // Cách mặt faceDecalMesh (+0.012) hẳn +0.013 -> 0 Z-fighting

      // Hàm chiếu điểm (vx, vy) mặt phẳng kính lên bề mặt cong trước đầu
      const gHeadRx = 0.190 * 0.94;
      const gHeadRy = 0.190 * 0.94;
      const glassSurfPt = (vx, vy, push = glassPushOut) => {
        const elev = Math.asin(THREE.MathUtils.clamp(vy / gHeadRy, -0.90, 0.90));
        const cosE = Math.max(0.3, Math.cos(elev));
        const azim = Math.asin(THREE.MathUtils.clamp(vx / (gHeadRx * cosE * 1.05), -0.88, 0.88));
        return evalFemaleHeadSurf(azim, elev, push);
      };

      for (const s of [-1, 1]) {
        const cx = s * eyeOffsetX;
        const rimPts = [];
        const lensShapePts = [];
        const rimSamples = 32;
        for (let i = 0; i < rimSamples; i++) {
          const a = (i / rimSamples) * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          // Dáng Boston đặc trưng: bầu tròn phía dưới, góc trên ngoài hơi mở rộng thanh lịch
          const topOuterBoost = (sa > 0 && ca * s > 0) ? 1.0 + 0.11 * sa * Math.abs(ca) : 1.0;
          const bottomTaper = sa < 0 ? 1.0 - 0.06 * Math.abs(sa) : 1.0;
          const vx = cx + ca * lensRx * topOuterBoost * bottomTaper;
          const vy = eyeCenterY + sa * lensRy * (sa > 0 ? 0.96 : 1.05);
          rimPts.push(glassSurfPt(vx, vy, glassPushOut));
          lensShapePts.push(new THREE.Vector2(vx, vy));
        }

        // Vành gọng Boston mảnh bo tròn
        const rimCurve = new THREE.CatmullRomCurve3(rimPts, true);
        const rimMesh = new THREE.Mesh(new THREE.TubeGeometry(rimCurve, 36, 0.0052, 8, true), glassesFrameMat);
        rimMesh.renderOrder = 4;
        glassesGroup.add(rimMesh);

        // Tròng kính trong suốt cực nhẹ (renderOrder = 3 > faceDecalMesh 2, depthWrite = false -> mắt & mi sắc nét 100%)
        const lPos = [];
        const lIdx = [];
        const centerPt = glassSurfPt(cx, eyeCenterY, glassPushOut - 0.001);
        lPos.push(centerPt.x, centerPt.y, centerPt.z);
        for (let i = 0; i < rimSamples; i++) {
          const p = rimPts[i];
          lPos.push(p.x, p.y, p.z - 0.001);
        }
        for (let i = 0; i < rimSamples; i++) {
          const next = (i + 1) % rimSamples;
          lIdx.push(0, i + 1, next + 1);
        }
        const lensGeo = new THREE.BufferGeometry();
        lensGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
        lensGeo.setIndex(lIdx);
        lensGeo.computeVertexNormals();
        const lensMesh = new THREE.Mesh(lensGeo, glassesLensMat);
        lensMesh.renderOrder = 3;
        glassesGroup.add(lensMesh);

        // Đầu góc ngoài (endpiece) + 2 chấm chốt kim loại nhỏ màu bạc/xám sáng
        const epInner = glassSurfPt(cx + s * (lensRx * 1.04), eyeCenterY + 0.016, glassPushOut);
        const epOuter = glassSurfPt(cx + s * (lensRx + 0.018), eyeCenterY + 0.016, glassPushOut - 0.002);
        const epCurve = new THREE.CatmullRomCurve3([epInner, epOuter]);
        const epMesh = new THREE.Mesh(new THREE.TubeGeometry(epCurve, 4, 0.0062, 6, false), glassesFrameMat);
        epMesh.renderOrder = 4;
        glassesGroup.add(epMesh);

        for (const pFrac of [0.38, 0.72]) {
          const pinPos = epInner.clone().lerp(epOuter, pFrac);
          const pin = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 6, 6), glassesPinMat);
          pin.position.set(pinPos.x, pinPos.y, pinPos.z + 0.0052);
          pin.renderOrder = 5;
          glassesGroup.add(pin);
        }

        // Càng kính mảnh chạy lùi dọc thái dương, luồn gọn vào trong khe tóc & nắp tai mũ len (không xuyên ra ngoài mũ)
        const templeCurve = new THREE.CatmullRomCurve3([
          epOuter,
          new THREE.Vector3(s * 0.168, eyeCenterY + 0.016, 0.095),
          new THREE.Vector3(s * 0.178, eyeCenterY + 0.012, 0.025)
        ]);
        const templeMesh = new THREE.Mesh(new THREE.TubeGeometry(templeCurve, 10, 0.0038, 6, false), glassesFrameMat);
        templeMesh.renderOrder = 4;
        glassesGroup.add(templeMesh);
      }

      // Cầu kính (bridge) cong nhẹ ở sống mũi nối 2 tròng
      const bridgeCurve = new THREE.CatmullRomCurve3([
        glassSurfPt(-eyeOffsetX + lensRx * 0.96, eyeCenterY + 0.010, glassPushOut),
        glassSurfPt(0, eyeCenterY + 0.017, glassPushOut + 0.004),
        glassSurfPt(eyeOffsetX - lensRx * 0.96, eyeCenterY + 0.010, glassPushOut)
      ]);
      const bridgeMesh = new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 10, 0.0048, 8, false), glassesFrameMat);
      bridgeMesh.renderOrder = 4;
      glassesGroup.add(bridgeMesh);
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
    let mugSteamRef = null;
    if (!isMale) {
      for (const s of [-1, 1]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.106, 16, 12), warmWhiteMat);
        puff.scale.set(0.96, 1.06, 0.98);
        puff.position.set(s * 0.232, 0.433, 0.015);
        upperBody.add(puff);

        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.232, 0.388, 0.025),
          new THREE.Vector3(s * 0.220, 0.265, 0.11),
          new THREE.Vector3(s * 0.142, 0.226, 0.22),
          new THREE.Vector3(s * 0.082, 0.246, 0.275)
        ]);
        upperBody.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 18, 0.062, 12, false), skinMat));
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), skinMat);
        hand.scale.set(0.94, 0.94, 1.08);
        hand.position.set(s * 0.076, 0.248, 0.285);
        upperBody.add(hand);
      }

      // Ly gốm đỏ đất ca cao nóng (#8c4c3f) nâng đồng bộ cùng 2 bàn tay (cách thoáng dưới nơ trái tim ở y = 0.408)
      const mugGroup = new THREE.Group();
      mugGroup.position.set(0, 0.256, 0.298);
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
