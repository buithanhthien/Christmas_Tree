import * as THREE from 'three';
import { createSeededRandom } from '../utils/math.js';

// =========================================================================
// TOY / TEACUP POODLE LÔNG TRẮNG KEM ẤM XÙ NGỦ TRÊN ĐÙI CÔ GÁI
// =========================================================================
function createCurlyFurTextures(seed = 7319) {
  const size = 256;
  const cC = document.createElement('canvas');
  cC.width = size;
  cC.height = size;
  const cCtx = cC.getContext('2d');

  const bC = document.createElement('canvas');
  bC.width = size;
  bC.height = size;
  const bCtx = bC.getContext('2d');

  cCtx.fillStyle = '#f5ebd8';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#7e7e7e';
  bCtx.fillRect(0, 0, size, size);

  const rng = createSeededRandom(seed);
  // Vẽ nhiều cụm lọn lông xoăn tròn chồng nhẹ (tileable 3x3) tạo cảm giác tơi bông đặc trưng Poodle
  for (let i = 0; i < 420; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const r = 5.5 + rng() * 8.5;
    const bright = rng() > 0.42;

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -r * 2 || px > size + r * 2 || py < -r * 2 || py > size + r * 2) continue;

        const bGrad = bCtx.createRadialGradient(px - r * 0.2, py - r * 0.2, r * 0.1, px, py, r);
        bGrad.addColorStop(0.0, bright ? 'rgba(235,235,235,0.62)' : 'rgba(205,205,205,0.52)');
        bGrad.addColorStop(0.7, 'rgba(130,130,130,0.38)');
        bGrad.addColorStop(1.0, 'rgba(55,55,55,0.45)');
        bCtx.fillStyle = bGrad;
        bCtx.beginPath();
        bCtx.arc(px, py, r, 0, Math.PI * 2);
        bCtx.fill();

        const cGrad = cCtx.createRadialGradient(px - r * 0.2, py - r * 0.2, r * 0.1, px, py, r);
        cGrad.addColorStop(0.0, bright ? 'rgba(255,250,242,0.55)' : 'rgba(244,233,214,0.48)');
        cGrad.addColorStop(0.75, 'rgba(235,222,200,0.28)');
        cGrad.addColorStop(1.0, 'rgba(208,192,168,0.34)');
        cCtx.fillStyle = cGrad;
        cCtx.beginPath();
        cCtx.arc(px, py, r, 0, Math.PI * 2);
        cCtx.fill();
      }
    }
  }

  const map = new THREE.CanvasTexture(cC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);

  const bumpMap = new THREE.CanvasTexture(bC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  return { map, bumpMap };
}

function createSleepZTexture(charText, fontSize = 66) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size * 0.5, size * 0.54);
  ctx.rotate(-0.14);
  ctx.font = `700 ${fontSize}px 'Segoe UI', 'Comic Sans MS', 'Trebuchet MS', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Viền trầm rất mảnh để chữ kem ấm nổi rõ trên nền tối mà không chói Bloom
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(48, 34, 24, 0.50)';
  ctx.strokeText(charText, 0, 0);
  ctx.fillStyle = '#f7ebd4';
  ctx.fillText(charText, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLapPoodle() {
  const poodleGroup = new THREE.Group(); // Pivot đáy tại minY = 0 để đặt khít mặt đùi cô gái
  const breathingGroup = new THREE.Group();
  poodleGroup.add(breathingGroup);

  const furTex = createCurlyFurTextures(7319);

  // 2 sắc trắng kem ấm gần nhau (khử hoàn toàn ánh xanh lơ cực quang, tách rõ khỏi áo trắng, da hồng & váy xanh rêu)
  const poodleMainMat = new THREE.MeshStandardMaterial({
    map: furTex.map,
    bumpMap: furTex.bumpMap,
    bumpScale: 0.012,
    color: '#ffe8c8',
    emissive: '#785a3c',
    emissiveIntensity: 0.42,
    roughness: 0.94,
    metalness: 0.0
  });
  const poodleShadeMat = new THREE.MeshStandardMaterial({
    map: furTex.map,
    bumpMap: furTex.bumpMap,
    bumpScale: 0.011,
    color: '#ebd0ac',
    emissive: '#64482e',
    emissiveIntensity: 0.36,
    roughness: 0.95,
    metalness: 0.0
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: '#1e1917',
    roughness: 0.58,
    metalness: 0.02
  });
  const eyeClosedMat = new THREE.MeshStandardMaterial({
    color: '#2a1e18',
    roughness: 0.72,
    metalness: 0.0
  });

  const puffGeo = new THREE.SphereGeometry(1, 16, 14);
  const addPuff = (parent, x, y, z, rx, ry, rz, mat = poodleMainMat) => {
    const m = new THREE.Mesh(puffGeo, mat);
    m.position.set(x, y, z);
    m.scale.set(rx, ry, rz);
    parent.add(m);
    return m;
  };

  // 1) Thân cuộn tròn dáng chữ C mũm mĩm (đầu ở bên TRÁI local -X, lưng/mông ở bên PHẢI local +X)
  // Đế bụng hơi dẹt êm (chạm y = -0.008..0.0 để ôm khít cả gấu váy lẫn mặt trên 2 đùi không hở)
  addPuff(breathingGroup,  0.015, 0.062, -0.005, 0.135, 0.072, 0.095, poodleShadeMat);
  // Các cụm lông xoăn tròn xếp chồng tạo lưng cong mềm mại
  addPuff(breathingGroup, -0.048, 0.088, -0.024, 0.074, 0.064, 0.068, poodleMainMat);
  addPuff(breathingGroup,  0.018, 0.102, -0.032, 0.084, 0.068, 0.074, poodleMainMat);
  addPuff(breathingGroup,  0.088, 0.094, -0.022, 0.078, 0.066, 0.072, poodleMainMat);
  addPuff(breathingGroup,  0.128, 0.074,  0.012, 0.066, 0.058, 0.066, poodleMainMat);
  // Lông xù sườn trước-giữa & lưng trên
  addPuff(breathingGroup, -0.015, 0.096,  0.026, 0.068, 0.058, 0.060, poodleMainMat);
  addPuff(breathingGroup,  0.054, 0.094,  0.032, 0.072, 0.058, 0.062, poodleMainMat);
  addPuff(breathingGroup, -0.068, 0.068,  0.022, 0.058, 0.048, 0.056, poodleShadeMat);

  // 2) Chân trước gập gọn dưới/trước cằm (bên trái-trước) & đùi sau co sát thân (bên phải-trước)
  addPuff(breathingGroup, -0.138, 0.030,  0.064, 0.038, 0.028, 0.042, poodleShadeMat);
  addPuff(breathingGroup, -0.076, 0.028,  0.082, 0.036, 0.027, 0.040, poodleShadeMat);
  addPuff(breathingGroup,  0.095, 0.044,  0.068, 0.054, 0.040, 0.048, poodleShadeMat);
  addPuff(breathingGroup,  0.042, 0.030,  0.086, 0.035, 0.026, 0.038, poodleShadeMat);

  // 3) Đuôi cục bông tròn (pom-pom) nép gọn phía mông bên phải (local +X)
  addPuff(breathingGroup,  0.172, 0.088, -0.012, 0.036, 0.034, 0.035, poodleMainMat);
  addPuff(breathingGroup,  0.184, 0.096, -0.026, 0.024, 0.024, 0.024, poodleMainMat);
  addPuff(breathingGroup,  0.166, 0.076,  0.004, 0.024, 0.022, 0.024, poodleShadeMat);

  // 4) Đầu tròn bông đặt về phía bên TRÁI màn hình (local -X), hơi xoay chếch về camera (~22°) để thấy rõ mắt nhắm u u & mũi nhỏ
  const headPivot = new THREE.Group();
  headPivot.position.set(-0.118, 0.114, 0.044);
  headPivot.rotation.set(0.11, 0.38, -0.08);
  breathingGroup.add(headPivot);

  // Khối sọ bông tròn + 2 má xù
  addPuff(headPivot,  0.000,  0.004,  0.000, 0.064, 0.060, 0.060, poodleMainMat);
  addPuff(headPivot, -0.042, -0.014,  0.018, 0.038, 0.034, 0.036, poodleMainMat);
  addPuff(headPivot,  0.042, -0.014,  0.018, 0.038, 0.034, 0.036, poodleMainMat);

  // Chỏm lông xoăn phồng đặc trưng trên đỉnh đầu (topknot) — đỉnh ở y ≈ 0.215, thoáng hẳn dưới nơ trái tim
  addPuff(headPivot,  0.000,  0.062,  0.004, 0.050, 0.036, 0.046, poodleMainMat);
  addPuff(headPivot, -0.032,  0.052,  0.006, 0.034, 0.028, 0.034, poodleMainMat);
  addPuff(headPivot,  0.032,  0.052,  0.006, 0.034, 0.028, 0.034, poodleMainMat);
  addPuff(headPivot,  0.000,  0.056, -0.024, 0.038, 0.030, 0.036, poodleMainMat);

  // 2 tai dài rủ xoăn mềm ôm hai bên đầu (màu kem đậm hơn 1 nấc ở phần dưới để đọc rõ phom tai)
  for (const s of [-1, 1]) {
    addPuff(headPivot, s * 0.066,  0.016, -0.006, 0.030, 0.036, 0.032, poodleMainMat);
    addPuff(headPivot, s * 0.074, -0.020,  0.000, 0.032, 0.040, 0.034, poodleShadeMat);
    addPuff(headPivot, s * 0.072, -0.054,  0.008, 0.030, 0.034, 0.032, poodleShadeMat);
  }

  // Mõm ngắn tròn bông + mũi bầu dục nhỏ nâu đen lì (#1e1917)
  addPuff(headPivot,  0.000, -0.014,  0.056, 0.034, 0.027, 0.030, poodleMainMat);
  addPuff(headPivot,  0.000, -0.032,  0.052, 0.022, 0.016, 0.022, poodleShadeMat);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 12, 10), noseMat);
  nose.scale.set(1.26, 0.82, 0.78);
  nose.position.set(0.000, -0.006, 0.084);
  headPivot.add(nose);

  // 2 mắt nhắm cong ngủ yên bình (u u) bằng nét cong mảnh offset dương +0.004 ngoài mặt lông
  for (const s of [-1, 1]) {
    const eyeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.016,  0.014, 0.059),
      new THREE.Vector3(s * 0.029,  0.007, 0.061),
      new THREE.Vector3(s * 0.042,  0.013, 0.054)
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(eyeCurve, 10, 0.0038, 6, false), eyeClosedMat));
  }

  // 5) 3 chữ z Z z nhỏ mờ bay lên và dạt sang TRÁI (về khoảng trống trên gối vàng, KHÔNG che mặt/nơ cô gái)
  const zSpecs = [
    { char: 'z', fontSize: 56, baseScale: 0.068, phase: 0.00 },
    { char: 'Z', fontSize: 70, baseScale: 0.086, phase: 0.33 },
    { char: 'z', fontSize: 60, baseScale: 0.074, phase: 0.66 }
  ];
  const sleepSprites = zSpecs.map((spec) => {
    const mat = new THREE.SpriteMaterial({
      map: createSleepZTexture(spec.char, spec.fontSize),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.NormalBlending
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(spec.baseScale, spec.baseScale, 1);
    sprite.renderOrder = 6;
    poodleGroup.add(sprite);
    return { sprite, mat, baseScale: spec.baseScale, phase: spec.phase };
  });

  // 6) Hàm update(elapsedSec, dt) gọn nhẹ: thở phập phồng mượt + 3 chữ z Z z bay dạt sang trái
  const update = (elapsedSec) => {
    const breathWave = 0.5 + 0.5 * Math.sin(elapsedSec * 1.55); // ~4.05s / nhịp thở êm
    const scaleY = 1.0 + breathWave * 0.032;
    const scaleXZ = 1.0 + breathWave * 0.016;
    breathingGroup.scale.set(scaleXZ, scaleY, scaleXZ);

    // Độ nâng thực tế của phần lưng trên khi bé hít vào (trả ra để đồng bộ tay vuốt cô gái)
    const breathLiftY = (scaleY - 1.0) * 0.145;

    // 3 chữ z Z z xuất phát trên mõm/chỏm đầu (local x = -0.155, y = 0.215, z = 0.085) bay lên và dạt sang trái (-X)
    const cycleSec = 4.8;
    for (let i = 0; i < sleepSprites.length; i++) {
      const s = sleepSprites[i];
      const u = ((elapsedSec / cycleSec) + s.phase) % 1.0; // 0..1
      // Fade-in (0..0.20) -> giữ mờ đỉnh 0.56 (0.20..0.68) -> fade-out êm (0.68..1.0)
      let op;
      if (u < 0.20) op = (u / 0.20) * 0.56;
      else if (u < 0.68) op = 0.56;
      else op = ((1.0 - u) / 0.32) * 0.56;

      s.mat.opacity = op;
      const swayX = Math.sin(u * Math.PI * 2.4 + i * 1.7) * 0.022;
      s.sprite.position.set(
        -0.155 - u * 0.195 + swayX, // Dạt hẳn sang trái (phía gối vàng), tuyệt đối không cắt ngang mặt cô gái
        0.215 + u * 0.310,
        0.088 + u * 0.025
      );
      const sc = s.baseScale * (0.72 + u * 0.42);
      s.sprite.scale.set(sc, sc, 1);
    }

    return breathLiftY;
  };

  return {
    group: poodleGroup,
    materials: { poodleMainMat, poodleShadeMat },
    update
  };
}
