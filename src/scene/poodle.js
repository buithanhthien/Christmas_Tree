import * as THREE from 'three';
import { createSeededRandom } from '../utils/math.js';

// =========================================================================
// TEACUP POODLE LÔNG XÙ ĐA LỚP (SHELL FUR + 16 SCULPTED CURL TUFTS)
// Màu lông trắng kem bơ ấm (4A-1), nhỏ gọn ~70% bản cũ, đầu ngẩng thoáng ~12°
// =========================================================================
const FUR_BASE_COLOR = '#fff6e6';
const FUR_EMISSIVE_HEX = '#8a5932';
const SHELL_LAYER_COUNT = 6;
const SHELL_TOTAL_THICKNESS = 0.017;
const SHELL_ALPHA_TESTS = [0.18, 0.28, 0.40, 0.52, 0.62, 0.72];
const SHELL_ALBEDOS = ['#f0ddc2', '#f4e4cc', '#f7ead6', '#faf0e0', '#fcf5e8', FUR_BASE_COLOR];

function createShellFurTextures(seed = 8423) {
  const size = 512;

  const cC = document.createElement('canvas');
  cC.width = size;
  cC.height = size;
  const cCtx = cC.getContext('2d');

  const aC = document.createElement('canvas');
  aC.width = size;
  aC.height = size;
  const aCtx = aC.getContext('2d');

  const bC = document.createElement('canvas');
  bC.width = size;
  bC.height = size;
  const bCtx = bC.getContext('2d');

  // Albedo root: kem bơ ấm sáng sạch (tránh ám xanh rêu dưới ánh ambient lạnh)
  cCtx.fillStyle = '#ecd8bc';
  cCtx.fillRect(0, 0, size, size);
  // Alpha root: nền đen để các tầng shell với alphaTest tăng dần tách rõ từng chùm lông xoăn bông
  aCtx.fillStyle = '#080808';
  aCtx.fillRect(0, 0, size, size);
  // Bump root: nền thấp
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);

  const rng = createSeededRandom(seed);
  // Vẽ dày đặc các cụm xoăn Poodle phủ đều 3x3 wrap (liền mạch tuyệt đối khi repeat)
  for (let i = 0; i < 1950; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const r = 6.5 + rng() * 10.5;
    const peak = 0.68 + rng() * 0.32; // Trải đều đỉnh độ cao để từng shell layer cắt tự nhiên
    const arcStart = rng() * Math.PI * 2;
    const arcLen = Math.PI * (1.10 + rng() * 0.72);
    const vPeak = Math.round(peak * 255);
    const vMid = Math.round(peak * 172);

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -r * 2 || px > size + r * 2 || py < -r * 2 || py > size + r * 2) continue;

        // 1) Color map: chuyển sắc mềm kem bơ ấm sáng (#ecd8bc -> #f8ecd8 -> #fff9ee)
        const cGrad = cCtx.createRadialGradient(px - r * 0.20, py - r * 0.20, r * 0.06, px, py, r);
        cGrad.addColorStop(0.0, peak > 0.84 ? 'rgba(255,249,238,0.88)' : 'rgba(248,236,216,0.78)');
        cGrad.addColorStop(0.55, 'rgba(241,223,196,0.56)');
        cGrad.addColorStop(0.86, 'rgba(232,209,178,0.42)');
        cGrad.addColorStop(1.0, 'rgba(232,209,178,0.0)');
        cCtx.fillStyle = cGrad;
        cCtx.beginPath();
        cCtx.arc(px, py, r, 0, Math.PI * 2);
        cCtx.fill();

        cCtx.strokeStyle = peak > 0.82 ? 'rgba(255,252,245,0.48)' : 'rgba(226,199,164,0.28)';
        cCtx.lineWidth = 1.4 + r * 0.08;
        cCtx.lineCap = 'round';
        cCtx.beginPath();
        cCtx.arc(px, py, r * 0.56, arcStart, arcStart + arcLen);
        cCtx.stroke();

        // 2) Alpha map: chùm sợi xoăn trắng sáng nổi trên nền tối -> shell cao tách sợi mảnh mềm
        const aGrad = aCtx.createRadialGradient(px - r * 0.14, py - r * 0.14, r * 0.04, px, py, r * 0.92);
        aGrad.addColorStop(0.0, `rgba(${vPeak},${vPeak},${vPeak},0.92)`);
        aGrad.addColorStop(0.52, `rgba(${vMid},${vMid},${vMid},0.76)`);
        aGrad.addColorStop(0.84, 'rgba(42,42,42,0.48)');
        aGrad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
        aCtx.fillStyle = aGrad;
        aCtx.beginPath();
        aCtx.arc(px, py, r * 0.92, 0, Math.PI * 2);
        aCtx.fill();

        aCtx.strokeStyle = `rgba(${Math.min(255, vPeak + 18)},${Math.min(255, vPeak + 18)},${Math.min(255, vPeak + 18)},0.58)`;
        aCtx.lineWidth = 1.6 + r * 0.06;
        aCtx.lineCap = 'round';
        aCtx.beginPath();
        aCtx.arc(px, py, r * 0.48, arcStart, arcStart + arcLen);
        aCtx.stroke();

        // 3) Bump map: đồng bộ khối xoăn nổi
        const bGrad = bCtx.createRadialGradient(px - r * 0.20, py - r * 0.20, r * 0.06, px, py, r);
        bGrad.addColorStop(0.0, `rgba(${vPeak},${vPeak},${vPeak},0.80)`);
        bGrad.addColorStop(0.60, `rgba(${vMid},${vMid},${vMid},0.48)`);
        bGrad.addColorStop(0.88, 'rgba(66,66,66,0.40)');
        bGrad.addColorStop(1.0, 'rgba(48,48,48,0.0)');
        bCtx.fillStyle = bGrad;
        bCtx.beginPath();
        bCtx.arc(px, py, r, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  }

  const setupTex = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.8, 2.8);
    return tex;
  };

  return {
    map: setupTex(cC, true),
    alphaMap: setupTex(aC, false),
    bumpMap: setupTex(bC, false)
  };
}

// Biến dạng đỉnh tất định tạo múi lông xoăn mềm trên lớp lõi
function applyCurlDisplacement(geo, { amp = 0.0040, freq = 52, quietFn = null } = {}) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const q = quietFn ? quietFn(x, y, z) : 1.0;
    if (q <= 0.001) continue;

    const w1 = Math.sin(x * freq + y * freq * 0.72 + z * freq * 0.54) * Math.cos(z * freq * 0.88 - x * freq * 0.45);
    const w2 = Math.sin(y * freq * 1.38 - z * freq * 0.94 + 1.3) * Math.cos(x * freq * 1.24 + y * freq * 0.42);
    const w3 = Math.cos(z * freq * 1.92 + x * freq * 1.15 - y * freq * 0.86 + 2.6);
    const d = (w1 * 0.48 + w2 * 0.34 + w3 * 0.18) * amp * q;

    pos.setXYZ(
      i,
      x + norm.getX(i) * d,
      y + norm.getY(i) * d,
      z + norm.getZ(i) * d
    );
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// Tạo lớp vỏ shell đẩy dọc theo pháp tuyến đỉnh (khóa đáy belly deltaY >= 0, giảm dần về 0 quanh mắt/mũi)
function buildShellGeometry(coreGeo, offset, { lockBottomY = null, quietFn = null, gravityDrop = 0 } = {}) {
  const geo = coreGeo.clone();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);

    const q = quietFn ? quietFn(x, y, z) : 1.0;
    const effOffset = offset * q;

    const dx = nx * effOffset;
    let dy = ny * effOffset - gravityDrop * effOffset;
    const dz = nz * effOffset;

    if (lockBottomY !== null && y < lockBottomY + 0.022) {
      const lockT = THREE.MathUtils.clamp((lockBottomY + 0.022 - y) / 0.022, 0, 1);
      if (dy < 0) dy *= (1.0 - lockT);
    }

    let finalY = y + dy;
    if (lockBottomY !== null && finalY < lockBottomY) {
      finalY = lockBottomY;
    }

    pos.setXYZ(i, x + dx, finalY, z + dz);
  }
  pos.needsUpdate = true;
  return geo;
}

// Dựng khối thân/tai ống cong bo tròn khép kín 2 đầu (giữ kiểm tra tự động hướng pháp tuyến ra ngoài)
function buildClosedCurvedLoft(curve, radiusFn, segU = 34, segV = 22) {
  const frames = curve.computeFrenetFrames(segU, false);
  const pos = [];
  const uvs = [];
  const idx = [];
  const vTmp = new THREE.Vector3();

  for (let i = 0; i <= segU; i++) {
    const t = i / segU;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const { rx, ry, flattenBottom = -999 } = radiusFn(t);

    for (let j = 0; j <= segV; j++) {
      const a = (j / segV) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      vTmp.copy(center).addScaledVector(N, ca * rx).addScaledVector(B, sa * ry);
      if (flattenBottom > -10 && vTmp.y < flattenBottom) {
        vTmp.y = flattenBottom + Math.max(0, (vTmp.y - flattenBottom) * 0.2);
      }
      pos.push(vTmp.x, vTmp.y, vTmp.z);
      uvs.push(t * 2.0, (j / segV) * 1.4);
    }
  }

  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * (segV + 1) + j;
      const b = a + segV + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  // Tự động kiểm tra hướng pháp tuyến tại vòng giữa -> đảm bảo 100% mặt hướng ra ngoài
  const midI = Math.floor(segU * 0.5);
  const midCenter = curve.getPointAt(midI / segU);
  const sampleQuad = midI * segV;
  const ia = idx[sampleQuad * 6];
  const ib = idx[sampleQuad * 6 + 1];
  const ic = idx[sampleQuad * 6 + 2];
  const va = new THREE.Vector3(pos[ia * 3], pos[ia * 3 + 1], pos[ia * 3 + 2]);
  const vb = new THREE.Vector3(pos[ib * 3], pos[ib * 3 + 1], pos[ib * 3 + 2]);
  const vc = new THREE.Vector3(pos[ic * 3], pos[ic * 3 + 1], pos[ic * 3 + 2]);
  const triN = new THREE.Vector3().subVectors(vb, va).cross(new THREE.Vector3().subVectors(vc, va));
  const outDir = va.clone().sub(midCenter);
  if (triN.dot(outDir) < 0) {
    for (let k = 0; k < idx.length; k += 3) {
      const tmp = idx[k + 1];
      idx[k + 1] = idx[k + 2];
      idx[k + 2] = tmp;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Dựng 1 cụm lông xoăn 3D bông tròn mềm (gợn sóng nhẹ đều, không vót nhọn gây gai/nanh)
function buildSculptedCurlTuft(rx, ry, rz, twist = 0.22, seedOffset = 0) {
  const geo = new THREE.SphereGeometry(1, 16, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = y * twist;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const nx = x * ca - z * sa;
    const nz = x * sa + z * ca;
    const ripple = 1.0 + 0.065 * Math.sin(x * 6.5 + y * 5.2 + seedOffset) * Math.cos(z * 6.0 - y * 4.4);
    pos.setXYZ(i, nx * rx * ripple, y * ry * ripple, nz * rz * ripple);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createSleepZTexture(charText, fontSize = 64) {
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
  const poodleGroup = new THREE.Group(); // Pivot đáy tại minY = 0 đặt khít mặt váy xếp ly
  const breathingGroup = new THREE.Group();
  poodleGroup.add(breathingGroup);

  const furTex = createShellFurTextures(8423);
  const usePhysicalSheen = 'sheen' in new THREE.MeshPhysicalMaterial();

  const makeFurMat = ({
    color,
    emissive = FUR_EMISSIVE_HEX,
    emissiveIntensity,
    roughness = 0.92,
    sheen = 0.65,
    sheenRoughness = 0.78,
    sheenColor = '#ffe4bc',
    bumpScale = 0.020,
    alphaTest = 0
  }) => {
    const base = {
      map: furTex.map,
      bumpMap: furTex.bumpMap,
      bumpScale,
      roughness,
      metalness: 0.0,
      color,
      emissive,
      emissiveIntensity,
      transparent: false,
      depthWrite: true,
      side: THREE.FrontSide
    };
    if (alphaTest > 0) {
      base.alphaMap = furTex.alphaMap;
      base.alphaTest = alphaTest;
    }
    if (usePhysicalSheen) {
      return new THREE.MeshPhysicalMaterial({
        ...base,
        clearcoat: 0.0,
        sheen,
        sheenRoughness,
        sheenColor: new THREE.Color(sheenColor)
      });
    }
    return new THREE.MeshStandardMaterial(base);
  };

  // Lớp lõi (Layer 0): đặc kín, ấm kem bơ dịu làm bóng rãnh chân lông tự nhiên
  const poodleMainMat = makeFurMat({
    color: '#f5e4ca',
    emissive: FUR_EMISSIVE_HEX,
    emissiveIntensity: 0.46, // src/main.js lerp 0.46 (OFF) -> 0.24 (ON)
    roughness: 0.94,
    sheen: 0.70,
    sheenRoughness: 0.78,
    sheenColor: '#ffe3b8',
    bumpScale: 0.021
  });
  const poodleShadeMat = makeFurMat({
    color: '#ebd4b6',
    emissive: FUR_EMISSIVE_HEX,
    emissiveIntensity: 0.38, // src/main.js lerp 0.38 (OFF) -> 0.19 (ON)
    roughness: 0.95,
    sheen: 0.62,
    sheenRoughness: 0.80,
    sheenColor: '#f8d8a8',
    bumpScale: 0.019
  });

  // 6 tầng vỏ lông shell fur (alphaTest tăng dần [0.18..0.72], sáng dần #f0ddc2 -> #fff6e6, không transparent)
  const shellMats = SHELL_ALPHA_TESTS.map((at, idx) => {
    const t = idx / (SHELL_LAYER_COUNT - 1);
    return makeFurMat({
      color: SHELL_ALBEDOS[idx],
      emissive: FUR_EMISSIVE_HEX,
      emissiveIntensity: 0.46 * (0.80 + 0.20 * t),
      roughness: THREE.MathUtils.lerp(0.94, 0.90, t),
      sheen: THREE.MathUtils.lerp(0.68, 0.82, t),
      sheenRoughness: THREE.MathUtils.lerp(0.78, 0.70, t),
      sheenColor: '#ffe5be',
      bumpScale: THREE.MathUtils.lerp(0.022, 0.018, t),
      alphaTest: at
    });
  });

  // Vật liệu cụm lông xoăn 3D nổi (hòa sắc giữa tầng 4–6)
  const tuftMat = makeFurMat({
    color: '#fcf2e2',
    emissive: FUR_EMISSIVE_HEX,
    emissiveIntensity: 0.44,
    roughness: 0.91,
    sheen: 0.78,
    sheenRoughness: 0.72,
    sheenColor: '#ffe5be',
    bumpScale: 0.020
  });
  const tuftShadeMat = makeFurMat({
    color: '#f4e3ca',
    emissive: FUR_EMISSIVE_HEX,
    emissiveIntensity: 0.39,
    roughness: 0.93,
    sheen: 0.70,
    sheenRoughness: 0.76,
    sheenColor: '#f8d8a8',
    bumpScale: 0.019
  });

  const noseMat = new THREE.MeshStandardMaterial({
    color: '#1b120f',
    roughness: 0.50,
    metalness: 0.02
  });
  const eyeClosedMat = new THREE.MeshStandardMaterial({
    color: '#23150f',
    roughness: 0.66,
    metalness: 0.0
  });

  // Helper gắn lớp lõi + 6 tầng vỏ shell fur vào parent
  const addFurryMesh = (parent, coreGeo, coreMat, opts = {}) => {
    const {
      shells = SHELL_LAYER_COUNT,
      thickness = SHELL_TOTAL_THICKNESS,
      lockBottomY = null,
      quietFn = null,
      gravityDrop = 0.08,
      pos = null,
      rot = null
    } = opts;
    const holder = pos || rot ? new THREE.Group() : parent;
    if (holder !== parent) {
      if (pos) holder.position.set(pos[0], pos[1], pos[2]);
      if (rot) holder.rotation.set(rot[0], rot[1], rot[2]);
      parent.add(holder);
    }

    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    holder.add(coreMesh);

    for (let l = 1; l <= shells; l++) {
      const matIdx = Math.min(SHELL_LAYER_COUNT - 1, Math.round(((l - 1) / Math.max(1, shells - 1)) * (SHELL_LAYER_COUNT - 1)));
      const offset = thickness * (l / shells);
      const sGeo = buildShellGeometry(coreGeo, offset, { lockBottomY, quietFn, gravityDrop });
      holder.add(new THREE.Mesh(sGeo, shellMats[matIdx]));
    }
    return holder;
  };

  const makeEllipsoidGeo = (rx, ry, rz, { segW = 24, segH = 18, amp = 0.0036, freq = 52, quietFn = null } = {}) => {
    const geo = new THREE.SphereGeometry(1, segW, segH);
    geo.scale(rx, ry, rz);
    applyCurlDisplacement(geo, { amp, freq, quietFn });
    return geo;
  };

  // Mặt nạ giảm shell quanh mặt trước (mắt u u & mũi) để ngũ quan luôn sắc nét, không bị lông lấp
  const headFaceQuiet = (_x, y, z) => {
    if (z <= 0.018) return 1.0;
    const fz = THREE.MathUtils.clamp((z - 0.018) / 0.026, 0, 1);
    const fy = THREE.MathUtils.clamp(1.0 - Math.abs(y - 0.002) / 0.040, 0, 1);
    const fx = THREE.MathUtils.clamp(1.0 - Math.abs(_x) / 0.052, 0, 1);
    return 1.0 - 0.88 * fz * fy * fx;
  };

  // =========================================================================
  // 1) THÂN TEACUP CUỘN CHỮ C GỌN (~70% bề ngang cũ, đáy bụng phẳng minY = 0)
  // =========================================================================
  const bodyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.074, 0.056,  0.020), // Ngực nối mượt vào cổ/đầu
    new THREE.Vector3(-0.024, 0.072, -0.016), // Vai & lưng trước
    new THREE.Vector3( 0.026, 0.074, -0.020), // Giữa lưng đầy tròn
    new THREE.Vector3( 0.078, 0.068,  0.002), // Hông sau
    new THREE.Vector3( 0.082, 0.048,  0.040)  // Cuộn gập sát đùi sau
  ]);
  const bodyLoftGeo = buildClosedCurvedLoft(bodyCurve, (t) => {
    const cap = Math.sin(Math.pow(THREE.MathUtils.clamp(t, 0, 1), 0.86) * Math.PI);
    const bulge = 0.88 + 0.22 * Math.sin(t * Math.PI);
    return {
      rx: Math.max(0.006, 0.060 * bulge * Math.pow(Math.max(0, cap), 0.34)),
      ry: Math.max(0.006, 0.052 * bulge * Math.pow(Math.max(0, cap), 0.34)),
      flattenBottom: 0.002
    };
  }, 34, 22);
  applyCurlDisplacement(bodyLoftGeo, {
    amp: 0.0040,
    freq: 52,
    quietFn: (_x, y) => (y < 0.016 ? 0.15 : 1.0)
  });
  addFurryMesh(breathingGroup, bodyLoftGeo, poodleMainMat, {
    shells: SHELL_LAYER_COUNT,
    thickness: SHELL_TOTAL_THICKNESS,
    lockBottomY: 0.0,
    gravityDrop: 0.10
  });

  // Đế bụng ấm lót kín lòng cuộn chữ C (minY = 0)
  const bellyGeo = makeEllipsoidGeo(0.088, 0.040, 0.058, {
    segW: 22, segH: 16, amp: 0.0028, freq: 48,
    quietFn: (_x, y) => (y < -0.020 ? 0.1 : 0.8)
  });
  addFurryMesh(breathingGroup, bellyGeo, poodleShadeMat, {
    shells: 4,
    thickness: 0.011,
    lockBottomY: -0.040, // Khớp pos.y = 0.040 -> world local minY >= 0.0
    gravityDrop: 0.06,
    pos: [0.008, 0.040, 0.006]
  });

  // Đỉnh lưng tròn đầy để tay cô gái vuốt êm
  const backMergeGeo = makeEllipsoidGeo(0.076, 0.042, 0.048, { segW: 22, segH: 16, amp: 0.0038, freq: 54 });
  addFurryMesh(breathingGroup, backMergeGeo, poodleMainMat, {
    shells: SHELL_LAYER_COUNT,
    thickness: 0.015,
    gravityDrop: 0.08,
    pos: [0.014, 0.078, -0.010]
  });

  // 2) CHÂN TRƯỚC GẬP DƯỚI CẰM & ĐÙI SAU CO SÁT THÂN
  const addPaw = (x, y, z, rx, ry, rz, rotY = 0) => {
    const pGeo = makeEllipsoidGeo(rx, ry, rz, { segW: 16, segH: 12, amp: 0.0026, freq: 56 });
    addFurryMesh(breathingGroup, pGeo, poodleShadeMat, {
      shells: 3,
      thickness: 0.008,
      lockBottomY: -y,
      gravityDrop: 0.04,
      pos: [x, y, z],
      rot: [0, rotY, 0]
    });
  };
  addPaw(-0.082, 0.022, 0.052, 0.026, 0.019, 0.032, 0.22);
  addPaw(-0.042, 0.021, 0.062, 0.024, 0.018, 0.030, 0.08);
  addPaw( 0.058, 0.034, 0.046, 0.039, 0.028, 0.035, -0.18);
  addPaw( 0.022, 0.021, 0.062, 0.024, 0.018, 0.028, -0.12);

  // 3) ĐUÔI POM-POM BÊN PHẢI (local +X) + 3 sculpted curl tufts
  const tailGeo = makeEllipsoidGeo(0.028, 0.027, 0.028, { segW: 18, segH: 14, amp: 0.0038, freq: 62 });
  const tailHolder = addFurryMesh(breathingGroup, tailGeo, poodleMainMat, {
    shells: 4,
    thickness: 0.011,
    gravityDrop: 0.04,
    pos: [0.114, 0.072, -0.008]
  });

  // =========================================================================
  // 4) ĐẦU TRÒN TO TEACUP BÊN TRÁI (local -X), NGẨNG ~12° & HƯỚNG CAMERA ~25°
  // =========================================================================
  const headPivot = new THREE.Group();
  headPivot.position.set(-0.078, 0.098, 0.036);
  headPivot.rotation.set(-0.20, 0.44, -0.04); // Ngẩng thoáng ~11.5° (-X pitch) + mở ~25° (+Y yaw) về phía camera
  breathingGroup.add(headPivot);

  const headCoreGeo = makeEllipsoidGeo(0.060, 0.055, 0.055, {
    segW: 28, segH: 22, amp: 0.0034, freq: 52,
    quietFn: headFaceQuiet
  });
  addFurryMesh(headPivot, headCoreGeo, poodleMainMat, {
    shells: SHELL_LAYER_COUNT,
    thickness: SHELL_TOTAL_THICKNESS,
    quietFn: headFaceQuiet,
    gravityDrop: 0.05,
    pos: [0, 0.003, 0]
  });

  // Chỏm lông xoăn phồng đặc trưng trên đỉnh đầu (topknot)
  const topknotGeo = makeEllipsoidGeo(0.045, 0.032, 0.041, { segW: 22, segH: 16, amp: 0.0044, freq: 58 });
  addFurryMesh(headPivot, topknotGeo, poodleMainMat, {
    shells: 5,
    thickness: 0.013,
    gravityDrop: 0.03,
    pos: [0, 0.050, 0.002]
  });

  // 2 tai dài rủ xoăn mềm ôm sát hai bên đầu
  for (const s of [-1, 1]) {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.050,  0.026, -0.004),
      new THREE.Vector3(s * 0.060, -0.006,  0.000),
      new THREE.Vector3(s * 0.062, -0.038,  0.006),
      new THREE.Vector3(s * 0.054, -0.060,  0.012)
    ]);
    const earGeo = buildClosedCurvedLoft(earCurve, (t) => {
      const cap = Math.sin(Math.pow(THREE.MathUtils.clamp(t, 0, 1), 0.82) * Math.PI);
      const flare = 0.85 + 0.34 * Math.sin(t * Math.PI * 0.78);
      return {
        rx: Math.max(0.005, 0.023 * flare * Math.pow(Math.max(0, cap), 0.38)),
        ry: Math.max(0.005, 0.028 * flare * Math.pow(Math.max(0, cap), 0.38))
      };
    }, 18, 14);
    applyCurlDisplacement(earGeo, { amp: 0.0038, freq: 60 });
    addFurryMesh(headPivot, earGeo, poodleShadeMat, {
      shells: 4,
      thickness: 0.011,
      gravityDrop: 0.12
    });
  }

  // Mõm ngắn tròn bông + cằm nhỏ (giảm shell tối đa để mũi & mắt u u nổi nét rõ ràng)
  const muzzleQuiet = (_x, _y, z) => (z > 0.006 ? 0.12 : 0.45);
  const muzzleGeo = makeEllipsoidGeo(0.029, 0.022, 0.027, {
    segW: 20, segH: 14, amp: 0.0016, freq: 58,
    quietFn: muzzleQuiet
  });
  addFurryMesh(headPivot, muzzleGeo, poodleMainMat, {
    shells: 3,
    thickness: 0.006,
    quietFn: muzzleQuiet,
    gravityDrop: 0.02,
    pos: [0, -0.011, 0.046]
  });

  const chinGeo = makeEllipsoidGeo(0.020, 0.013, 0.019, { segW: 14, segH: 10, amp: 0.0015, freq: 58 });
  addFurryMesh(headPivot, chinGeo, poodleShadeMat, {
    shells: 2,
    thickness: 0.005,
    gravityDrop: 0.02,
    pos: [0, -0.025, 0.042]
  });

  // =========================================================================
  // 5) 16 SCULPTED 3D CURL TUFTS (topknot 5 + tai trái 3 + tai phải 3 + má 2 + đuôi 3)
  // Bọc thêm 1 lớp shell xù mảnh quanh mỗi cụm để hòa liền mạch vào bộ lông shell fur
  // =========================================================================
  const addTuft = (parent, x, y, z, rx, ry, rz, rotX, rotY, rotZ, mat, seedOff) => {
    const geo = buildSculptedCurlTuft(rx, ry, rz, 0.22, seedOff);
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.set(rotX, rotY, rotZ);
    holder.add(new THREE.Mesh(geo, mat));
    const fuzzGeo = buildShellGeometry(geo, 0.0055, { gravityDrop: 0.04 });
    holder.add(new THREE.Mesh(fuzzGeo, shellMats[3]));
    parent.add(holder);
  };

  // Topknot (5 tufts)
  addTuft(headPivot,  0.000, 0.068,  0.004, 0.024, 0.018, 0.022,  0.10,  0.15,  0.00, tuftMat, 0.5);
  addTuft(headPivot, -0.028, 0.059,  0.005, 0.022, 0.017, 0.021,  0.08, -0.35,  0.30, tuftMat, 1.3);
  addTuft(headPivot,  0.028, 0.059,  0.005, 0.022, 0.017, 0.021,  0.08,  0.35, -0.30, tuftMat, 2.1);
  addTuft(headPivot, -0.015, 0.060, -0.022, 0.022, 0.017, 0.022, -0.22, -0.20,  0.15, tuftShadeMat, 2.9);
  addTuft(headPivot,  0.015, 0.060, -0.022, 0.022, 0.017, 0.022, -0.22,  0.20, -0.15, tuftShadeMat, 3.7);

  // 2 tai rủ (3 tufts mỗi bên = 6 tufts)
  for (const s of [-1, 1]) {
    const baseSeed = s < 0 ? 4.4 : 6.8;
    addTuft(headPivot, s * 0.063,  0.002,  0.008, 0.020, 0.022, 0.020,  0.18, s * 0.2, -s * 0.20, tuftMat, baseSeed);
    addTuft(headPivot, s * 0.069, -0.030,  0.005, 0.021, 0.023, 0.020,  0.12, s * 0.2, -s * 0.16, tuftShadeMat, baseSeed + 0.8);
    addTuft(headPivot, s * 0.057, -0.056,  0.012, 0.019, 0.020, 0.019, -0.08, s * 0.3,  s * 0.12, tuftShadeMat, baseSeed + 1.6);
  }

  // 2 má phúng phính (2 tufts tròn lồng sâu hai bên má thấp, tách khỏi mõm để KHÔNG lòi như nanh)
  addTuft(headPivot, -0.044, -0.014, 0.014, 0.022, 0.019, 0.022, 0.08, -0.35,  0.12, tuftMat, 9.2);
  addTuft(headPivot,  0.044, -0.014, 0.014, 0.022, 0.019, 0.022, 0.08,  0.35, -0.12, tuftMat, 10.0);

  // Đuôi pom-pom (3 tufts)
  addTuft(tailHolder,  0.014, 0.016, -0.008, 0.019, 0.018, 0.019,  0.25,  0.4, -0.20, tuftMat, 10.8);
  addTuft(tailHolder,  0.022, 0.000,  0.006, 0.018, 0.017, 0.018, -0.14,  0.2,  0.20, tuftShadeMat, 11.6);
  addTuft(tailHolder,  0.008, -0.012, -0.016, 0.018, 0.017, 0.018, -0.22, -0.3,  0.10, tuftShadeMat, 12.4);

  // =========================================================================
  // 6) MŨI NÂU ĐEN LÌ & ĐÔI MẮT NHẮM (u u) NHÔ RÕ NGOÀI LỚP SHELL
  // =========================================================================
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.0110, 14, 12), noseMat);
  nose.scale.set(1.26, 0.82, 0.78);
  nose.position.set(0.0, -0.004, 0.079);
  headPivot.add(nose);

  // Mắt nhắm u u rõ nét, nằm cách lớp vỏ lông mặt ngoài >= 0.004
  for (const s of [-1, 1]) {
    const eyeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.014, 0.015, 0.059),
      new THREE.Vector3(s * 0.026, 0.007, 0.062),
      new THREE.Vector3(s * 0.038, 0.014, 0.054)
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(eyeCurve, 12, 0.0038, 7, false), eyeClosedMat));
  }

  // =========================================================================
  // 7) 3 CHỮ z Z z MỜ BAY LÊN & DẠT SANG TRÁI (không cắt mặt/nơ cô gái)
  // =========================================================================
  const zSpecs = [
    { char: 'z', fontSize: 54, baseScale: 0.058, phase: 0.00 },
    { char: 'Z', fontSize: 68, baseScale: 0.074, phase: 0.33 },
    { char: 'z', fontSize: 58, baseScale: 0.064, phase: 0.66 }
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

  // 8) Hàm update(elapsedSec): thở nhẹ + đồng bộ emissive tất cả shell/tuft từ poodleMainMat + bay z Z z
  const update = (elapsedSec) => {
    const breathWave = 0.5 + 0.5 * Math.sin(elapsedSec * 1.55); // ~4.05s / nhịp thở êm
    const scaleY = 1.0 + breathWave * 0.032;
    const scaleXZ = 1.0 + breathWave * 0.016;
    breathingGroup.scale.set(scaleXZ, scaleY, scaleXZ);

    // Đồng bộ emissiveIntensity cho toàn bộ 6 tầng shell & tufts khi bật/tắt đèn trần (không cần sửa src/main.js)
    const mainEm = poodleMainMat.emissiveIntensity;
    const shadeEm = poodleShadeMat.emissiveIntensity;
    for (let i = 0; i < shellMats.length; i++) {
      const t = i / Math.max(1, shellMats.length - 1);
      shellMats[i].emissiveIntensity = mainEm * (0.80 + 0.20 * t);
    }
    tuftMat.emissiveIntensity = mainEm * 0.96;
    tuftShadeMat.emissiveIntensity = shadeEm * 1.02;

    const breathLiftY = (scaleY - 1.0) * 0.118;

    const cycleSec = 4.8;
    for (let i = 0; i < sleepSprites.length; i++) {
      const s = sleepSprites[i];
      const u = ((elapsedSec / cycleSec) + s.phase) % 1.0;
      let op;
      if (u < 0.20) op = (u / 0.20) * 0.54;
      else if (u < 0.68) op = 0.54;
      else op = ((1.0 - u) / 0.32) * 0.54;

      s.mat.opacity = op;
      const swayX = Math.sin(u * Math.PI * 2.4 + i * 1.7) * 0.018;
      s.sprite.position.set(
        -0.105 - u * 0.175 + swayX,
        0.178 + u * 0.255,
        0.072 + u * 0.020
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
