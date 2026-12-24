import * as THREE from 'three';
import { TWO_PI } from '../config.js?v=perf-lite-1';
import { createSeededRandom } from '../utils/math.js';

// =========================================================================
// Procedural Environment Map (PMREM) cho quả châu, hộp quà & ngôi sao (GIỮ NGUYÊN)
// =========================================================================
export function createProceduralEnvMap(ctx) {
  const { renderer } = ctx;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const domeGeo = new THREE.SphereGeometry(20, 32, 16);
  const domeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#08282f'),
    side: THREE.BackSide
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const addLightCard = (color, intensity, pos, scale) => {
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(scale[0], scale[1]),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide
      })
    );
    card.position.set(pos[0], pos[1], pos[2]);
    card.lookAt(0, 0, 0);
    envScene.add(card);
  };

  addLightCard('#fff9eb', 7.2, [-5.5, 8.5, 9.5], [2.0, 2.0]);
  addLightCard('#ffd98c', 4.0, [8.0, 5.5, 7.5], [2.8, 1.8]);
  addLightCard('#89e3f0', 1.9, [-9.0, 6.0, -7.0], [5.5, 3.8]);
  addLightCard('#ffb94f', 2.8, [5.0, 2.0, -9.0], [3.2, 2.2]);
  addLightCard('#ffbf69', 1.5, [0.0, -7.0, 3.5], [9.5, 9.5]);

  const rand = createSeededRandom(77);
  for (let i = 0; i < 16; i++) {
    const a = rand() * TWO_PI;
    const y = -1.5 + rand() * 7.5;
    const r = 8.5 + rand() * 2.5;
    addLightCard('#ffd275', 4.2, [Math.cos(a) * r, y, Math.sin(a) * r], [0.38, 0.38]);
  }

  const envRT = pmrem.fromScene(envScene, 0.014);
  pmrem.dispose();
  domeGeo.dispose();
  domeMat.dispose();
  return envRT.texture;
}

