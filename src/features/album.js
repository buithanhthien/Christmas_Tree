import * as THREE from 'three';
import { CONFIG } from '../config.js?v=perf-lite-1';
import { clamp, createSeededRandom, easeOutCubic, easeInOutCubic } from '../utils/math.js';

export function createAlbumFeature(ctx) {
  const {
    renderer,
    scene,
    camera,
    controls,
    safeState,
    safeRoot,
    safeDoorRoot,
    safeCompartmentLayout,
    upperShelfHitbox,
    lowerShelfHitbox,
    scrollGroup,
    scrollGlow,
    scrollSparkles,
    scrollContactShadow,
    createBeveledBox,
    vaultState
  } = ctx;

  let albumIsOpen = false;
  let albumClosing = false;
  let albumState = 0;
  let albumRoot = null;
  let albumShadow = null;
  let albumVisualMeshes = [];
  let albumClosedHitbox = null;
  let albumOpenHitbox = null;
  let albumCoverPivot = null;
  let albumBackCoverPivot = null;
  let albumBackLiner = null;
  let albumBackCoverCorners = null;
  let albumPaperBlock = null;
  let albumBottomCover = null;
  let albumBottomCoverFace = null;
  let albumSpine = null;
  let albumCoverGlow = null;
  let albumCoverSparkles = null;
  let albumSheets = [];
  let albumFaceMaterials = [];
  let albumTextures = [];
  let albumTurn = null;
  let albumCameraTransition = null;
  let albumSavedCameraPosition = null;
  let albumSavedTarget = null;
  let albumSavedCameraUp = null;
  let albumBackdropPlane = null;
  let albumBackdropMaterial = null;
  let albumViewCameraPose = null;
  let albumStowStarted = false;
  const safeOutNormal = new THREE.Vector3();
  const albumPullOutPos = new THREE.Vector3();
  const albumOpenPos = new THREE.Vector3();
  const albumRestQuaternion = new THREE.Quaternion();
  const albumPullOutQuaternion = new THREE.Quaternion();
  const albumOpenQuaternion = new THREE.Quaternion();
  let albumHomeY = 0;
  const albumRestPos = new THREE.Vector3();
  let albumRestRotY = Math.PI - 0.22;
  let albumPageWidth = 0.40;
  let albumPageHeight = 0.52;

  function positionAlbumInSafe() {
    if (!albumRoot || !safeRoot || !safeCompartmentLayout) return;
    if (albumRoot.parent) albumRoot.parent.remove(albumRoot);
    safeRoot.add(albumRoot);
    albumRestRotY = Math.PI - 0.22;
    albumRoot.rotation.set(0, albumRestRotY, 0);
    albumRoot.position.set(safeCompartmentLayout.centerX, 0, 0);
    safeRoot.updateMatrixWorld(true);
    albumRoot.updateMatrixWorld(true);
    const albumBounds = new THREE.Box3();
    for (const visualMesh of albumVisualMeshes) albumBounds.expandByObject(visualMesh);
    albumRoot.position.y += safeCompartmentLayout.lowerFloorY - albumBounds.min.y + 0.004;
    albumRestPos.copy(albumRoot.position);
    albumHomeY = albumRestPos.y;

    if (albumShadow && albumShadow.parent) {
      albumShadow.parent.remove(albumShadow);
      safeRoot.add(albumShadow);
      albumRoot.updateMatrixWorld(true);
      const finalAlbumBounds = new THREE.Box3();
      for (const visualMesh of albumVisualMeshes) finalAlbumBounds.expandByObject(visualMesh);
      const center = finalAlbumBounds.getCenter(new THREE.Vector3());
      const shadowLocal = safeRoot.worldToLocal(new THREE.Vector3(center.x, center.y, center.z));
      albumShadow.position.set(
        shadowLocal.x,
        safeCompartmentLayout.lowerFloorY + 0.002,
        shadowLocal.z
      );
      albumShadow.rotation.order = 'YXZ';
      albumShadow.rotation.set(-Math.PI / 2, albumRestRotY, 0);
    }
    if (albumClosedHitbox) albumClosedHitbox.visible = false;
    setAlbumSheetLayout();
    safeRoot.updateMatrixWorld(true);
  }

  function createAlbumPaperCanvas(width, height, seed) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const rand = createSeededRandom(seed);
    const paper = ctx.createLinearGradient(0, 0, width, height);
    paper.addColorStop(0, '#e8dcc5');
    paper.addColorStop(0.52, '#dfd2ba');
    paper.addColorStop(1, '#d4c3a7');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < width * height / 170; i++) {
      ctx.fillStyle = `rgba(94, 62, 33, ${rand() * 0.075})`;
      ctx.fillRect(rand() * width, rand() * height, 1 + rand() * 2, 1);
    }
    const edge = ctx.createRadialGradient(
      width * 0.5, height * 0.46, height * 0.16,
      width * 0.5, height * 0.46, height * 0.78
    );
    edge.addColorStop(0, 'rgba(255, 249, 229, 0)');
    edge.addColorStop(1, 'rgba(106, 65, 33, 0.19)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(126, 87, 47, 0.64)';
    ctx.lineWidth = Math.max(2, width * 0.003);
    ctx.strokeRect(width * 0.045, height * 0.032, width * 0.91, height * 0.936);
    ctx.strokeStyle = 'rgba(184, 142, 77, 0.60)';
    ctx.lineWidth = Math.max(1, width * 0.0015);
    ctx.strokeRect(width * 0.058, height * 0.045, width * 0.884, height * 0.91);
    return { canvas, ctx };
  }

  function addAlbumWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(/\s+/);
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = word;
        y += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, y);
    return y;
  }

  function createAlbumTexture(canvas) {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = true;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    albumTextures.push(texture);
    return texture;
  }

  function configureAlbumPageTexture(texture) {
    texture.flipY = true;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    texture.needsUpdate = true;
    return texture;
  }

  function orientAlbumBackTexture(texture) {
    const backTexture = texture.clone();
    backTexture.flipY = true;
    backTexture.repeat.x = -1;
    backTexture.offset.x = 1;
    backTexture.needsUpdate = true;
    albumTextures.push(backTexture);
    return backTexture;
  }

  function createAlbumPlaceholderArt(ctx, x, y, width, height, filename) {
    const sky = ctx.createLinearGradient(x, y, x + width, y + height);
    sky.addColorStop(0, '#526b76');
    sky.addColorStop(0.58, '#b7c5bd');
    sky.addColorStop(1, '#e3d6b8');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, width, height);
    const aurora = ctx.createLinearGradient(x, y, x + width, y + height * 0.72);
    aurora.addColorStop(0, 'rgba(73, 135, 117, 0.02)');
    aurora.addColorStop(0.52, 'rgba(141, 181, 139, 0.55)');
    aurora.addColorStop(1, 'rgba(227, 193, 128, 0.02)');
    ctx.fillStyle = aurora;
    ctx.beginPath();
    ctx.moveTo(x, y + height * 0.40);
    ctx.bezierCurveTo(x + width * 0.24, y + height * 0.18, x + width * 0.60, y + height * 0.64, x + width, y + height * 0.29);
    ctx.lineTo(x + width, y + height * 0.53);
    ctx.bezierCurveTo(x + width * 0.62, y + height * 0.77, x + width * 0.33, y + height * 0.30, x, y + height * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 239, 193, 0.84)';
    ctx.beginPath();
    ctx.arc(x + width * 0.76, y + height * 0.22, Math.min(width, height) * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d1d5c9';
    ctx.beginPath();
    ctx.moveTo(x, y + height * 0.69);
    ctx.quadraticCurveTo(x + width * 0.32, y + height * 0.42, x + width * 0.61, y + height * 0.70);
    ctx.quadraticCurveTo(x + width * 0.80, y + height * 0.50, x + width, y + height * 0.68);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#75877b';
    ctx.beginPath();
    ctx.moveTo(x, y + height * 0.81);
    ctx.quadraticCurveTo(x + width * 0.38, y + height * 0.61, x + width * 0.66, y + height * 0.82);
    ctx.quadraticCurveTo(x + width * 0.84, y + height * 0.71, x + width, y + height * 0.79);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.closePath();
    ctx.fill();

    const iconX = x + width * 0.5;
    const iconY = y + height * 0.51;
    const iconSize = Math.min(width, height) * 0.105;
    ctx.strokeStyle = 'rgba(255, 249, 229, 0.8)';
    ctx.lineWidth = Math.max(2, iconSize * 0.07);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(iconX - iconSize * 0.55, iconY - iconSize * 0.34, iconSize * 1.1, iconSize * 0.72, iconSize * 0.10);
    ctx.moveTo(iconX - iconSize * 0.28, iconY - iconSize * 0.34);
    ctx.lineTo(iconX - iconSize * 0.13, iconY - iconSize * 0.52);
    ctx.lineTo(iconX + iconSize * 0.18, iconY - iconSize * 0.52);
    ctx.lineTo(iconX + iconSize * 0.31, iconY - iconSize * 0.34);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(iconX, iconY, iconSize * 0.20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 249, 229, 0.96)';
    ctx.font = `600 ${Math.max(14, width * 0.045)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(filename, iconX, y + height * 0.91);
    ctx.font = `500 ${Math.max(11, width * 0.029)}px system-ui, sans-serif`;
    ctx.fillText('Ảnh chưa tải được', iconX, y + height * 0.98);
  }

  function createAlbumPhotoPageCanvas(page, pageIndex, bitmaps) {
    const mobile = window.innerWidth < 600;
    const width = mobile ? 768 : 1024;
    const height = mobile ? 1024 : 1360;
    const { canvas, ctx } = createAlbumPaperCanvas(width, height, 2026 + pageIndex * 31);
    const photos = Array.isArray(page.photos) ? page.photos.slice(0, 3) : [];
    const count = Math.max(photos.length, 1);
    const centers = count === 3 ? [0.18, 0.50, 0.82] : count === 1 ? [0.50] : [0.29, 0.71];
    const cardWidth = width * (count === 3 ? 0.265 : count === 1 ? 0.68 : 0.44);

    photos.forEach((photo, index) => {
      const bitmap = bitmaps[index] || null;
      let photoSource = bitmap;
      let photoWidth = bitmap ? (bitmap.width || bitmap.naturalWidth) : 0;
      let photoHeight = bitmap ? (bitmap.height || bitmap.naturalHeight) : 0;
      const rotateDeg = ((Number(photo.rotateDeg) || 0) % 360 + 360) % 360;
      if (bitmap && (rotateDeg !== 0 || photo.flipX)) {
        const radians = rotateDeg * Math.PI / 180;
        const rotatedWidth = Math.ceil(Math.abs(photoWidth * Math.cos(radians)) + Math.abs(photoHeight * Math.sin(radians)));
        const rotatedHeight = Math.ceil(Math.abs(photoWidth * Math.sin(radians)) + Math.abs(photoHeight * Math.cos(radians)));
        const rotatedCanvas = document.createElement('canvas');
        rotatedCanvas.width = rotatedWidth;
        rotatedCanvas.height = rotatedHeight;
        const rotatedContext = rotatedCanvas.getContext('2d');
        rotatedContext.translate(rotatedWidth / 2, rotatedHeight / 2);
        rotatedContext.rotate(radians);
        rotatedContext.scale(photo.flipX ? -1 : 1, 1);
        rotatedContext.drawImage(bitmap, -photoWidth / 2, -photoHeight / 2, photoWidth, photoHeight);
        photoSource = rotatedCanvas;
        photoWidth = rotatedWidth;
        photoHeight = rotatedHeight;
      }
      const aspect = photoSource ? photoWidth / photoHeight : 0.74;
      const imageAspect = aspect < 0.92 ? 0.74 : aspect > 1.12 ? Math.min(aspect, 1.36) : 1;
      const imageWidth = cardWidth * 0.86;
      const imageHeight = imageWidth / imageAspect;
      const footer = cardWidth * 0.18;
      const cardHeight = imageHeight + footer + cardWidth * 0.13;
      const centerX = width * (count === 2 ? (index === 0 ? 0.27 : 0.73) : centers[index]);
      const centerY = height * (count === 2 ? (index === 0 ? 0.38 : 0.62) : 0.515);
      const angle = (((pageIndex * 7 + index * 5) % 7) - 3) * Math.PI / 180;

      ctx.save();
      ctx.translate(centerX, centerY + (index % 2 ? height * 0.012 : 0));
      ctx.rotate(angle);
      ctx.shadowColor = 'rgba(45, 28, 17, 0.30)';
      ctx.shadowBlur = width * 0.018;
      ctx.shadowOffsetY = width * 0.010;
      ctx.fillStyle = '#e6dfd3';
      ctx.fillRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight);
      ctx.shadowColor = 'transparent';
      const imageX = -imageWidth / 2;
      const imageY = -cardHeight / 2 + cardWidth * 0.065;
      if (photoSource) {
        const scale = Math.max(imageWidth / photoWidth, imageHeight / photoHeight);
        const sourceWidth = imageWidth / scale;
        const sourceHeight = imageHeight / scale;
        const sourceX = (photoWidth - sourceWidth) * 0.5;
        const cropBiasY = clamp(
          Number.isFinite(photo.cropBiasY) ? photo.cropBiasY : (aspect < 0.92 ? 0.31 : 0.5),
          0,
          1
        );
        const sourceY = (photoHeight - sourceHeight) * cropBiasY;
        ctx.drawImage(photoSource, sourceX, sourceY, sourceWidth, sourceHeight, imageX, imageY, imageWidth, imageHeight);
      } else {
        createAlbumPlaceholderArt(
          ctx,
          imageX,
          imageY,
          imageWidth,
          imageHeight,
          photo.fileName || photo.src || `photo-${pageIndex + 1}-${index + 1}.jpg`
        );
      }
      ctx.strokeStyle = 'rgba(82, 57, 34, 0.18)';
      ctx.lineWidth = Math.max(1, width * 0.0015);
      ctx.strokeRect(imageX, imageY, imageWidth, imageHeight);

      const tapeColor = ['rgba(142, 59, 49, 0.68)', 'rgba(183, 142, 72, 0.68)', 'rgba(67, 103, 78, 0.63)'][(pageIndex + index) % 3];
      ctx.fillStyle = tapeColor;
      ctx.save();
      ctx.translate(-cardWidth * 0.28, -cardHeight * 0.47);
      ctx.rotate(-0.15);
      ctx.fillRect(-cardWidth * 0.12, -cardWidth * 0.022, cardWidth * 0.24, cardWidth * 0.044);
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#3b2618';
      ctx.font = `600 ${Math.round(width * (count === 3 ? 0.020 : 0.023))}px "Palatino Linotype", "Book Antiqua", Georgia, serif`;
      ctx.fillText(photo.caption || '', 0, cardHeight / 2 - footer * 0.55, cardWidth * 0.9);
      ctx.fillStyle = 'rgba(83, 60, 39, 0.78)';
      ctx.font = `500 ${Math.round(width * 0.016)}px Georgia, serif`;
      ctx.fillText(photo.date || '', 0, cardHeight / 2 - cardWidth * 0.065);
      ctx.restore();
    });

    const foldWidth = width * 0.04;
    const fold = pageIndex % 2 === 0
      ? ctx.createLinearGradient(0, 0, foldWidth, 0)
      : ctx.createLinearGradient(width - foldWidth, 0, width, 0);
    if (pageIndex % 2 === 0) {
      fold.addColorStop(0, 'rgba(73, 43, 22, 0.17)');
      fold.addColorStop(1, 'rgba(73, 43, 22, 0)');
      ctx.fillStyle = fold;
      ctx.fillRect(0, 0, foldWidth, height);
    } else {
      fold.addColorStop(0, 'rgba(73, 43, 22, 0)');
      fold.addColorStop(1, 'rgba(73, 43, 22, 0.17)');
      ctx.fillStyle = fold;
      ctx.fillRect(width - foldWidth, 0, foldWidth, height);
    }
    return canvas;
  }

  function createAlbumInChair(chair, seatCushionMesh, pillowMesh) {
    const config = CONFIG.livingRoom.album;
    const pageWidth = 0.40;
    const pageHeight = 0.52;
    albumPageWidth = pageWidth;
    albumPageHeight = pageHeight;
    // Nếu vaultState.albumPageCount lẻ (nửa phải trang ảnh cuối còn trống), gộp trực tiếp Trang kết vào nửa phải đó.
    // Nếu vaultState.albumPageCount chẵn (trang ảnh cuối kín cặp), tách riêng Trang kết kèm 1 mặt trái giấy kem ấm đồng bộ.
    const hasOddTrailingPhoto = vaultState.albumPageCount % 2 === 1;
    const totalFaces = 1 + vaultState.albumPageCount + (hasOddTrailingPhoto ? 0 : 1) + 1;
    const sheetCount = Math.ceil(totalFaces / 2);
    const leatherCanvas = document.createElement('canvas');
    leatherCanvas.width = 512;
    leatherCanvas.height = 640;
    const leatherCtx = leatherCanvas.getContext('2d');
    const leatherRand = createSeededRandom(20262026);
    const leather = leatherCtx.createLinearGradient(0, 0, 512, 640);
    leather.addColorStop(0, '#482719');
    leather.addColorStop(0.48, '#361c12');
    leather.addColorStop(1, '#26130b');
    leatherCtx.fillStyle = leather;
    leatherCtx.fillRect(0, 0, 512, 640);
    for (let i = 0; i < 4200; i++) {
      leatherCtx.fillStyle = `rgba(226, 181, 112, ${leatherRand() * 0.09})`;
      leatherCtx.beginPath();
      leatherCtx.arc(leatherRand() * 512, leatherRand() * 640, 0.4 + leatherRand() * 1.4, 0, Math.PI * 2);
      leatherCtx.fill();
    }
    leatherCtx.strokeStyle = 'rgba(202, 158, 91, 0.86)';
    leatherCtx.lineWidth = 3;
    leatherCtx.strokeRect(38, 38, 436, 564);
    leatherCtx.strokeStyle = 'rgba(202, 158, 91, 0.38)';
    leatherCtx.lineWidth = 1;
    leatherCtx.strokeRect(48, 48, 416, 544);
    const leatherTexture = createAlbumTexture(leatherCanvas);

    // Emissive map riêng cho chữ nhũ vàng "Album 2026" và khung viền mảnh để nổi dịu từ xa
    const foilEmissiveCanvas = document.createElement('canvas');
    foilEmissiveCanvas.width = 512;
    foilEmissiveCanvas.height = 640;
    const foilCtx = foilEmissiveCanvas.getContext('2d');
    foilCtx.fillStyle = '#000000';
    foilCtx.fillRect(0, 0, 512, 640);
    foilCtx.strokeStyle = 'rgba(235, 188, 108, 0.72)';
    foilCtx.lineWidth = 3;
    foilCtx.strokeRect(38, 38, 436, 564);
    foilCtx.strokeStyle = 'rgba(235, 188, 108, 0.32)';
    foilCtx.lineWidth = 1;
    foilCtx.strokeRect(48, 48, 416, 544);
    foilCtx.fillStyle = '#ffd98a';
    foilCtx.textAlign = 'center';
    foilCtx.textBaseline = 'middle';
    foilCtx.font = '600 48px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    foilCtx.fillText(config.title, 256, 320);
    const foilEmissiveTexture = createAlbumTexture(foilEmissiveCanvas);

    const backFoilCanvas = document.createElement('canvas');
    backFoilCanvas.width = 512;
    backFoilCanvas.height = 640;
    const backFoilCtx = backFoilCanvas.getContext('2d');
    backFoilCtx.fillStyle = '#000000';
    backFoilCtx.fillRect(0, 0, 512, 640);
    backFoilCtx.strokeStyle = 'rgba(235, 188, 108, 0.72)';
    backFoilCtx.lineWidth = 3;
    backFoilCtx.strokeRect(38, 38, 436, 564);
    backFoilCtx.strokeStyle = 'rgba(235, 188, 108, 0.32)';
    backFoilCtx.lineWidth = 1;
    backFoilCtx.strokeRect(48, 48, 416, 544);
    const backFoilTexture = createAlbumTexture(backFoilCanvas);

    const leatherMaterial = new THREE.MeshStandardMaterial({
      color: '#fffaf0',
      map: leatherTexture,
      roughness: 0.74,
      metalness: 0.03,
      emissive: '#201007',
      emissiveIntensity: 0.14
    });

    const makeFlatCanvas = (background, detail) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 640;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, 512, 640);
      ctx.strokeStyle = 'rgba(173, 131, 69, 0.68)';
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 28, 456, 584);
      ctx.strokeStyle = 'rgba(173, 131, 69, 0.34)';
      ctx.lineWidth = 1;
      ctx.strokeRect(40, 40, 432, 560);
      if (detail) detail(ctx);
      return createAlbumTexture(canvas);
    };
    const linerTexture = makeFlatCanvas('#d6c4a4', (ctx) => {
      ctx.strokeStyle = 'rgba(136, 97, 48, 0.58)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(256, 306);
      ctx.lineTo(263, 313);
      ctx.lineTo(256, 320);
      ctx.lineTo(249, 313);
      ctx.closePath();
      ctx.stroke();
    });
    const backTexture = leatherTexture;
    const paperCanvas = document.createElement('canvas');
    paperCanvas.width = 256;
    paperCanvas.height = 256;
    const paperCtx = paperCanvas.getContext('2d');
    paperCtx.fillStyle = '#eee1c6';
    paperCtx.fillRect(0, 0, 256, 256);
    paperCtx.fillStyle = 'rgba(139, 102, 62, 0.24)';
    for (let y = 8; y < 256; y += 14) paperCtx.fillRect(0, y, 256, 1);
    const paperTexture = createAlbumTexture(paperCanvas);

    const intro = createAlbumPaperCanvas(768, 1024, 251);
    intro.ctx.textAlign = 'center';
    intro.ctx.fillStyle = '#56391f';
    intro.ctx.font = '600 72px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    intro.ctx.fillText(config.introTitle, 384, 300);
    intro.ctx.strokeStyle = 'rgba(164, 122, 59, 0.7)';
    intro.ctx.lineWidth = 2;
    intro.ctx.beginPath();
    intro.ctx.moveTo(205, 340);
    intro.ctx.lineTo(563, 340);
    intro.ctx.stroke();
    intro.ctx.textAlign = 'left';
    intro.ctx.fillStyle = '#503b28';
    intro.ctx.font = '500 40px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    addAlbumWrappedText(intro.ctx, config.introText, 150, 425, 468, 60);
    intro.ctx.fillStyle = '#9a7441';
    intro.ctx.font = '500 24px Georgia, serif';
    intro.ctx.textAlign = 'center';
    intro.ctx.fillText('✦  ✦  ✦', 384, 790);
    const introMaterial = new THREE.MeshBasicMaterial({
      map: configureAlbumPageTexture(createAlbumTexture(intro.canvas)),
      color: new THREE.Color('#e2dfd8'),
      toneMapped: true
    });

    const outro = createAlbumPaperCanvas(768, 1024, 2026);
    outro.ctx.textAlign = 'center';
    outro.ctx.strokeStyle = 'rgba(143, 104, 51, 0.75)';
    outro.ctx.lineWidth = 4;
    outro.ctx.beginPath();
    outro.ctx.moveTo(285, 290);
    outro.ctx.lineTo(384, 190);
    outro.ctx.lineTo(483, 290);
    outro.ctx.stroke();
    outro.ctx.fillStyle = '#775b35';
    outro.ctx.font = '500 80px Georgia, serif';
    outro.ctx.fillText('✦', 384, 190);
    outro.ctx.fillStyle = '#56391f';
    outro.ctx.font = '600 58px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    outro.ctx.fillText(config.outroTitle, 384, 390, 540);
    outro.ctx.textAlign = 'left';
    outro.ctx.fillStyle = '#503b28';
    outro.ctx.font = '500 40px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    addAlbumWrappedText(outro.ctx, config.outroText, 145, 490, 478, 60);
    outro.ctx.textAlign = 'center';
    outro.ctx.fillStyle = '#335541';
    outro.ctx.font = '500 48px Georgia, serif';
    outro.ctx.fillText('❧  ❧  ❧', 384, 800);
    // Trang kết luôn đặt ở mặt phải (front, chỉ số chẵn) -> KHÔNG dùng orientAlbumBackTexture để chữ luôn đọc xuôi trái–phải
    const outroMaterial = new THREE.MeshBasicMaterial({
      map: configureAlbumPageTexture(createAlbumTexture(outro.canvas)),
      color: new THREE.Color('#e2dfd8'),
      toneMapped: true
    });

    // Tạo mặt giấy kem ấm trơn (đồng bộ tông giấy với Lời mở đầu / Trang kết, không dấu chấm giữa, không lóa Bloom)
    const createCreamBlankMaterial = (seed, isBack) => {
      const blank = createAlbumPaperCanvas(768, 1024, seed);
      const tex = configureAlbumPageTexture(
        isBack ? orientAlbumBackTexture(createAlbumTexture(blank.canvas)) : createAlbumTexture(blank.canvas)
      );
      return new THREE.MeshBasicMaterial({
        map: tex,
        color: new THREE.Color('#e2dfd8'),
        toneMapped: true
      });
    };

    const root = new THREE.Group();
    const restRotY = Math.PI - 0.22; // Xoay chéo nhẹ tự nhiên ~12.6° trên mặt đệm ghế đơn
    root.rotation.set(0, restRotY, 0);
    chair.add(root);
    albumRoot = root;
    albumBackdropMaterial = new THREE.MeshBasicMaterial({
      color: 0x090605,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
      toneMapped: false
    });
    albumBackdropPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), albumBackdropMaterial);
    albumBackdropPlane.visible = false;
    albumBackdropPlane.frustumCulled = false;
    scene.add(albumBackdropPlane);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const shadowCtx = shadowCanvas.getContext('2d');
    const shadowGradient = shadowCtx.createRadialGradient(128, 128, 18, 128, 128, 124);
    shadowGradient.addColorStop(0, 'rgba(24, 13, 8, 0.58)');
    shadowGradient.addColorStop(0.58, 'rgba(24, 13, 8, 0.28)');
    shadowGradient.addColorStop(1, 'rgba(24, 13, 8, 0)');
    shadowCtx.fillStyle = shadowGradient;
    shadowCtx.fillRect(0, 0, 256, 256);
    const shadowTexture = createAlbumTexture(shadowCanvas);
    albumShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(pageWidth + 0.15, pageHeight + 0.15),
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        opacity: 0.80,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        toneMapped: false
      })
    );
    chair.add(albumShadow);

    // Danh sách chỉ gồm các mesh thân/bìa/ruột sách thật để đo Box3 chính xác (không gồm hitbox/glow/sparkle)
    albumVisualMeshes = [];

    const boardGeo = createBeveledBox(pageWidth, 0.006, pageHeight, 0.006);
    boardGeo.computeBoundingBox();
    const boardHalfY = boardGeo.boundingBox.max.y; // ~0.009 (gồm cả bevel)

    const backBoard = new THREE.Mesh(boardGeo, leatherMaterial);
    backBoard.position.set(pageWidth / 2, boardHalfY, 0);
    root.add(backBoard);
    albumBottomCover = backBoard;
    albumVisualMeshes.push(backBoard);

    const backOuter = new THREE.Mesh(
      new THREE.PlaneGeometry(pageWidth, pageHeight),
      new THREE.MeshStandardMaterial({ map: backTexture, roughness: 0.8, metalness: 0.01 })
    );
    backOuter.rotation.x = Math.PI / 2;
    backOuter.position.set(pageWidth / 2, backBoard.position.y - boardHalfY - 0.0004, 0);
    root.add(backOuter);
    albumBottomCoverFace = backOuter;
    albumVisualMeshes.push(backOuter);

    const paperThickness = 0.018;
    const paperBlock = new THREE.Mesh(
      new THREE.BoxGeometry(pageWidth - 0.012, paperThickness, pageHeight - 0.018),
      new THREE.MeshStandardMaterial({
        map: paperTexture,
        color: '#f5ead3',
        emissive: '#573d22',
        emissiveIntensity: 0.16,
        roughness: 0.94,
        metalness: 0
      })
    );
    paperBlock.position.set(pageWidth / 2 - 0.002, boardHalfY * 2 + paperThickness * 0.5, 0);
    root.add(paperBlock);
    albumPaperBlock = paperBlock;
    albumVisualMeshes.push(paperBlock);

    const placeholderCanvas = document.createElement('canvas');
    placeholderCanvas.width = 256;
    placeholderCanvas.height = 340;
    createAlbumPlaceholderArt(
      placeholderCanvas.getContext('2d'),
      0,
      0,
      placeholderCanvas.width,
      placeholderCanvas.height,
      'album.jpg'
    );
    const placeholderTexture = createAlbumTexture(placeholderCanvas);
    const albumPageMaterial = (texture, isBack) => {
      const pageTexture = configureAlbumPageTexture(
        isBack ? orientAlbumBackTexture(texture) : texture
      );
      const material = new THREE.MeshBasicMaterial({
        map: pageTexture,
        color: new THREE.Color('#e2dfd8'),
        toneMapped: true
      });
      return material;
    };
    albumFaceMaterials = [
      introMaterial,
      ...Array.from({ length: vaultState.albumPageCount }, (_, index) => albumPageMaterial(placeholderTexture, index % 2 === 0))
    ];
    if (!hasOddTrailingPhoto) {
      // Trang ảnh cuối kín cặp -> thêm mặt trái giấy kem ấm trơn để Trang kết nằm ở spread riêng kế tiếp
      albumFaceMaterials.push(createCreamBlankMaterial(2097, true));
    }
    // Trang kết luôn rơi vào chỉ số chẵn (front = nửa phải), dù gộp cùng trang ảnh lẻ cuối hay tách spread riêng
    albumFaceMaterials.push(outroMaterial);

    const sheetsBaseRightY = boardHalfY * 2 + paperThickness + 0.0008;
    const sheetsTopRightY = sheetsBaseRightY + Math.max(0, sheetCount - 1) * 0.0011;

    const coverPivot = new THREE.Group();
    coverPivot.position.set(0, 0.0285, 0);
    root.add(coverPivot);
    albumCoverPivot = coverPivot;

    const coverBoardLocalY = (sheetsTopRightY + 0.0012 - coverPivot.position.y) + boardHalfY;
    const coverBoard = new THREE.Mesh(boardGeo, leatherMaterial);
    coverBoard.position.set(pageWidth / 2, coverBoardLocalY, 0);
    coverPivot.add(coverBoard);
    albumVisualMeshes.push(coverBoard);

    const coverTopSurfaceY = coverBoardLocalY + boardHalfY + 0.0004;
    const coverBottomSurfaceY = coverBoardLocalY - boardHalfY - 0.0004;

    const coverTop = new THREE.Mesh(
      new THREE.PlaneGeometry(pageWidth, pageHeight),
      new THREE.MeshStandardMaterial({
        map: leatherTexture,
        emissiveMap: foilEmissiveTexture,
        color: '#fffaf0',
        roughness: 0.72,
        metalness: 0.04,
        emissive: '#ffd27d',
        emissiveIntensity: 0.36
      })
    );
    coverTop.rotation.x = -Math.PI / 2;
    coverTop.position.set(pageWidth / 2, coverTopSurfaceY, 0);
    coverPivot.add(coverTop);
    albumVisualMeshes.push(coverTop);

    const coverLiner = new THREE.Mesh(
      new THREE.PlaneGeometry(pageWidth, pageHeight),
      new THREE.MeshBasicMaterial({
        map: linerTexture,
        color: new THREE.Color('#e2dfd8'),
        toneMapped: true
      })
    );
    coverLiner.rotation.x = Math.PI / 2;
    coverLiner.position.set(pageWidth / 2, coverBottomSurfaceY, 0);
    coverPivot.add(coverLiner);
    albumVisualMeshes.push(coverLiner);

    const brass = new THREE.MeshStandardMaterial({
      color: '#cfa054',
      emissive: '#6e4914',
      emissiveIntensity: 0.22,
      metalness: 0.80,
      roughness: 0.26,
      side: THREE.DoubleSide
    });
    const cornerSize = 0.050;
    const cornerY = coverTopSurfaceY + 0.0004;
    const frontZ = -pageHeight / 2;
    const backZ = pageHeight / 2;
    const cornerVertices = [
      [0, frontZ, cornerSize, frontZ, 0, frontZ + cornerSize],
      [pageWidth, frontZ, pageWidth - cornerSize, frontZ, pageWidth, frontZ + cornerSize],
      [0, backZ, cornerSize, backZ, 0, backZ - cornerSize],
      [pageWidth, backZ, pageWidth - cornerSize, backZ, pageWidth, backZ - cornerSize]
    ];
    cornerVertices.forEach((points) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([
        points[0], cornerY, points[1],
        points[2], cornerY, points[3],
        points[4], cornerY, points[5]
      ], 3));
      geometry.computeVertexNormals();
      const cornerMesh = new THREE.Mesh(geometry, brass);
      coverPivot.add(cornerMesh);
      albumVisualMeshes.push(cornerMesh);
    });

    const backCoverPivot = new THREE.Group();
    backCoverPivot.position.set(
      0,
      sheetsTopRightY + 0.0012 - boardHalfY - 0.0004,
      0
    );
    backCoverPivot.visible = false;
    root.add(backCoverPivot);
    albumBackCoverPivot = backCoverPivot;

    const backCoverBoard = new THREE.Mesh(boardGeo, leatherMaterial);
    backCoverBoard.position.set(pageWidth / 2, 0, 0);
    backCoverPivot.add(backCoverBoard);

    const backCoverOuter = new THREE.Mesh(
      new THREE.PlaneGeometry(pageWidth, pageHeight),
      new THREE.MeshStandardMaterial({
        map: leatherTexture,
        emissiveMap: backFoilTexture,
        color: '#fffaf0',
        roughness: 0.72,
        metalness: 0.04,
        emissive: '#ffd27d',
        emissiveIntensity: 0.36,
        side: THREE.DoubleSide
      })
    );
    backCoverOuter.rotation.x = Math.PI / 2;
    backCoverOuter.position.set(pageWidth / 2, -boardHalfY - 0.0004, 0);
    backCoverPivot.add(backCoverOuter);

    const backCoverCorners = new THREE.Group();
    const backCornerY = -boardHalfY - 0.0006;
    const backCornerVertices = [
      [pageWidth, frontZ, pageWidth - cornerSize, frontZ, pageWidth, frontZ + cornerSize],
      [pageWidth, backZ, pageWidth - cornerSize, backZ, pageWidth, backZ - cornerSize]
    ];
    backCornerVertices.forEach((points) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([
        points[0], backCornerY, points[1],
        points[2], backCornerY, points[3],
        points[4], backCornerY, points[5]
      ], 3));
      geometry.computeVertexNormals();
      backCoverCorners.add(new THREE.Mesh(geometry, brass));
    });
    backCoverPivot.add(backCoverCorners);
    albumBackCoverCorners = backCoverCorners;

    const closedTotalThickness = coverPivot.position.y + coverTopSurfaceY; // ~0.057
    const spineRadius = closedTotalThickness * 0.46;
    const spine = new THREE.Mesh(
      new THREE.CylinderGeometry(spineRadius, spineRadius, pageHeight * 0.985, 16, 1, false),
      leatherMaterial
    );
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0.004, 0.001, 0);
    root.add(spine);
    albumSpine = spine;
    albumVisualMeshes.push(spine);

    const flippedCoverTopInRoot = coverPivot.position.y - coverBottomSurfaceY;
    for (let i = 0; i < sheetCount; i++) {
      const pivot = new THREE.Group();
      const rightY = sheetsBaseRightY + (sheetCount - 1 - i) * 0.0011;
      const leftY = Math.max(flippedCoverTopInRoot + 0.0012, 0.018) + i * 0.0011;
      pivot.position.set(0, rightY, 0);
      root.add(pivot);
      const geometry = new THREE.PlaneGeometry(pageWidth, pageHeight, 10, 1);
      geometry.translate(pageWidth / 2, 0, 0);
      const frontMaterial = albumFaceMaterials[i * 2] || createCreamBlankMaterial(2200 + i * 2, false);
      const backMaterial = albumFaceMaterials[i * 2 + 1] || createCreamBlankMaterial(2201 + i * 2, true);
      const front = new THREE.Mesh(geometry, frontMaterial);
      front.rotation.x = -Math.PI / 2;
      front.position.z = 0.0008;
      pivot.add(front);
      albumVisualMeshes.push(front);
      const back = new THREE.Mesh(geometry, backMaterial);
      back.rotation.x = -Math.PI / 2;
      back.scale.z = -1;
      back.position.z = -0.0008;
      pivot.add(back);
      albumVisualMeshes.push(back);
      albumSheets.push({ pivot, front, back, geometry, rightY, leftY });
    }

    const linerBack = new THREE.Mesh(
      new THREE.PlaneGeometry(pageWidth, pageHeight),
      new THREE.MeshBasicMaterial({
        map: linerTexture,
        color: new THREE.Color('#e2dfd8'),
        toneMapped: true,
        side: THREE.DoubleSide,
        depthTest: false,
        depthWrite: false
      })
    );
    linerBack.rotation.x = -Math.PI / 2;
    linerBack.position.set(pageWidth / 2, boardHalfY + 0.0004, 0);
    linerBack.visible = false;
    linerBack.renderOrder = 10;
    backCoverPivot.add(linerBack);
    albumBackLiner = linerBack;

    // Hitbox nằm hoàn toàn từ đáy sách trở lên trên mặt bìa (không chìm dưới mặt đệm ghế)
    const closedHitboxHeight = closedTotalThickness + 0.045;
    const closedHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(pageWidth + 0.10, closedHitboxHeight, pageHeight + 0.10),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })
    );
    closedHitbox.position.set(pageWidth * 0.48, closedHitboxHeight * 0.5 + 0.001, 0);
    root.add(closedHitbox);
    albumClosedHitbox = closedHitbox;

    const openHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(pageWidth * 2 + 0.12, 0.12, pageHeight + 0.12),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })
    );
    openHitbox.position.set(0, 0.036, 0);
    openHitbox.visible = false;
    root.add(openHitbox);
    albumOpenHitbox = openHitbox;

    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const glowCtx = glowCanvas.getContext('2d');
    const glowGradient = glowCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
    glowGradient.addColorStop(0, 'rgba(255, 226, 157, 0.76)');
    glowGradient.addColorStop(0.38, 'rgba(255, 192, 91, 0.24)');
    glowGradient.addColorStop(1, 'rgba(255, 169, 57, 0)');
    glowCtx.fillStyle = glowGradient;
    glowCtx.fillRect(0, 0, 128, 128);
    const glowTexture = createAlbumTexture(glowCanvas);
    albumCoverGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture,
      color: '#ffd17a',
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    }));
    albumCoverGlow.position.set(pageWidth * 0.52, coverTopSurfaceY + 0.014, 0);
    albumCoverGlow.scale.set(0.24, 0.18, 1);
    coverPivot.add(albumCoverGlow);

    const sparkleY = coverTopSurfaceY + 0.016;
    const sparklePositions = new Float32Array([
      pageWidth * 0.22, sparkleY, -pageHeight * 0.32,
      pageWidth * 0.78, sparkleY,  pageHeight * 0.26,
      pageWidth * 0.50, sparkleY, -pageHeight * 0.04
    ]);
    const sparkleGeometry = new THREE.BufferGeometry();
    sparkleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(sparklePositions, 3));
    albumCoverSparkles = new THREE.Points(
      sparkleGeometry,
      new THREE.PointsMaterial({
        color: '#ffe5a2',
        size: 0.020,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      })
    );
    coverPivot.add(albumCoverSparkles);

    setAlbumSheetLayout();

    // =======================================================================
    // ĐO CHÍNH XÁC MẶT ĐỆM GHẾ ĐƠN & CĂN VỊ TRÍ NGHỈ (restPos) BẰNG THREE.Box3
    // =======================================================================
    chair.updateMatrixWorld(true);
    const invChairMatrix = chair.matrixWorld.clone().invert();

    // 1. Đo vùng đệm ngồi & gối tựa trong hệ tọa độ cục bộ của ghế đơn để căn giữa 2 tay vịn và tránh gối tựa
    const cushionLocalBox = new THREE.Box3().setFromObject(seatCushionMesh).applyMatrix4(invChairMatrix);
    const pillowLocalBox = pillowMesh
      ? new THREE.Box3().setFromObject(pillowMesh).applyMatrix4(invChairMatrix)
      : null;

    const tiltAbs = Math.abs(Math.PI - restRotY);
    const bookHalfSpanZ = (pageWidth * Math.sin(tiltAbs) + pageHeight * Math.cos(tiltAbs)) * 0.5;
    const targetCenterX = (cushionLocalBox.min.x + cushionLocalBox.max.x) * 0.5; // Chính giữa 2 tay vịn (x = 0)

    // Lùi nhẹ về phía mép trước đệm, cách mặt trước gối tựa tối thiểu ~0.10 đơn vị nhưng không tràn mép trước
    const maxBackCenterZ = pillowLocalBox
      ? pillowLocalBox.min.z - 0.105 - bookHalfSpanZ
      : -0.28;
    const minFrontCenterZ = cushionLocalBox.min.z + 0.085 + bookHalfSpanZ;
    const targetCenterZ = clamp(-0.30, minFrontCenterZ, Math.max(minFrontCenterZ, maxBackCenterZ));

    // Quy đổi từ tâm cuốn sách đóng sang gốc gáy sách (root.position) theo góc xoay restRotY
    const localBookCenterOffset = new THREE.Vector3(pageWidth * 0.48, 0, 0).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      restRotY
    );
    root.position.set(
      targetCenterX - localBookCenterOffset.x,
      0,
      targetCenterZ - localBookCenterOffset.z
    );
    root.rotation.set(0, restRotY, 0);
    chair.updateMatrixWorld(true);

    // 2. Đo mặt trên thật của đệm ghế (cushionTopY) và đáy bìa sách thật (bookBox.min.y) trong World Space
    const cushionBox = new THREE.Box3().setFromObject(seatCushionMesh);
    const cushionTopY = cushionBox.max.y;

    const bookBox = new THREE.Box3();
    for (const visualMesh of albumVisualMeshes) {
      bookBox.expandByObject(visualMesh);
    }

    root.position.y += (cushionTopY - bookBox.min.y) + 0.005;
    chair.updateMatrixWorld(true);

    albumRestPos.copy(root.position);
    albumRestRotY = restRotY;
    albumHomeY = albumRestPos.y;

    // 3. Đặt tấm bóng tiếp xúc ngay tại y = cushionTopY + 0.002 bám đúng tâm đáy bìa sách
    const alignedBookBox = new THREE.Box3();
    for (const visualMesh of albumVisualMeshes) {
      alignedBookBox.expandByObject(visualMesh);
    }
    const bookWorldCenter = alignedBookBox.getCenter(new THREE.Vector3());
    const shadowLocalPos = chair.worldToLocal(
      new THREE.Vector3(bookWorldCenter.x, cushionTopY + 0.002, bookWorldCenter.z)
    );
    albumShadow.position.copy(shadowLocalPos);
    albumShadow.rotation.order = 'YXZ';
    albumShadow.rotation.set(-Math.PI / 2, restRotY, 0);
  }

  function setAlbumSheetLayout() {
    albumSheets.forEach((sheet, index) => {
      const flipped = index < albumState - 1;
      sheet.pivot.rotation.z = flipped ? Math.PI : 0;
      sheet.pivot.position.y = flipped ? sheet.leftY : sheet.rightY;
      const positions = sheet.geometry.attributes.position;
      for (let vertex = 0; vertex < positions.count; vertex++) {
        positions.setZ(vertex, 0);
      }
      positions.needsUpdate = true;
      sheet.geometry.computeVertexNormals();
    });
    const outroState = albumSheets.length;
    const backCoverState = outroState + 1;
    const rearCoverClosed = albumIsOpen && albumState === backCoverState;
    const lastSheet = albumSheets[albumSheets.length - 1];
    if (lastSheet) {
      lastSheet.pivot.visible = !rearCoverClosed;
    }
    if (albumClosedHitbox) albumClosedHitbox.visible = !albumIsOpen && safeState.doorOpen;
    if (albumOpenHitbox) albumOpenHitbox.visible = albumIsOpen;
    if (albumOpenHitbox) {
      const singleCover = albumState === 0 || albumState === backCoverState;
      albumOpenHitbox.scale.x = singleCover
        ? (albumPageWidth + 0.12) / (albumPageWidth * 2 + 0.12)
        : 1;
      albumOpenHitbox.position.x = albumState === 0
        ? albumPageWidth * 0.5
        : albumState === backCoverState
          ? -albumPageWidth * 0.5
          : 0;
    }
    if (albumPaperBlock) albumPaperBlock.visible = !rearCoverClosed;
    if (albumBottomCover) albumBottomCover.visible = !rearCoverClosed;
    if (albumBottomCoverFace) albumBottomCoverFace.visible = !rearCoverClosed;
    if (albumBackCoverPivot) {
      albumBackCoverPivot.visible = albumIsOpen && albumState === backCoverState;
      if (albumBackCoverPivot.rotation.z === 0 && albumBackLiner) {
        albumBackLiner.visible = false;
      }
    }
    if (albumBackCoverCorners) {
      albumBackCoverCorners.visible = albumIsOpen && albumState === backCoverState;
    }
    if (albumSpine) albumSpine.visible = !albumIsOpen;
    if (albumCoverGlow) albumCoverGlow.visible = !albumIsOpen;
    if (albumCoverSparkles) albumCoverSparkles.visible = !albumIsOpen;
    updateAlbumControls();
  }

  function updateAlbumControls() {
    const controlsElement = document.getElementById('album-controls');
    const status = document.getElementById('album-status');
    const previous = document.getElementById('album-prev');
    const next = document.getElementById('album-next');
    if (!controlsElement || !status || !previous || !next) return;
    controlsElement.classList.toggle('is-open', albumIsOpen);
    controlsElement.setAttribute('aria-hidden', String(!albumIsOpen));
    const outroState = albumSheets.length;
    const backCoverState = outroState + 1;
    if (albumState === 0) {
      status.textContent = 'Bìa';
    } else if (albumState === 1) {
      status.textContent = 'Lời mở đầu';
    } else if (albumState === outroState) {
      status.textContent = vaultState.albumPageCount % 2 === 1
        ? `Trang ${vaultState.albumPageCount} · Kết`
        : 'Trang kết';
    } else if (albumState === backCoverState) {
      status.textContent = 'Bìa sau';
    } else {
      const firstPhoto = (albumState - 2) * 2 + 1;
      const lastPhoto = Math.min(firstPhoto + 1, vaultState.albumPageCount);
      status.textContent = firstPhoto === lastPhoto
        ? `Trang ${firstPhoto} / ${vaultState.albumPageCount}`
        : `Trang ${firstPhoto}–${lastPhoto} / ${vaultState.albumPageCount}`;
    }
    const busy = Boolean(albumTurn || albumCameraTransition || albumClosing);
    previous.disabled = !albumIsOpen || albumState === 0 || busy;
    next.disabled = !albumIsOpen || busy;
    const closesAlbum = albumState === backCoverState;
    next.title = closesAlbum ? 'Đóng sách về két' : 'Trang sau';
    next.setAttribute('aria-label', closesAlbum ? 'Đóng sách về két' : 'Trang sau');
  }


  function disposeAlbumObject(root) {
    root.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (material && typeof material.dispose === 'function') material.dispose();
      });
    });
  }

  // Gỡ toàn bộ album 3D + texture ảnh khỏi bộ nhớ (CPU & GPU).
  function disposeAlbum() {
    [albumRoot, albumShadow].forEach((object) => {
      if (!object) return;
      if (object.parent) object.parent.remove(object);
      disposeAlbumObject(object);
    });
    if (albumBackdropPlane) {
      scene.remove(albumBackdropPlane);
      disposeAlbumObject(albumBackdropPlane);
    }
    albumTextures.forEach((texture) => texture.dispose());
    albumTextures = [];
    albumRoot = null;
    albumShadow = null;
    albumVisualMeshes = [];
    albumClosedHitbox = null;
    albumOpenHitbox = null;
    albumCoverPivot = null;
    albumBackCoverPivot = null;
    albumBackLiner = null;
    albumBackCoverCorners = null;
    albumPaperBlock = null;
    albumBottomCover = null;
    albumBottomCoverFace = null;
    albumSpine = null;
    albumCoverGlow = null;
    albumCoverSparkles = null;
    albumSheets = [];
    albumFaceMaterials = [];
    albumTurn = null;
    albumCameraTransition = null;
    albumBackdropPlane = null;
    albumBackdropMaterial = null;
    albumViewCameraPose = null;
    albumState = 0;
    vaultState.albumPageCount = 0;
  }

  // Khóa két / đóng cửa / Replay: xóa sạch dữ liệu nhạy cảm khỏi RAM & DOM.

  function updateAlbumPageCurl(sheet, progress) {
    const positions = sheet.geometry.attributes.position;
    for (let vertex = 0; vertex < positions.count; vertex++) {
      const u = clamp(positions.getX(vertex) / albumPageWidth, 0, 1);
      const curl = Math.sin(u * Math.PI) * 0.028 * Math.sin(progress * Math.PI);
      positions.setZ(vertex, curl);
    }
    positions.needsUpdate = true;
    sheet.geometry.computeVertexNormals();
  }

  function setAlbumTurn(direction, closing = false) {
    if (albumTurn || !albumRoot) return;
    const outroState = albumSheets.length;
    const backCoverState = outroState + 1;
    if ((direction > 0 && albumState === outroState) ||
        (direction < 0 && albumState === backCoverState)) {
      const openingBackCover = direction < 0;
      const turn = {
        cover: false,
        backCover: true,
        direction,
        from: openingBackCover ? Math.PI : 0,
        to: openingBackCover ? 0 : Math.PI,
        targetState: openingBackCover ? outroState : backCoverState,
        start: performance.now(),
        duration: closing ? 220 : 680
      };
      if (albumRoot.parent) {
        const bookQuaternion = albumRoot.getWorldQuaternion(new THREE.Quaternion());
        const pageRight = new THREE.Vector3(1, 0, 0).applyQuaternion(bookQuaternion).normalize();
        const worldOffset = pageRight.multiplyScalar(direction * albumPageWidth * 0.5);
        albumRoot.parent.updateMatrixWorld(true);
        turn.rootFromPosition = albumRoot.position.clone();
        turn.rootToPosition = albumRoot.parent.worldToLocal(
          albumRoot.getWorldPosition(new THREE.Vector3()).add(worldOffset)
        );
      }
      albumTurn = turn;
      if (albumBackCoverPivot) albumBackCoverPivot.visible = true;
      if (albumBackLiner) albumBackLiner.visible = Math.cos(turn.from) > 0;
      playAlbumPageSound(openingBackCover ? 'cover-open' : 'cover-close');
      updateAlbumControls();
      return;
    }
    if (direction > 0) {
      if (albumState >= outroState) return;
      if (albumState === 0) {
        albumTurn = {
          cover: true,
          from: 0,
          to: Math.PI,
          targetState: 1,
          start: performance.now(),
          duration: closing ? 220 : 640
        };
        playAlbumPageSound('cover-open');
        updateAlbumControls();
        return;
      }
      const sheetIndex = albumState - 1;
      const sheet = albumSheets[sheetIndex];
      albumTurn = {
        cover: false,
        sheetIndex,
        direction,
        from: 0,
        to: Math.PI,
        start: performance.now(),
        duration: closing ? 175 : 520
      };
      playAlbumPageSound('page');
    } else {
      if (albumState === 0) return;
      if (albumState === 1) {
        albumTurn = {
          cover: true,
          from: Math.PI,
          to: 0,
          targetState: 0,
          start: performance.now(),
          duration: closing ? 220 : 640
        };
        playAlbumPageSound('cover-close');
        updateAlbumControls();
        return;
      }
      const sheetIndex = albumState - 2;
      albumTurn = {
        cover: false,
        sheetIndex,
        direction,
        from: Math.PI,
        to: 0,
        start: performance.now(),
        duration: closing ? 175 : 520
      };
      playAlbumPageSound('page');
    }
    updateAlbumControls();
  }

  function getAlbumCameraPose(liftOffset = 0) {
    const focus = albumRoot.getWorldPosition(new THREE.Vector3());
    const bookQuaternion = albumRoot.getWorldQuaternion(new THREE.Quaternion());
    const pageNormal = new THREE.Vector3(0, 1, 0).applyQuaternion(bookQuaternion).normalize();
    const pageUp = new THREE.Vector3(0, 0, -1).applyQuaternion(bookQuaternion).normalize();
    focus.addScaledVector(pageNormal, 0.037 + liftOffset);
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const verticalFovTangent = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5);
    const horizontalFovTangent = verticalFovTangent * aspect;
    const spreadWidth = albumPageWidth * 2;
    const isPortrait = aspect < 0.85;
    const widthTarget = isPortrait ? 0.91 : 0.76;
    const heightTarget = 0.71;
    const viewTilt = THREE.MathUtils.degToRad(14);
    const widthFitDistance = spreadWidth / (2 * horizontalFovTangent * widthTarget)
      + albumPageHeight * 0.5 * Math.sin(viewTilt);
    const heightFitDistance = albumPageHeight / (2 * verticalFovTangent * heightTarget);
    const distance = Math.max(widthFitDistance, heightFitDistance);
    const position = focus.clone()
      .addScaledVector(pageNormal, distance * Math.cos(viewTilt))
      .addScaledVector(pageUp, distance * Math.sin(viewTilt));
    const cameraUp = pageUp.clone().multiplyScalar(Math.cos(viewTilt))
      .addScaledVector(pageNormal, -Math.sin(viewTilt))
      .normalize();
    return { position, target: focus, up: cameraUp };
  }

  function getBoxProjection(box, axis, findMaximum) {
    const { min, max } = box;
    const corners = [
      new THREE.Vector3(min.x, min.y, min.z),
      new THREE.Vector3(min.x, min.y, max.z),
      new THREE.Vector3(min.x, max.y, min.z),
      new THREE.Vector3(min.x, max.y, max.z),
      new THREE.Vector3(max.x, min.y, min.z),
      new THREE.Vector3(max.x, min.y, max.z),
      new THREE.Vector3(max.x, max.y, min.z),
      new THREE.Vector3(max.x, max.y, max.z)
    ];
    return corners.reduce(
      (projection, corner) => findMaximum
        ? Math.max(projection, corner.dot(axis))
        : Math.min(projection, corner.dot(axis)),
      findMaximum ? -Infinity : Infinity
    );
  }

  function calculateAlbumExtractionPose() {
    if (!safeRoot || !safeDoorRoot || !albumRoot) {
      throw new Error('Không thể tính đường lấy album: thiếu cấu trúc két sắt.');
    }

    albumRoot.position.copy(albumRestPos);
    albumRoot.quaternion.setFromEuler(new THREE.Euler(0, albumRestRotY, 0));
    albumRoot.updateMatrixWorld(true);
    safeRoot.updateMatrixWorld(true);
    safeDoorRoot.updateMatrixWorld(true);

    safeOutNormal.set(0, 0, 1).transformDirection(safeDoorRoot.matrixWorld).normalize();
    const inverseSafeMatrix = safeRoot.matrixWorld.clone().invert();
    const localOutNormal = safeOutNormal.clone().transformDirection(inverseSafeMatrix).normalize();
    const localUp = new THREE.Vector3(0, 1, 0).transformDirection(inverseSafeMatrix).normalize();

    const bookBounds = new THREE.Box3();
    for (const mesh of albumVisualMeshes) bookBounds.expandByObject(mesh);
    if (bookBounds.isEmpty()) {
      throw new Error('Không thể tính đường lấy album: không tìm thấy hình học cuốn sách.');
    }
    const bookBackProjection = getBoxProjection(bookBounds, safeOutNormal, false);

    let safeFrontProjection = -Infinity;
    const excludedObjects = new Set([
      albumRoot,
      albumShadow,
      scrollGroup,
      scrollGlow,
      scrollSparkles,
      scrollContactShadow,
      upperShelfHitbox,
      lowerShelfHitbox
    ]);
    for (const child of safeRoot.children) {
      if (excludedObjects.has(child)) continue;
      const bounds = new THREE.Box3().setFromObject(child);
      if (!bounds.isEmpty()) {
        safeFrontProjection = Math.max(
          safeFrontProjection,
          getBoxProjection(bounds, safeOutNormal, true)
        );
      }
    }
    if (!Number.isFinite(safeFrontProjection)) {
      throw new Error('Không thể tính đường lấy album: không tìm thấy mặt trước két.');
    }

    const clearance = safeFrontProjection - bookBackProjection + 0.32;
    albumPullOutPos.copy(albumRestPos).addScaledVector(localOutNormal, clearance);
    albumOpenPos.copy(albumPullOutPos)
      .addScaledVector(localOutNormal, 0.20)
      .addScaledVector(localUp, 0.12);
    albumRestQuaternion.setFromEuler(new THREE.Euler(0, albumRestRotY, 0));
    albumPullOutQuaternion.copy(albumRestQuaternion);
    albumOpenQuaternion.setFromEuler(new THREE.Euler(-0.12, albumRestRotY, 0, 'YXZ'));
  }

  function updateAlbumBackdrop() {
    if (!albumBackdropPlane || !albumBackdropPlane.visible) return;
    const direction = camera.getWorldDirection(new THREE.Vector3());
    const distance = Math.max(camera.position.distanceTo(controls.target) + 0.16, 0.35);
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const height = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) * 1.24;
    const width = height * aspect * 1.24;
    albumBackdropPlane.position.copy(camera.position).addScaledVector(direction, distance);
    albumBackdropPlane.quaternion.copy(camera.quaternion);
    albumBackdropPlane.scale.set(width, height, 1);
  }

  function startAlbumMotion(kind, duration, easing, toAlbumPosition, toAlbumQuaternion, cameraPose, toBackdropOpacity) {
    const currentOpacity = albumBackdropMaterial ? albumBackdropMaterial.opacity : 0;
    albumCameraTransition = {
      kind,
      start: performance.now(),
      duration,
      easing,
      fromPosition: camera.position.clone(),
      toPosition: cameraPose ? cameraPose.position.clone() : camera.position.clone(),
      fromTarget: controls.target.clone(),
      toTarget: cameraPose ? cameraPose.target.clone() : controls.target.clone(),
      fromUp: camera.up.clone(),
      toUp: cameraPose ? cameraPose.up.clone() : camera.up.clone(),
      fromAlbumPosition: albumRoot.position.clone(),
      toAlbumPosition: toAlbumPosition.clone(),
      fromAlbumQuaternion: albumRoot.quaternion.clone(),
      toAlbumQuaternion: toAlbumQuaternion.clone(),
      fromBackdropOpacity: currentOpacity,
      toBackdropOpacity: toBackdropOpacity === undefined ? currentOpacity : toBackdropOpacity
    };
    updateAlbumControls();
  }

  function startAlbumOpenSecondPhase() {
    albumRoot.position.copy(albumOpenPos);
    albumRoot.quaternion.copy(albumOpenQuaternion);
    albumRoot.updateMatrixWorld(true);
    albumViewCameraPose = getAlbumCameraPose();
    albumRoot.position.copy(albumPullOutPos);
    albumRoot.quaternion.copy(albumPullOutQuaternion);
    albumRoot.updateMatrixWorld(true);
    albumBackdropPlane.visible = true;
    albumBackdropMaterial.opacity = 0;
    updateAlbumBackdrop();
    startAlbumMotion(
      'open-lift',
      600,
      'inOut',
      albumOpenPos,
      albumOpenQuaternion,
      albumViewCameraPose,
      0.90
    );
  }

  function startAlbumStowOut() {
    albumStowStarted = true;
    startAlbumMotion(
      'stow-out',
      500,
      'inOut',
      albumPullOutPos,
      albumPullOutQuaternion,
      {
        position: albumSavedCameraPosition,
        target: albumSavedTarget,
        up: albumSavedCameraUp
      },
      0
    );
  }

  function beginAlbumOpen() {
    if (albumIsOpen || vaultState.albumOpenWaiting || ctx.letter.isLetterOpen() || !albumRoot || !safeState.doorOpen) return;
    if (vaultState.albumPagesReady) {
      beginAlbumOpenNow();
      return;
    }
    if (!vaultState.albumReadyPromise) return;
    vaultState.albumOpenWaiting = true;
    const session = vaultState.vaultSession;
    vaultState.albumReadyPromise.then(() => {
      vaultState.albumOpenWaiting = false;
      if (session === vaultState.vaultSession && vaultState.albumPagesReady) beginAlbumOpenNow();
    }).catch(() => {
      vaultState.albumOpenWaiting = false;
    });
  }

  function beginAlbumOpenNow() {
    if (albumIsOpen || ctx.letter.isLetterOpen() || !albumRoot || !safeState.doorOpen) return;
    albumIsOpen = true;
    albumClosing = false;
    albumStowStarted = false;
    albumState = 0;
    albumTurn = null;
    albumCameraTransition = null;
    albumSavedCameraPosition = camera.position.clone();
    albumSavedTarget = controls.target.clone();
    albumSavedCameraUp = camera.up.clone();
    controls.enabled = false;
    if (upperShelfHitbox) upperShelfHitbox.visible = false;
    if (lowerShelfHitbox) lowerShelfHitbox.visible = false;
    if (albumShadow) albumShadow.visible = false;
    albumRoot.position.copy(albumRestPos);
    albumRoot.rotation.set(0, albumRestRotY, 0);
    if (albumCoverPivot) albumCoverPivot.rotation.z = 0;
    if (albumBackCoverPivot) albumBackCoverPivot.rotation.z = 0;
    setAlbumSheetLayout();
    calculateAlbumExtractionPose();
    albumRoot.position.copy(albumRestPos);
    albumRoot.quaternion.copy(albumRestQuaternion);
    albumRoot.updateMatrixWorld(true);
    startAlbumMotion(
      'open-pull',
      400,
      'out',
      albumPullOutPos,
      albumPullOutQuaternion,
      null,
      0
    );
    renderer.domElement.style.cursor = '';
    updateAlbumControls();
  }

  function requestAlbumClose() {
    if (!albumIsOpen || albumClosing) return;
    albumClosing = true;
    if (albumCameraTransition && albumCameraTransition.kind.startsWith('open-')) {
      albumCameraTransition = null;
      albumTurn = null;
      albumState = 0;
      startAlbumStowOut();
    } else if (!albumTurn && !albumCameraTransition && albumState > 0) {
      setAlbumTurn(-1, true);
    } else if (!albumTurn && !albumCameraTransition) {
      finishAlbumCloseIfReady();
    }
    updateAlbumControls();
  }

  function finishAlbumCloseIfReady() {
    if (!albumClosing || albumTurn || albumCameraTransition || albumStowStarted) return;
    if (albumState > 0) {
      setAlbumTurn(-1, true);
      return;
    }
    startAlbumStowOut();
  }

  function completeAlbumClose() {
    albumClosing = false;
    albumIsOpen = false;
    albumState = 0;
    albumStowStarted = false;
    albumTurn = null;
    albumCameraTransition = null;
    albumRoot.position.copy(albumRestPos);
    albumRoot.rotation.set(0, albumRestRotY, 0);
    if (albumSavedCameraPosition && albumSavedTarget) {
      camera.position.copy(albumSavedCameraPosition);
      controls.target.copy(albumSavedTarget);
      camera.up.copy(albumSavedCameraUp);
      camera.lookAt(albumSavedTarget);
    }
    if (albumBackdropMaterial) albumBackdropMaterial.opacity = 0;
    if (albumBackdropPlane) albumBackdropPlane.visible = false;
    if (albumShadow) albumShadow.visible = true;
    if (upperShelfHitbox) upperShelfHitbox.visible = safeState.doorOpen && !safeState.doorTransition;
    if (lowerShelfHitbox) lowerShelfHitbox.visible = safeState.doorOpen && !safeState.doorTransition;
    controls.enabled = true;
    albumSavedCameraPosition = null;
    albumSavedTarget = null;
    albumSavedCameraUp = null;
    albumViewCameraPose = null;
    setAlbumSheetLayout();
    renderer.domElement.focus({ preventScroll: true });
  }

  function turnAlbumPage(direction) {
    if (!albumIsOpen || albumClosing || albumCameraTransition || albumTurn) return;
    if (direction > 0 && albumState === albumSheets.length + 1) {
      requestAlbumClose();
      return;
    }
    setAlbumTurn(direction);
  }

  function updateAlbumMotion(now) {
    if (albumCameraTransition) {
      const transition = albumCameraTransition;
      const raw = clamp((now - transition.start) / transition.duration, 0, 1);
      const eased = transition.easing === 'out' ? easeOutCubic(raw) : easeInOutCubic(raw);
      camera.position.lerpVectors(transition.fromPosition, transition.toPosition, eased);
      controls.target.lerpVectors(transition.fromTarget, transition.toTarget, eased);
      camera.up.lerpVectors(transition.fromUp, transition.toUp, eased).normalize();
      camera.lookAt(controls.target);
      albumRoot.position.lerpVectors(
        transition.fromAlbumPosition,
        transition.toAlbumPosition,
        eased
      );
      albumRoot.quaternion.slerpQuaternions(
        transition.fromAlbumQuaternion,
        transition.toAlbumQuaternion,
        eased
      );
      if (albumBackdropMaterial) {
        albumBackdropMaterial.opacity = THREE.MathUtils.lerp(
          transition.fromBackdropOpacity,
          transition.toBackdropOpacity,
          eased
        );
      }
      updateAlbumBackdrop();
      if (raw >= 1) {
        albumCameraTransition = null;
        camera.position.copy(transition.toPosition);
        controls.target.copy(transition.toTarget);
        camera.up.copy(transition.toUp);
        camera.lookAt(controls.target);
        albumRoot.position.copy(transition.toAlbumPosition);
        albumRoot.quaternion.copy(transition.toAlbumQuaternion);
        if (albumBackdropMaterial) {
          albumBackdropMaterial.opacity = transition.toBackdropOpacity;
        }
        if (transition.kind === 'open-pull') {
          startAlbumOpenSecondPhase();
        } else if (transition.kind === 'open-lift') {
          if (albumBackdropMaterial) albumBackdropMaterial.opacity = 0.90;
          updateAlbumBackdrop();
          setAlbumTurn(1);
        } else if (transition.kind === 'stow-out') {
          camera.position.copy(albumSavedCameraPosition);
          controls.target.copy(albumSavedTarget);
          camera.up.copy(albumSavedCameraUp);
          camera.lookAt(albumSavedTarget);
          if (albumBackdropPlane) albumBackdropPlane.visible = false;
          if (albumBackdropMaterial) albumBackdropMaterial.opacity = 0;
          startAlbumMotion(
            'stow-in',
            400,
            'inOut',
            albumRestPos,
            albumRestQuaternion,
            null,
            0
          );
        } else if (transition.kind === 'stow-in') {
          completeAlbumClose();
        }
        updateAlbumControls();
      }
    }

    if (albumTurn) {
      const turn = albumTurn;
      const raw = clamp((now - turn.start) / turn.duration, 0, 1);
      const eased = easeInOutCubic(raw);
      if (turn.cover) {
        albumCoverPivot.rotation.z = THREE.MathUtils.lerp(turn.from, turn.to, eased);
      } else if (turn.backCover) {
        albumBackCoverPivot.rotation.z = THREE.MathUtils.lerp(turn.from, turn.to, eased);
        const lastSheet = albumSheets[albumSheets.length - 1];
        if (lastSheet) {
          lastSheet.pivot.visible = turn.direction > 0 ? raw < 0.50 : raw > 0.50;
        }
        if (albumBackLiner) albumBackLiner.visible = Math.cos(albumBackCoverPivot.rotation.z) > 0;
        if (albumBackCoverCorners) {
          albumBackCoverCorners.visible = turn.direction > 0 ? raw >= 0.48 : raw <= 0.52;
        }
        if (turn.rootFromPosition && turn.rootToPosition) {
          albumRoot.position.x = THREE.MathUtils.lerp(turn.rootFromPosition.x, turn.rootToPosition.x, eased);
          albumRoot.position.z = THREE.MathUtils.lerp(turn.rootFromPosition.z, turn.rootToPosition.z, eased);
        }
      } else {
        const sheet = albumSheets[turn.sheetIndex];
        sheet.pivot.rotation.z = THREE.MathUtils.lerp(turn.from, turn.to, eased);
        sheet.pivot.position.y = THREE.MathUtils.lerp(
          turn.direction > 0 ? sheet.rightY : sheet.leftY,
          turn.direction > 0 ? sheet.leftY : sheet.rightY,
          eased
        );
        updateAlbumPageCurl(sheet, raw);
      }
      if (raw >= 1) {
        albumTurn = null;
        if (turn.cover) {
          albumCoverPivot.rotation.z = turn.to;
          albumState = turn.targetState;
          setAlbumSheetLayout();
        } else if (turn.backCover) {
          albumBackCoverPivot.rotation.z = turn.to;
          albumState = turn.targetState;
          setAlbumSheetLayout();
        } else {
          albumSheets[turn.sheetIndex].pivot.rotation.z = turn.to;
          albumState += turn.direction;
          setAlbumSheetLayout();
        }
        if (albumClosing) {
          if (albumState > 1) setAlbumTurn(-1, true);
          else if (albumState === 1) setAlbumTurn(-1, true);
        }
        updateAlbumControls();
      }
    }

    if (albumCoverGlow && albumCoverGlow.visible) {
      albumCoverGlow.material.opacity = 0.085 + 0.035 * (0.5 + 0.5 * Math.sin(now * 0.0024));
      if (albumCoverSparkles) albumCoverSparkles.material.opacity = 0.20 + 0.16 * (0.5 + 0.5 * Math.sin(now * 0.0031));
    }
    finishAlbumCloseIfReady();
  }

  async function playAlbumPageSound(kind) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      const context = ctx.getMusicAudioContext() || ctx.letter.getAudioContext() || new AudioContextClass();
      if (!ctx.getMusicAudioContext() && !ctx.letter.getAudioContext()) ctx.letter.setAudioContext(context);
      if (context.state !== 'running') await context.resume();
      if (context.state !== 'running') return;
      const now = context.currentTime;
      const duration = kind === 'page' ? 0.22 : kind === 'cover-open' ? 0.28 : 0.20;
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < channel.length; i++) {
        channel[i] = (Math.random() * 2 - 1) * (1 - i / channel.length);
      }
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      source.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(kind === 'page' ? 1350 : 850, now);
      filter.frequency.linearRampToValueAtTime(kind === 'page' ? 720 : 520, now + duration);
      filter.Q.setValueAtTime(0.75, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(kind === 'page' ? 0.024 : 0.035, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(context.destination);
      source.start(now);
      source.stop(now + duration + 0.01);
    } catch (error) {
      console.warn('Không thể phát âm thanh lật trang album:', error);
    }
  }

  document.getElementById('album-prev').addEventListener('click', () => turnAlbumPage(-1));
  document.getElementById('album-next').addEventListener('click', () => turnAlbumPage(1));
  window.addEventListener('keydown', (event) => {
    if (!albumIsOpen || ctx.letter.isLetterOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      requestAlbumClose();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      turnAlbumPage(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      turnAlbumPage(-1);
    }
  });

  function resetForReplay() {
    albumCameraTransition = null;
    albumTurn = null;
    albumClosing = false;
    albumIsOpen = false;
    albumStowStarted = false;
    albumState = 0;
    if (albumRoot) {
      albumRoot.position.copy(albumRestPos);
      albumRoot.rotation.set(0, albumRestRotY, 0);
    }
    if (albumCoverPivot) albumCoverPivot.rotation.z = 0;
    if (albumBackCoverPivot) albumBackCoverPivot.rotation.z = 0;
    if (albumBackdropMaterial) albumBackdropMaterial.opacity = 0;
    if (albumBackdropPlane) albumBackdropPlane.visible = false;
    if (albumShadow) albumShadow.visible = true;
    const restoredCamera = Boolean(albumSavedCameraPosition && albumSavedTarget && albumSavedCameraUp);
    if (restoredCamera) {
      camera.position.copy(albumSavedCameraPosition);
      controls.target.copy(albumSavedTarget);
      camera.up.copy(albumSavedCameraUp);
      camera.lookAt(albumSavedTarget);
    }
    albumSavedCameraPosition = null;
    albumSavedTarget = null;
    albumSavedCameraUp = null;
    albumViewCameraPose = null;
    if (albumClosedHitbox) albumClosedHitbox.visible = false;
    setAlbumSheetLayout();
    updateAlbumControls();
    return restoredCamera;
  }

  return {
    positionAlbumInSafe,
    createAlbumInChair,
    createAlbumPhotoPageCanvas,
    createAlbumTexture,
    configureAlbumPageTexture,
    orientAlbumBackTexture,
    disposeAlbum,
    beginAlbumOpen,
    requestAlbumClose,
    turnAlbumPage,
    updateAlbumMotion,
    updateAlbumBackdrop,
    getAlbumCameraPose,
    setAlbumSheetLayout,
    updateAlbumControls,
    resetForReplay,
    isAlbumOpen: () => albumIsOpen,
    isAlbumBusy: () => Boolean(albumClosing || albumCameraTransition || albumTurn),
    hasAlbumCameraTransition: () => Boolean(albumCameraTransition),
    getAlbumRoot: () => albumRoot,
    getAlbumClosedHitbox: () => albumClosedHitbox,
    getAlbumOpenHitbox: () => albumOpenHitbox,
    getAlbumFaceMaterials: () => albumFaceMaterials,
    setAlbumClosedHitboxVisible: (visible) => {
      if (albumClosedHitbox) albumClosedHitbox.visible = visible;
    }
  };
}
