import * as THREE from 'three';
import { createSeededRandom } from '../utils/math.js';

// =========================================================================
// Ổ NGỦ ÊM ÁI CHO BÉ TEACUP POODLE (đặt trực tiếp trên sàn gỗ, minY = 0)
// Kích thước khớp tỷ lệ Teacup Poodle Box3 [0.284, 0.167, 0.184]:
// - Lòng nệm bầu dục: ~0.430 x 0.264 (~1.51× pw, ~1.43× pd)
// - Thành gối xanh rêu #1f4026 khuyết mặt trước (+Z) hạ thấp ~41% làm lối vào
// - Chăn len đỏ đô #722F37 vắt bên hông + xương bông + bóng len + bát sứ nhỏ
// =========================================================================
const MOSS_GREEN = '#1f4026';
const BOW_WINE = '#722F37';
const CREAM_FLEECE = '#f8ecd6';
const OATMEAL_BONE = '#eee0c4';
const YARN_GOLD = '#c99642';
const CERAMIC_IVORY = '#f0e6d6';
const KIBBLE_BROWN = '#6e4326';

const INNER_RX = 0.215;
const INNER_RZ = 0.132;
const BOLSTER_CX = 0.262;
const BOLSTER_CZ = 0.180;
const BOLSTER_HALF_THICK = 0.048;
const BOLSTER_H_BACK = 0.205;
const BOLSTER_H_FRONT = 0.084; // ~41% chiều cao thành sau

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function getBolsterHeightAtAngle(u) {
  const absU = Math.abs(Math.atan2(Math.sin(u), Math.cos(u)));
  const frontCut = 1.0 - smoothstep(0.16, 0.94, absU);
  return THREE.MathUtils.lerp(BOLSTER_H_BACK, BOLSTER_H_FRONT, frontCut);
}

function getCushionTopY(x, z) {
  const rn = Math.hypot(x / (INNER_RX + 0.013), z / (INNER_RZ + 0.013));
  const dome = Math.sqrt(Math.max(0.0, 1.0 - Math.min(1.0, rn) * Math.min(1.0, rn) * 0.62));
  const dimple = 0.014 * Math.exp(-rn * rn * 3.8);
  return Math.max(0.020, 0.086 * dome - dimple);
}

// CanvasTexture vải nhung/nỉ xanh rêu dệt mịn (256x256, seamless)
function createMossVelvetTextures(seed = 4109) {
  const drawSize = 512;
  const size = 256;
  const sc = size / drawSize;
  const cC = document.createElement('canvas'); cC.width = cC.height = size;
  const bC = document.createElement('canvas'); bC.width = bC.height = size;
  const rC = document.createElement('canvas'); rC.width = rC.height = size;
  const cCtx = cC.getContext('2d'); cCtx.scale(sc, sc);
  const bCtx = bC.getContext('2d'); bCtx.scale(sc, sc);
  const rCtx = rC.getContext('2d'); rCtx.scale(sc, sc);

  cCtx.fillStyle = MOSS_GREEN;
  cCtx.fillRect(0, 0, drawSize, drawSize);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, drawSize, drawSize);
  rCtx.fillStyle = '#ebebeb'; // ~0.92
  rCtx.fillRect(0, 0, drawSize, drawSize);

  const rng = createSeededRandom(seed);
  // Sợi dệt mịn chéo dọc/ngang
  for (let y = 0; y < drawSize; y += 4) {
    const shade = rng() > 0.5 ? 'rgba(54,94,62,0.22)' : 'rgba(18,38,22,0.22)';
    cCtx.fillStyle = shade;
    cCtx.fillRect(0, y, drawSize, 2);
    bCtx.fillStyle = rng() > 0.5 ? 'rgba(165,165,165,0.28)' : 'rgba(95,95,95,0.28)';
    bCtx.fillRect(0, y, drawSize, 2);
  }
  for (let x = 0; x < drawSize; x += 4) {
    const shade = rng() > 0.5 ? 'rgba(58,98,66,0.16)' : 'rgba(16,34,20,0.16)';
    cCtx.fillStyle = shade;
    cCtx.fillRect(x, 0, 2, drawSize);
  }
  // Loang nhung mềm tự nhiên
  for (let i = 0; i < 280; i++) {
    const px = rng() * drawSize;
    const py = rng() * drawSize;
    const rad = 14 + rng() * 28;
    const g = cCtx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(62,108,70,0.14)' : 'rgba(15,32,18,0.16)');
    g.addColorStop(1, 'rgba(31,64,38,0)');
    cCtx.fillStyle = g;
    cCtx.beginPath(); cCtx.arc(px, py, rad, 0, Math.PI * 2); cCtx.fill();

    const rg = rCtx.createRadialGradient(px, py, 2, px, py, rad);
    rg.addColorStop(0, rng() > 0.5 ? 'rgba(228,228,228,0.25)' : 'rgba(246,246,246,0.25)');
    rg.addColorStop(1, 'rgba(235,235,235,0)');
    rCtx.fillStyle = rg;
    rCtx.beginPath(); rCtx.arc(px, py, rad, 0, Math.PI * 2); rCtx.fill();
  }

  const wrap = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  };
  return { map: wrap(cC, true), bumpMap: wrap(bC), roughnessMap: wrap(rC) };
}

// CanvasTexture vải lông cừu trắng kem ấm cho lòng nệm (256x256, seamless)
function createCreamFleeceTextures(seed = 5381) {
  const drawSize = 512;
  const size = 256;
  const sc = size / drawSize;
  const cC = document.createElement('canvas'); cC.width = cC.height = size;
  const bC = document.createElement('canvas'); bC.width = bC.height = size;
  const cCtx = cC.getContext('2d'); cCtx.scale(sc, sc);
  const bCtx = bC.getContext('2d'); bCtx.scale(sc, sc);

  cCtx.fillStyle = '#ead9be';
  cCtx.fillRect(0, 0, drawSize, drawSize);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, drawSize, drawSize);

  const rng = createSeededRandom(seed);
  for (let i = 0; i < 950; i++) {
    const cx = rng() * drawSize;
    const cy = rng() * drawSize;
    const r = 6 + rng() * 11;
    const bright = rng() > 0.35;
    for (const ox of [-drawSize, 0, drawSize]) {
      for (const oy of [-drawSize, 0, drawSize]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -r * 2 || px > drawSize + r * 2 || py < -r * 2 || py > drawSize + r * 2) continue;
        const cg = cCtx.createRadialGradient(px - r * 0.18, py - r * 0.18, r * 0.08, px, py, r);
        cg.addColorStop(0, bright ? 'rgba(255,247,232,0.72)' : 'rgba(246,232,208,0.62)');
        cg.addColorStop(0.65, 'rgba(235,216,186,0.40)');
        cg.addColorStop(1, 'rgba(222,199,165,0)');
        cCtx.fillStyle = cg;
        cCtx.beginPath(); cCtx.arc(px, py, r, 0, Math.PI * 2); cCtx.fill();

        const bg = bCtx.createRadialGradient(px, py, r * 0.08, px, py, r);
        bg.addColorStop(0, bright ? 'rgba(232,232,232,0.70)' : 'rgba(192,192,192,0.60)');
        bg.addColorStop(1, 'rgba(90,90,90,0)');
        bCtx.fillStyle = bg;
        bCtx.beginPath(); bCtx.arc(px, py, r, 0, Math.PI * 2); bCtx.fill();
      }
    }
  }

  const wrap = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.4, 1.8);
    return tex;
  };
  return { map: wrap(cC, true), bumpMap: wrap(bC) };
}

// CanvasTexture dệt len gân nổi cho chăn đỏ đô #722F37 (256x256, seamless)
function createKnitThrowTextures() {
  const size = 256;
  const cC = document.createElement('canvas'); cC.width = cC.height = size;
  const bC = document.createElement('canvas'); bC.width = bC.height = size;
  const cCtx = cC.getContext('2d');
  const bCtx = bC.getContext('2d');

  cCtx.fillStyle = BOW_WINE;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  const cols = 24;
  const rows = 30;
  const cw = size / cols;
  const rh = size / rows;
  for (let i = 0; i < cols; i++) {
    const x0 = i * cw + cw * 0.5;
    for (let j = 0; j < rows; j++) {
      const y0 = j * rh + rh * 0.5;
      // Mũi đan chữ V mềm
      cCtx.strokeStyle = 'rgba(154, 72, 82, 0.34)';
      cCtx.lineWidth = 2.6;
      cCtx.lineCap = 'round';
      cCtx.beginPath();
      cCtx.moveTo(x0 - cw * 0.30, y0 - rh * 0.36);
      cCtx.lineTo(x0, y0 + rh * 0.28);
      cCtx.lineTo(x0 + cw * 0.30, y0 - rh * 0.36);
      cCtx.stroke();

      cCtx.strokeStyle = 'rgba(58, 18, 24, 0.36)';
      cCtx.lineWidth = 2.0;
      cCtx.beginPath();
      cCtx.moveTo(x0 - cw * 0.44, y0 - rh * 0.36);
      cCtx.lineTo(x0 - cw * 0.44, y0 + rh * 0.40);
      cCtx.stroke();

      bCtx.strokeStyle = 'rgba(225,225,225,0.52)';
      bCtx.lineWidth = 3.0;
      bCtx.lineCap = 'round';
      bCtx.beginPath();
      bCtx.moveTo(x0 - cw * 0.30, y0 - rh * 0.36);
      bCtx.lineTo(x0, y0 + rh * 0.28);
      bCtx.lineTo(x0 + cw * 0.30, y0 - rh * 0.36);
      bCtx.stroke();
    }
  }

  const wrap = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.0, 2.2);
    return tex;
  };
  return { map: wrap(cC, true), bumpMap: wrap(bC) };
}

// CanvasTexture bóng len vàng mật ong quấn sợi chéo (128x128)
function createYarnBallTextures(seed = 9103) {
  const drawSize = 256;
  const size = 128;
  const sc = size / drawSize;
  const cC = document.createElement('canvas'); cC.width = cC.height = size;
  const bC = document.createElement('canvas'); bC.width = bC.height = size;
  const cCtx = cC.getContext('2d'); cCtx.scale(sc, sc);
  const bCtx = bC.getContext('2d'); bCtx.scale(sc, sc);

  cCtx.fillStyle = YARN_GOLD;
  cCtx.fillRect(0, 0, drawSize, drawSize);
  bCtx.fillStyle = '#555555';
  bCtx.fillRect(0, 0, drawSize, drawSize);

  const rng = createSeededRandom(seed);
  for (let i = 0; i < 48; i++) {
    const y = rng() * drawSize;
    const slope = (rng() - 0.5) * 180;
    const bright = rng() > 0.45;
    cCtx.strokeStyle = bright ? 'rgba(242,202,126,0.52)' : 'rgba(138,94,32,0.48)';
    cCtx.lineWidth = 3.2 + rng() * 2.2;
    cCtx.beginPath();
    cCtx.moveTo(-20, y - slope);
    cCtx.bezierCurveTo(drawSize * 0.33, y - slope * 0.2, drawSize * 0.66, y + slope * 0.2, drawSize + 20, y + slope);
    cCtx.stroke();

    bCtx.strokeStyle = bright ? 'rgba(235,235,235,0.62)' : 'rgba(120,120,120,0.45)';
    bCtx.lineWidth = 3.6;
    bCtx.beginPath();
    bCtx.moveTo(-20, y - slope);
    bCtx.bezierCurveTo(drawSize * 0.33, y - slope * 0.2, drawSize * 0.66, y + slope * 0.2, drawSize + 20, y + slope);
    bCtx.stroke();
  }

  const wrap = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };
  return { map: wrap(cC, true), bumpMap: wrap(bC) };
}

function verifyOutwardWinding(geo, isPointInsideFn) {
  const pos = geo.attributes.position;
  const idx = geo.index;
  if (!idx) return;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), n = new THREE.Vector3(), mid = new THREE.Vector3();
  let outwardVotes = 0;
  let total = 0;
  for (let i = 0; i < idx.count; i += 12) {
    a.fromBufferAttribute(pos, idx.getX(i));
    b.fromBufferAttribute(pos, idx.getX(i + 1));
    c.fromBufferAttribute(pos, idx.getX(i + 2));
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    n.crossVectors(ab, ac).normalize();
    mid.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    if (isPointInsideFn(mid, n)) outwardVotes--;
    else outwardVotes++;
    total++;
  }
  if (total > 0 && outwardVotes < 0) {
    for (let i = 0; i < idx.count; i += 3) {
      const tmp = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, tmp);
    }
    idx.needsUpdate = true;
  }
}

// Dựng thành gối bầu dục kín 360°, hạ mượt mặt trước (+Z) làm lối bước vào
function buildBolsterGeometry(segU = 72, segV = 28) {
  const pos = [];
  const uvs = [];
  const idx = [];
  const v = new THREE.Vector3();

  for (let i = 0; i <= segU; i++) {
    const tu = i / segU;
    const u = tu * Math.PI * 2; // 0 = front (+Z)
    const sinU = Math.sin(u);
    const cosU = Math.cos(u);
    const cx = sinU * BOLSTER_CX;
    const cz = cosU * BOLSTER_CZ;

    // Pháp tuyến hướng ra ngoài theo elip
    const nx = sinU / BOLSTER_CX;
    const nz = cosU / BOLSTER_CZ;
    const nLen = Math.hypot(nx, nz) || 1;
    const rx = nx / nLen;
    const rz = nz / nLen;

    const topY = getBolsterHeightAtAngle(u);
    const midH = topY * 0.44;
    const effThick = BOLSTER_HALF_THICK * (0.94 + 0.08 * (topY / BOLSTER_H_BACK));

    for (let j = 0; j <= segV; j++) {
      const tv = j / segV;
      const a = tv * Math.PI * 2; // 0 = outer mid, PI/2 = top crown, PI = inner mid, 3PI/2 = floor
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const radialOff = Math.sign(ca) * Math.pow(Math.abs(ca), 0.72) * effThick;
      let py;
      if (sa >= 0) {
        py = midH + Math.pow(sa, 0.72) * (topY - midH);
      } else {
        py = midH * (1.0 - Math.pow(-sa, 0.65));
      }
      py = Math.max(0.0, py);
      v.set(cx + rx * radialOff, py, cz + rz * radialOff);
      pos.push(v.x, v.y, v.z);
      uvs.push(tu * 4.0, tv * 1.2);
    }
  }

  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * (segV + 1) + j;
      const b = a + segV + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);

  // Kiểm tra pháp tuyến mặt ngoài luôn hướng ra xa đường tâm thành gối
  verifyOutwardWinding(geo, (mid, n) => {
    const u = Math.atan2(mid.x / BOLSTER_CX, mid.z / BOLSTER_CZ);
    const cx = Math.sin(u) * BOLSTER_CX;
    const cz = Math.cos(u) * BOLSTER_CZ;
    const cy = getBolsterHeightAtAngle(u) * 0.44;
    const out = new THREE.Vector3(mid.x - cx, mid.y - cy, mid.z - cz);
    return n.dot(out) < 0;
  });
  geo.computeVertexNormals();
  return geo;
}

// Dựng đường chỉ viền gân mảnh dọc mép trên ngoài thành gối
function buildPipingGeometry(segU = 72) {
  const pts = [];
  for (let i = 0; i < segU; i++) {
    const u = (i / segU) * Math.PI * 2;
    const sinU = Math.sin(u);
    const cosU = Math.cos(u);
    const cx = sinU * BOLSTER_CX;
    const cz = cosU * BOLSTER_CZ;
    const nx = sinU / BOLSTER_CX;
    const nz = cosU / BOLSTER_CZ;
    const nLen = Math.hypot(nx, nz) || 1;
    const topY = getBolsterHeightAtAngle(u);
    const midH = topY * 0.44;
    const a = 0.72; // vai trên ngoài
    const effThick = BOLSTER_HALF_THICK * (0.94 + 0.08 * (topY / BOLSTER_H_BACK));
    const rOff = Math.pow(Math.cos(a), 0.72) * effThick + 0.002;
    const py = midH + Math.pow(Math.sin(a), 0.72) * (topY - midH);
    pts.push(new THREE.Vector3(cx + (nx / nLen) * rOff, py, cz + (nz / nLen) * rOff));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, segU, 0.007, 7, true);
}

// Dựng lòng nệm kem ấm áp khít 360° trong thành gối, có vết lõm tròn dịu ở giữa
function buildInnerCushionGeometry(segR = 20, segA = 56) {
  const rx = INNER_RX + 0.013;
  const rz = INNER_RZ + 0.013;
  const pos = [];
  const uvs = [];
  const idx = [];

  for (let ir = 0; ir <= segR; ir++) {
    const tr = ir / segR;
    for (let ia = 0; ia <= segA; ia++) {
      const ta = ia / segA;
      const a = ta * Math.PI * 2;
      const px = Math.sin(a) * rx * tr;
      const pz = Math.cos(a) * rz * tr;
      const py = getCushionTopY(px, pz);
      pos.push(px, py, pz);
      uvs.push(0.5 + (px / (rx * 2)), 0.5 + (pz / (rz * 2)));
    }
  }
  for (let ir = 0; ir < segR; ir++) {
    for (let ia = 0; ia < segA; ia++) {
      const a = ir * (segA + 1) + ia;
      const b = a + segA + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  verifyOutwardWinding(geo, (_mid, n) => n.y < 0);
  geo.computeVertexNormals();
  return geo;
}

// Dựng dải chăn len dày 3D vắt mượt từ lòng nệm -> qua thành bên trái trước (-X, +Z) -> rủ xuống sàn gỗ
function buildDrapedThrowGeometry(throwAngle = -1.24) {
  const sinU = Math.sin(throwAngle);
  const cosU = Math.cos(throwAngle);
  const cx = sinU * BOLSTER_CX;
  const cz = cosU * BOLSTER_CZ;
  const nx = sinU / BOLSTER_CX;
  const nz = cosU / BOLSTER_CZ;
  const nLen = Math.hypot(nx, nz) || 1;
  const outX = nx / nLen;
  const outZ = nz / nLen;
  const tanX = -outZ;
  const tanZ = outX;

  const topY = getBolsterHeightAtAngle(throwAngle);
  const midH = topY * 0.44;
  const effThick = BOLSTER_HALF_THICK * (0.94 + 0.08 * (topY / BOLSTER_H_BACK));
  const pad = 0.015; // Vượt sạch đường chỉ piping (+0.009) để 0% lộ chấm xanh xuyên mặt chăn

  // Đường cong mặt cắt của chăn (từ trong nệm -> vắt qua đỉnh thành -> rủ xuống chạm sàn y = 0.006)
  const ptAt = (rOff, y) => new THREE.Vector3(cx + outX * rOff, y, cz + outZ * rOff);
  const innerEnd = ptAt(-effThick - 0.072, 0.0);
  innerEnd.y = getCushionTopY(innerEnd.x, innerEnd.z) + 0.011;
  const innerMid = ptAt(-effThick - 0.025, 0.0);
  innerMid.y = getCushionTopY(innerMid.x, innerMid.z) + 0.016;

  const spinePts = [
    innerEnd,
    innerMid,
    ptAt(-effThick - pad, midH + 0.014),
    ptAt(-effThick * 0.72 - pad * 0.7, topY + pad * 0.95),
    ptAt(0.0, topY + pad + 0.009),
    ptAt(effThick * 0.72 + pad * 0.75, topY + pad + 0.008),
    ptAt(effThick + pad + 0.014, midH + 0.020),
    ptAt(effThick + 0.036, midH * 0.45),
    ptAt(effThick + 0.070, 0.012),
    ptAt(effThick + 0.114, 0.010)
  ];
  const spineCurve = new THREE.CatmullRomCurve3(spinePts);

  const segU = 34; // chiều dài dải chăn
  const segW = 14; // chiều rộng vắt ngang
  const halfW = 0.105;
  const thickness = 0.013;

  // Lấy lưới mặt trên + mặt dưới khép kín biên bằng các mặt hông
  const topPts = [];
  const botPts = [];
  const uvs = [];
  for (let i = 0; i <= segU; i++) {
    const tu = i / segU;
    const p = spineCurve.getPointAt(tu);
    const tang = spineCurve.getTangentAt(tu).normalize();
    const normal = new THREE.Vector3(
      tang.y * tanZ - tang.z * 0,
      tang.z * tanX - tang.x * tanZ,
      tang.x * 0 - tang.y * tanX
    ).normalize();
    // Đảm bảo normal hướng lên/ra ngoài thay vì chui vào trong ổ
    if (normal.y * 0.65 + (normal.x * outX + normal.z * outZ) * 0.75 < 0) normal.negate();

    const widthScale = 0.90 + 0.16 * Math.sin(tu * Math.PI * 0.92);
    const foldAmp = 0.006 * smoothstep(0.45, 0.95, tu);
    for (let j = 0; j <= segW; j++) {
      const tw = j / segW;
      const wOff = (tw - 0.5) * 2.0 * halfW * widthScale;
      const edgeDrop = Math.pow(Math.abs(tw - 0.5) * 2.0, 2.2) * 0.004;
      const ripple = Math.sin(tw * Math.PI * 3.0 + tu * 2.4) * foldAmp;
      const bx = p.x + tanX * wOff;
      const bz = p.z + tanZ * wOff;
      const by = Math.max(0.006, p.y - edgeDrop);
      const tPos = new THREE.Vector3(bx + normal.x * (thickness * 0.5 + ripple), Math.max(0.008, by + normal.y * (thickness * 0.5 + ripple)), bz + normal.z * (thickness * 0.5 + ripple));
      const bPos = new THREE.Vector3(bx - normal.x * (thickness * 0.5 - ripple), Math.max(0.001, by - normal.y * (thickness * 0.5 - ripple)), bz - normal.z * (thickness * 0.5 - ripple));
      topPts.push(tPos);
      botPts.push(bPos);
      uvs.push(tw * 1.1, tu * 2.2);
    }
  }

  const rowStride = segW + 1;
  const nVerts = topPts.length;
  const pos = [];
  const fullUvs = [];
  const idx = [];
  for (let k = 0; k < nVerts; k++) { pos.push(topPts[k].x, topPts[k].y, topPts[k].z); fullUvs.push(uvs[k * 2], uvs[k * 2 + 1]); }
  for (let k = 0; k < nVerts; k++) { pos.push(botPts[k].x, botPts[k].y, botPts[k].z); fullUvs.push(uvs[k * 2], uvs[k * 2 + 1]); }

  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segW; j++) {
      const a = i * rowStride + j;
      const b = a + rowStride;
      // Top surface
      idx.push(a, b, a + 1, b, b + 1, a + 1);
      // Bottom surface (reversed)
      const aa = nVerts + a;
      const bb = nVerts + b;
      idx.push(aa, aa + 1, bb, bb, aa + 1, bb + 1);
    }
  }
  // Side rims
  for (let i = 0; i < segU; i++) {
    // Left edge (j = 0)
    const tl0 = i * rowStride, tl1 = (i + 1) * rowStride;
    const bl0 = nVerts + tl0, bl1 = nVerts + tl1;
    idx.push(tl0, bl0, tl1, tl1, bl0, bl1);
    // Right edge (j = segW)
    const tr0 = i * rowStride + segW, tr1 = (i + 1) * rowStride + segW;
    const br0 = nVerts + tr0, br1 = nVerts + tr1;
    idx.push(tr0, tr1, br0, tr1, br1, br0);
  }
  // Front/Back caps
  for (let j = 0; j < segW; j++) {
    const tf0 = j, tf1 = j + 1, bf0 = nVerts + j, bf1 = nVerts + j + 1;
    idx.push(tf0, tf1, bf0, tf1, bf1, bf0);
    const tb0 = segU * rowStride + j, tb1 = tb0 + 1, bb0 = nVerts + tb0, bb1 = nVerts + tb1;
    idx.push(tb0, bb0, tb1, tb1, bb0, bb1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(fullUvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function createDogBed() {
  const group = new THREE.Group();
  group.name = 'dogBedGroup';

  const mossTex = createMossVelvetTextures(4109);
  const fleeceTex = createCreamFleeceTextures(5381);
  const knitTex = createKnitThrowTextures();
  const yarnTex = createYarnBallTextures(9103);
  const makeMat = (opts) => {
    const clean = { ...opts };
    delete clean.sheen;
    delete clean.sheenRoughness;
    delete clean.sheenColor;
    return new THREE.MeshStandardMaterial(clean);
  };

  // Bảng vật liệu đồng bộ phòng khách & an toàn dưới ngưỡng Bloom 0.88
  const mossMat = makeMat({
    color: '#ffffff',
    map: mossTex.map,
    bumpMap: mossTex.bumpMap,
    bumpScale: 0.012,
    roughnessMap: mossTex.roughnessMap,
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.38,
    sheenRoughness: 0.84,
    sheenColor: new THREE.Color('#486b4e'),
    emissive: '#1e3c23',
    emissiveIntensity: 0.20
  });
  const mossPipingMat = new THREE.MeshStandardMaterial({
    color: '#254a2d',
    roughness: 0.88,
    metalness: 0.0,
    emissive: '#1e3c23',
    emissiveIntensity: 0.18
  });
  const fleeceMat = makeMat({
    color: CREAM_FLEECE,
    map: fleeceTex.map,
    bumpMap: fleeceTex.bumpMap,
    bumpScale: 0.014,
    roughness: 0.94,
    metalness: 0.0,
    sheen: 0.55,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color('#ffebc8'),
    emissive: '#5a4222',
    emissiveIntensity: 0.26
  });
  const throwMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: knitTex.map,
    bumpMap: knitTex.bumpMap,
    bumpScale: 0.016,
    roughness: 0.91,
    metalness: 0.0,
    emissive: '#4d1c22',
    emissiveIntensity: 0.18
  });
  const boneMat = makeMat({
    color: OATMEAL_BONE,
    map: fleeceTex.map,
    bumpMap: fleeceTex.bumpMap,
    bumpScale: 0.008,
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.42,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color('#fff0d2'),
    emissive: '#5a4222',
    emissiveIntensity: 0.24
  });
  const stitchMat = new THREE.MeshStandardMaterial({
    color: '#8f6f4a',
    roughness: 0.92,
    metalness: 0.0,
    emissive: '#3b2b18',
    emissiveIntensity: 0.14
  });
  const yarnMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: yarnTex.map,
    bumpMap: yarnTex.bumpMap,
    bumpScale: 0.014,
    roughness: 0.92,
    metalness: 0.0,
    emissive: '#5c3f18',
    emissiveIntensity: 0.18
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: CERAMIC_IVORY,
    roughness: 0.30,
    metalness: 0.0,
    emissive: '#4a3a26',
    emissiveIntensity: 0.16
  });
  const bowlRimMat = new THREE.MeshStandardMaterial({
    color: MOSS_GREEN,
    roughness: 0.36,
    metalness: 0.0,
    emissive: '#1e3c23',
    emissiveIntensity: 0.16
  });
  const kibbleMat = new THREE.MeshStandardMaterial({
    color: KIBBLE_BROWN,
    roughness: 0.78,
    metalness: 0.0,
    emissive: '#2e1a0d',
    emissiveIntensity: 0.12
  });

  // 1) Đáy kín phẳng đặt khít floorY = 0
  const baseGeo = new THREE.CylinderGeometry(1, 1, 0.022, 48);
  baseGeo.scale(BOLSTER_CX + BOLSTER_HALF_THICK * 0.72, 1, BOLSTER_CZ + BOLSTER_HALF_THICK * 0.72);
  const baseMesh = new THREE.Mesh(baseGeo, mossMat);
  baseMesh.position.y = 0.011;
  group.add(baseMesh);

  // 2) Thành gối bầu dục xanh rêu khuyết hạ thấp mặt trước (+Z)
  group.add(new THREE.Mesh(buildBolsterGeometry(72, 28), mossMat));
  group.add(new THREE.Mesh(buildPipingGeometry(72), mossPipingMat));

  // 3) Lòng nệm trắng kem ấm áp khít 360° bên trong thành gối
  group.add(new THREE.Mesh(buildInnerCushionGeometry(20, 56), fleeceMat));

  // 4) Chăn len đỏ đô #722F37 vắt mềm qua bên hông trái-trước (dễ thấy từ camera phòng)
  group.add(new THREE.Mesh(buildDrapedThrowGeometry(-1.24), throwMat));

  // 5) Xương bông nhỏ màu kem yến mạch nằm gọn trên mặt lòng nệm
  const boneGroup = new THREE.Group();
  const boneX = -0.045;
  const boneZ = 0.016;
  const boneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.096, 16), boneMat);
  boneShaft.rotation.z = Math.PI / 2;
  boneGroup.add(boneShaft);
  for (const sx of [-0.048, 0.048]) {
    for (const sz of [-0.016, 0.016]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), boneMat);
      knob.position.set(sx, 0, sz);
      knob.scale.set(0.95, 0.88, 1.0);
      boneGroup.add(knob);
    }
  }
  const stitchBand = new THREE.Mesh(new THREE.TorusGeometry(0.0188, 0.0022, 6, 18), stitchMat);
  stitchBand.rotation.y = Math.PI / 2;
  boneGroup.add(stitchBand);

  boneGroup.position.set(boneX, getCushionTopY(boneX, boneZ) + 0.015, boneZ);
  boneGroup.rotation.set(0.04, 0.36, -0.03);
  group.add(boneGroup);

  // 6) Bóng len nhỏ màu vàng mật ong ấm nép cạnh xương bông + đoạn sợi thừa cong mềm
  const yarnX = 0.092;
  const yarnZ = -0.024;
  const yarnR = 0.036;
  const yarnBall = new THREE.Mesh(new THREE.SphereGeometry(yarnR, 20, 16), yarnMat);
  yarnBall.position.set(yarnX, getCushionTopY(yarnX, yarnZ) + yarnR * 0.82, yarnZ);
  group.add(yarnBall);

  const tailPts = [
    new THREE.Vector3(yarnX - 0.020, getCushionTopY(yarnX - 0.020, yarnZ + 0.025) + 0.005, yarnZ + 0.025),
    new THREE.Vector3(yarnX - 0.046, getCushionTopY(yarnX - 0.046, yarnZ + 0.056) + 0.004, yarnZ + 0.056),
    new THREE.Vector3(yarnX - 0.012, getCushionTopY(yarnX - 0.012, yarnZ + 0.082) + 0.004, yarnZ + 0.082)
  ];
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 14, 0.0036, 6, false), yarnMat));

  // 7) Bát sứ nhỏ đặt TRỰC TIẾP trên sàn gỗ (minY = 0) ở góc trước–phải cạnh ổ
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(0.36, 0, 0.19);
  group.add(bowlGroup);

  const bowlProf = [
    new THREE.Vector2(0.000, 0.000),
    new THREE.Vector2(0.062, 0.000),
    new THREE.Vector2(0.068, 0.010),
    new THREE.Vector2(0.072, 0.038),
    new THREE.Vector2(0.074, 0.050),
    new THREE.Vector2(0.070, 0.056),
    new THREE.Vector2(0.063, 0.056),
    new THREE.Vector2(0.061, 0.046),
    new THREE.Vector2(0.056, 0.014),
    new THREE.Vector2(0.000, 0.010)
  ];
  const bowlMesh = new THREE.Mesh(new THREE.LatheGeometry(bowlProf, 32), ceramicMat);
  bowlGroup.add(bowlMesh);

  // Viền chỉ xanh rêu đậm mảnh quanh miệng bát sứ
  const bowlTrim = new THREE.Mesh(new THREE.TorusGeometry(0.067, 0.0038, 8, 32), bowlRimMat);
  bowlTrim.rotation.x = Math.PI / 2;
  bowlTrim.position.y = 0.055;
  bowlGroup.add(bowlTrim);

  // Lớp hạt thức ăn nâu ấm bên trong lòng bát
  const kibbleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.052, 0.012, 20), kibbleMat);
  kibbleBase.position.y = 0.024;
  bowlGroup.add(kibbleBase);
  const kRng = createSeededRandom(6123);
  const kGeo = new THREE.SphereGeometry(0.0075, 8, 6);
  kGeo.scale(1.2, 0.72, 1.0);
  const kInst = new THREE.InstancedMesh(kGeo, kibbleMat, 26);
  const kDummy = new THREE.Object3D();
  for (let i = 0; i < 26; i++) {
    const ang = kRng() * Math.PI * 2;
    const rad = Math.sqrt(kRng()) * 0.044;
    const yOff = 0.030 + (1.0 - rad / 0.048) * 0.009 + kRng() * 0.003;
    kDummy.position.set(Math.cos(ang) * rad, yOff, Math.sin(ang) * rad);
    kDummy.rotation.set(kRng() * 0.4, kRng() * Math.PI, kRng() * 0.4);
    kDummy.updateMatrix();
    kInst.setMatrixAt(i, kDummy.matrix);
  }
  kInst.instanceMatrix.needsUpdate = true;
  bowlGroup.add(kInst);

  // Bảng điều khiển emissive đồng bộ công tắc đèn trần (mọi giá trị << ngưỡng Bloom 0.88)
  const emissiveSpecs = [
    { mat: mossMat, off: 0.20, on: 0.06 },
    { mat: mossPipingMat, off: 0.18, on: 0.05 },
    { mat: fleeceMat, off: 0.26, on: 0.07 },
    { mat: throwMat, off: 0.18, on: 0.05 },
    { mat: boneMat, off: 0.24, on: 0.06 },
    { mat: stitchMat, off: 0.14, on: 0.04 },
    { mat: yarnMat, off: 0.18, on: 0.05 },
    { mat: ceramicMat, off: 0.16, on: 0.05 },
    { mat: bowlRimMat, off: 0.16, on: 0.05 },
    { mat: kibbleMat, off: 0.12, on: 0.04 }
  ];

  const setCeilingLight = (blendOrBool) => {
    const b = typeof blendOrBool === 'boolean' ? (blendOrBool ? 1 : 0) : THREE.MathUtils.clamp(blendOrBool, 0, 1);
    for (let i = 0; i < emissiveSpecs.length; i++) {
      const s = emissiveSpecs[i];
      s.mat.emissiveIntensity = THREE.MathUtils.lerp(s.off, s.on, b);
    }
  };

  setCeilingLight(false);

  return { group, setCeilingLight };
}
