import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG, TWO_PI } from '../config.js';
import { clamp, createSeededRandom, easeOutBack } from '../utils/math.js';

export function buildGiftBoxesAndRug(ctx) {
  const { scene, metallicEnvMap, createCozyCircularRug } = ctx;

  // =========================================================================
  // 3. HỘP QUÀ 3D QUANH GỐC CÂY TRÊN THẢM (Đỏ Ruby, Vàng Champagne, Xanh Thông)
  // =========================================================================
  const giftBoxesAnimated = [];
  const giftFootprintsForRug = [];

  function createGiftBoxes() {
    const count = clamp(CONFIG.giftCount, 0, 16);
    const rand = createSeededRandom(1225);

    // Bố cục góc tự nhiên theo các cụm ấm cúng quanh chân cây trên thảm tròn (bán kính thảm ~2.58)
    // Các hộp gần tán lá dưới (r ~ 1.78 - 1.98) có chiều cao thấp (< 0.30) để cành thông xoay phía trên mượt mà không chạm;
    // các hộp cao hơn nằm ở vòng ngoài (r ~ 2.05 - 2.34) vẫn nằm gọn đẹp trên tấm thảm.
    const presetLayout = [
      { angle: -0.52, r: 2.16, w: 0.46, h: 0.36, d: 0.42, rotY: 0.32, style: 0 },
      { angle: -0.76, r: 1.88, w: 0.34, h: 0.24, d: 0.34, rotY: -0.25, style: 2 },
      { angle: -0.28, r: 1.84, w: 0.32, h: 0.22, d: 0.38, rotY: 0.65, style: 1 },

      { angle: 0.46,  r: 2.18, w: 0.48, h: 0.38, d: 0.44, rotY: -0.38, style: 1 },
      { angle: 0.72,  r: 2.04, w: 0.38, h: 0.28, d: 0.36, rotY: 0.22, style: 0 },
      { angle: 0.22,  r: 1.86, w: 0.33, h: 0.23, d: 0.32, rotY: -0.72, style: 2 },

      { angle: 1.38,  r: 2.14, w: 0.44, h: 0.33, d: 0.40, rotY: 0.48, style: 3 },
      { angle: -1.42, r: 2.12, w: 0.42, h: 0.32, d: 0.40, rotY: -0.52, style: 4 },
      { angle: 2.45,  r: 2.10, w: 0.44, h: 0.34, d: 0.42, rotY: 0.18, style: 0 },
      { angle: -2.35, r: 2.08, w: 0.40, h: 0.30, d: 0.38, rotY: -0.30, style: 2 }
    ];

    const boxMatCache = new Map();
    const ribbonMatCache = new Map();

    const getBoxMat = (hex) => {
      if (!boxMatCache.has(hex)) {
        boxMatCache.set(
          hex,
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness: 0.46,
            metalness: 0.12,
            envMap: metallicEnvMap,
            envMapIntensity: 0.55
          })
        );
      }
      return boxMatCache.get(hex);
    };

    const getRibbonMat = (hex) => {
      if (!ribbonMatCache.has(hex)) {
        ribbonMatCache.set(
          hex,
          new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(hex),
            roughness: 0.22,
            metalness: 0.72,
            clearcoat: 0.7,
            clearcoatRoughness: 0.12,
            envMap: metallicEnvMap,
            envMapIntensity: 1.35
          })
        );
      }
      return ribbonMatCache.get(hex);
    };

    for (let i = 0; i < count; i++) {
      const spec = i < presetLayout.length
        ? presetLayout[i]
        : {
            angle: (i / count) * TWO_PI + (rand() - 0.5) * 0.2,
            r: 1.92 + rand() * 0.32,
            w: 0.34 + rand() * 0.12,
            h: 0.23 + rand() * 0.10,
            d: 0.34 + rand() * 0.12,
            rotY: (rand() - 0.5) * 1.4,
            style: i % CONFIG.colors.giftBoxes.length
          };

      const palette = CONFIG.colors.giftBoxes[spec.style % CONFIG.colors.giftBoxes.length];
      const bMat = getBoxMat(palette.box);
      const rMat = getRibbonMat(palette.ribbon);

      const { w, h, d } = spec;
      const x = Math.sin(spec.angle) * spec.r;
      const z = Math.cos(spec.angle) * spec.r;

      giftFootprintsForRug.push({ x, z, w, d });

      // Gộp các mặt hộp + nắp hộp thành 1 mesh, và toàn bộ ruy-băng + nơ thành 1 mesh để tối ưu draw call
      const bodyH = h * 0.84;
      const lidH = h * 0.20;
      const lidW = w * 1.055;
      const lidD = d * 1.055;

      const bodyGeo = new THREE.BoxGeometry(w, bodyH, d);
      bodyGeo.translate(0, bodyH * 0.5, 0);

      const lidGeo = new THREE.BoxGeometry(lidW, lidH, lidD);
      lidGeo.translate(0, h - lidH * 0.5, 0);

      const mergedBoxGeo = mergeGeometries([bodyGeo, lidGeo]);
      bodyGeo.dispose();
      lidGeo.dispose();

      // Dải ruy-băng chữ thập ôm thân hộp + nắp hộp + 4 cánh nơ mềm phía trên
      const ribW = Math.min(w, d) * 0.17;
      const ribParts = [];

      const ribBodyX = new THREE.BoxGeometry(ribW, bodyH + 0.004, d + 0.010);
      ribBodyX.translate(0, bodyH * 0.5, 0);
      ribParts.push(ribBodyX);

      const ribBodyZ = new THREE.BoxGeometry(w + 0.010, bodyH + 0.004, ribW);
      ribBodyZ.translate(0, bodyH * 0.5, 0);
      ribParts.push(ribBodyZ);

      const ribLidX = new THREE.BoxGeometry(ribW * 1.04, lidH + 0.010, lidD + 0.012);
      ribLidX.translate(0, h - lidH * 0.5, 0);
      ribParts.push(ribLidX);

      const ribLidZ = new THREE.BoxGeometry(lidW + 0.012, lidH + 0.010, ribW * 1.04);
      ribLidZ.translate(0, h - lidH * 0.5, 0);
      ribParts.push(ribLidZ);

      // Nơ 4 cánh bên trên nắp hộp
      const bowR = Math.min(w, d) * 0.16;
      for (let b = 0; b < 4; b++) {
        const ba = (b * Math.PI) / 2 + Math.PI / 4;
        const loop = new THREE.TorusGeometry(bowR, ribW * 0.24, 7, 14);
        loop.scale(1.25, 0.72, 0.65);
        loop.rotateZ(0.38);
        loop.rotateY(ba);
        loop.translate(
          Math.cos(ba) * bowR * 0.78,
          h + bowR * 0.36,
          Math.sin(ba) * bowR * 0.78
        );
        ribParts.push(loop);
      }

      const knot = new THREE.SphereGeometry(ribW * 0.42, 10, 8);
      knot.scale(1, 0.75, 1);
      knot.translate(0, h + ribW * 0.22, 0);
      ribParts.push(knot);

      const mergedRibGeo = mergeGeometries(ribParts);
      ribParts.forEach((g) => g.dispose());

      const giftGroup = new THREE.Group();
      giftGroup.position.set(x, 0.027, z);
      giftGroup.rotation.y = spec.rotY;
      giftGroup.add(new THREE.Mesh(mergedBoxGeo, bMat));
      giftGroup.add(new THREE.Mesh(mergedRibGeo, rMat));

      giftGroup.visible = false;
      giftGroup.scale.setScalar(0);
      scene.add(giftGroup);

      giftBoxesAnimated.push({
        obj: giftGroup,
        baseScale: 1.0,
        delay: CONFIG.giftAppearTime + i * CONFIG.giftStagger,
        duration: CONFIG.giftGrowDuration,
        ease: (t) => easeOutBack(t, 1.52)
      });
    }
  }

  createGiftBoxes();
  // Trải thảm tròn dưới chân cây kèm bóng tiếp xúc khớp vị trí từng hộp quà
  scene.add(createCozyCircularRug(giftFootprintsForRug));

  return { giftBoxesAnimated, giftFootprintsForRug };
}
